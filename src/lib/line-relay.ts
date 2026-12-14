/**
 * LINE 通知轉發（relay）核心：設定讀取 + 推播。
 *
 * 外部系統以 LINE 原生訊息格式（text / flex）把訊息丟給本站 /api/line-relay/inbound，
 * 本站驗證 API Key 後，原樣轉發（push）給後台設定的固定收件對象。
 *
 * 推播邏輯改寫自 FUFU 專案 src/lib/integrations/line.ts（原生 fetch，不依賴 line-bot-sdk）。
 * ⚠️ 僅限伺服器端使用。
 */

import crypto from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'

const PUSH_ENDPOINT = 'https://api.line.me/v2/bot/message/push'
const BOT_INFO_ENDPOINT = 'https://api.line.me/v2/bot/info'

/** 設定鍵（存於 system_settings） */
export const RELAY_KEYS = {
  enabled: 'line_relay_enabled',
  token: 'line_relay_channel_access_token',
  secret: 'line_relay_channel_secret',
  targets: 'line_relay_targets',
  apiKey: 'line_relay_api_key',
} as const

export interface RelayConfig {
  enabled: boolean
  channelAccessToken: string
  channelSecret: string
  targets: string[]
  apiKey: string
}

/** 把 textarea 內容（換行 / 逗號 / 空白分隔）解析為對象清單 */
export function parseTargets(raw: string): string[] {
  return (raw || '')
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean)
}

/**
 * 讀取轉發設定。直接查 DB（不走 settings.ts 的 60 秒快取），
 * 確保 API Key / 對象 / Token 一改就即時生效（轉發量低，每次查一筆無虞）。
 */
export async function getRelayConfig(): Promise<RelayConfig> {
  const supabase = createAdminClient()
  const keys = Object.values(RELAY_KEYS)
  const { data } = await supabase.from('system_settings').select('key, value').in('key', keys)
  const m = new Map<string, string>((data || []).map((r: { key: string; value: string }) => [r.key, r.value]))
  return {
    enabled: (m.get(RELAY_KEYS.enabled) || '') === 'true',
    channelAccessToken: m.get(RELAY_KEYS.token) || '',
    channelSecret: m.get(RELAY_KEYS.secret) || '',
    targets: parseTargets(m.get(RELAY_KEYS.targets) || ''),
    apiKey: m.get(RELAY_KEYS.apiKey) || '',
  }
}

/**
 * 驗證 LINE webhook 的 x-line-signature（HMAC-SHA256(rawBody, channelSecret) → base64）。
 * rawBody 必須是「未經解析的原始字串」，不能是 JSON.stringify 後的物件。
 */
export function verifySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !secret) return false
  try {
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('base64')
    const a = Buffer.from(expected)
    const b = Buffer.from(signature)
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  } catch {
    return false
  }
}

/** 查使用者顯示名稱（GET /v2/bot/profile/{userId}）；查不到回 null。 */
export async function getUserProfile(token: string, userId: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.line.me/v2/bot/profile/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return null
    const d = (await res.json()) as { displayName?: string }
    return d.displayName ?? null
  } catch {
    return null
  }
}

/** 查群組名稱（GET /v2/bot/group/{groupId}/summary）；查不到回 null。 */
export async function getGroupSummary(token: string, groupId: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.line.me/v2/bot/group/${encodeURIComponent(groupId)}/summary`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return null
    const d = (await res.json()) as { groupName?: string }
    return d.groupName ?? null
  } catch {
    return null
  }
}

/** 產生新的轉發 API Key（外部系統呼叫時須帶此值） */
export function generateApiKey(): string {
  return 'rlk_' + crypto.randomBytes(24).toString('hex')
}

export type PushResult = { ok: true } | { ok: false; status: number; error: string }

/**
 * 推播一組（已是 LINE 原生格式的）訊息給單一對象。
 * 以回傳結果表達成敗，永不拋出。
 */
export async function pushToTarget(to: string, messages: unknown[], token: string): Promise<PushResult> {
  try {
    if (!to) return { ok: false, status: 0, error: '缺少接收對象' }
    const res = await fetch(PUSH_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ to, messages }),
    })
    if (!res.ok) {
      const body = await res.text()
      return { ok: false, status: res.status, error: body || res.statusText }
    }
    return { ok: true }
  } catch (e) {
    return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e) }
  }
}

/**
 * 查官方帳號基本資料（GET /v2/bot/info）：確認 Channel Access Token 有效，不會發訊息給任何人。
 */
export async function getBotInfo(token: string): Promise<{ ok: true; displayName: string; basicId: string } | { ok: false; error: string }> {
  try {
    if (!token) return { ok: false, error: '尚未設定 Channel Access Token' }
    const res = await fetch(BOT_INFO_ENDPOINT, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) {
      return { ok: false, error: res.status === 401 ? 'Channel Access Token 無效或已過期' : `LINE 回應 ${res.status}：${(await res.text()) || res.statusText}` }
    }
    const d = (await res.json()) as { displayName?: string; basicId?: string }
    return { ok: true, displayName: d.displayName ?? '', basicId: d.basicId ?? '' }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/**
 * 從收到的 body 解析出 LINE messages 陣列。接受三種寫法：
 *   1. { messages: [...] }（LINE push body 去掉 to）
 *   2. [...]（直接是 messages 陣列）
 *   3. { type: 'text', ... }（單一訊息物件）
 * 回傳 null 表示格式不符。
 */
export function extractMessages(body: unknown): Record<string, unknown>[] | null {
  let arr: unknown
  if (Array.isArray(body)) arr = body
  else if (body && typeof body === 'object' && Array.isArray((body as { messages?: unknown }).messages)) arr = (body as { messages: unknown }).messages
  else if (body && typeof body === 'object' && typeof (body as { type?: unknown }).type === 'string') arr = [body]
  else return null

  const list = arr as unknown[]
  if (list.length === 0) return null
  // 每個元素須為帶 type 的物件；LINE 單次 push 上限 5 則
  if (list.length > 5) return null
  for (const it of list) {
    if (!it || typeof it !== 'object' || typeof (it as { type?: unknown }).type !== 'string') return null
  }
  return list as Record<string, unknown>[]
}

/** 產生訊息文字摘要（列表預覽用） */
export function previewMessages(messages: Record<string, unknown>[]): string {
  const parts = messages.map((m) => {
    if (m.type === 'text' && typeof m.text === 'string') return m.text
    if (m.type === 'flex' && typeof m.altText === 'string') return `[Flex] ${m.altText}`
    return `[${m.type}]`
  })
  return parts.join(' ／ ').slice(0, 300)
}

/**
 * LINE 通知轉發 — 後台設定 API（需管理員登入）。
 *   GET    讀取目前設定狀態（Token 僅回遮罩，不外流明文）
 *   PATCH  儲存 enabled / targets / channelAccessToken
 *   POST   { action: 'regenerate_key' | 'verify' | 'test' }
 */

import { NextResponse } from 'next/server'
import { checkAdminAuth } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'
import { RELAY_KEYS, getRelayConfig, generateApiKey, getBotInfo, pushToTarget, extractMessages } from '@/lib/line-relay'

export const dynamic = 'force-dynamic'

async function saveSetting(key: string, value: string) {
  const supabase = createAdminClient()
  await supabase
    .from('system_settings')
    .upsert({ key, value, description: 'LINE 通知轉發設定', updated_at: new Date().toISOString() }, { onConflict: 'key' })
}

function mask(token: string): string {
  if (!token) return ''
  if (token.length <= 8) return '••••'
  return `${token.slice(0, 4)}••••${token.slice(-4)}`
}

export async function GET() {
  if (!(await checkAdminAuth())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const cfg = await getRelayConfig()
  return NextResponse.json({
    enabled: cfg.enabled,
    targets: cfg.targets,
    apiKey: cfg.apiKey, // 外部系統要帶這個，後台需可完整複製
    hasToken: !!cfg.channelAccessToken,
    tokenMasked: mask(cfg.channelAccessToken),
    hasSecret: !!cfg.channelSecret,
    secretMasked: mask(cfg.channelSecret),
  })
}

export async function PATCH(request: Request) {
  if (!(await checkAdminAuth())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = (await request.json()) as { enabled?: boolean; targets?: string; channelAccessToken?: string; channelSecret?: string }

  if (typeof body.enabled === 'boolean') await saveSetting(RELAY_KEYS.enabled, body.enabled ? 'true' : 'false')
  if (typeof body.targets === 'string') await saveSetting(RELAY_KEYS.targets, body.targets)
  // Token / Secret 只有在有填新值時才覆寫；空字串不動（避免誤清）
  if (typeof body.channelAccessToken === 'string' && body.channelAccessToken.trim()) {
    await saveSetting(RELAY_KEYS.token, body.channelAccessToken.trim())
  }
  if (typeof body.channelSecret === 'string' && body.channelSecret.trim()) {
    await saveSetting(RELAY_KEYS.secret, body.channelSecret.trim())
  }

  return NextResponse.json({ ok: true })
}

export async function POST(request: Request) {
  if (!(await checkAdminAuth())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const parsedBody = (await request.json()) as { action?: string; messages?: unknown }
  const { action } = parsedBody

  if (action === 'regenerate_key') {
    const key = generateApiKey()
    await saveSetting(RELAY_KEYS.apiKey, key)
    return NextResponse.json({ ok: true, apiKey: key })
  }

  if (action === 'verify') {
    const cfg = await getRelayConfig()
    const info = await getBotInfo(cfg.channelAccessToken)
    if (!info.ok) return NextResponse.json({ ok: false, error: info.error })
    return NextResponse.json({ ok: true, displayName: info.displayName, basicId: info.basicId })
  }

  if (action === 'test' || action === 'test_message') {
    const cfg = await getRelayConfig()
    if (!cfg.channelAccessToken) return NextResponse.json({ ok: false, error: '尚未設定 Channel Access Token' })
    if (cfg.targets.length === 0) return NextResponse.json({ ok: false, error: '尚未設定發送對象' })

    let messages: unknown[]
    if (action === 'test_message') {
      const parsed = extractMessages(parsedBody.messages)
      if (!parsed) return NextResponse.json({ ok: false, error: 'messages 格式不符（需為 1~5 則帶 type 的 LINE 訊息）' })
      messages = parsed
    } else {
      const text = `【LINE 通知轉發】測試訊息\n送出時間：${new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}`
      messages = [{ type: 'text', text }]
    }

    const results: { target: string; ok: boolean; status?: number; error?: string }[] = []
    for (const target of cfg.targets) {
      const r = await pushToTarget(target, messages, cfg.channelAccessToken)
      results.push(r.ok ? { target, ok: true } : { target, ok: false, status: r.status, error: r.error })
    }
    const success = results.filter((r) => r.ok).length
    return NextResponse.json({ ok: success > 0, success, fail: results.length - success, results })
  }

  return NextResponse.json({ error: '未知動作' }, { status: 400 })
}

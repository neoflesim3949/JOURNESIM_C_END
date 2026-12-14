/**
 * LINE 通知轉發 — Webhook 接收端（公開路由，但以 x-line-signature + Channel secret 驗證）。
 *
 * 用途：讓收件對象「自己授權進來」。當有人加官方帳號好友、把機器人拉進群組、
 * 或對官方帳號發訊息時，LINE 會打這支 webhook；我們把來源（userId / groupId / roomId）
 * 記進 line_relay_sources，管理員再到後台一鍵「加入發送對象」。此處不自動加入、也不轉發。
 *
 * 需在 LINE Developers → Messaging API → Webhook URL 設為本網址並開啟 Use webhook。
 */

import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getRelayConfig, verifySignature, getUserProfile, getGroupSummary } from '@/lib/line-relay'

export const dynamic = 'force-dynamic'

interface LineEventSource {
  type?: string
  userId?: string
  groupId?: string
  roomId?: string
}
interface LineEvent {
  type?: string
  source?: LineEventSource
}

/** 從事件來源取出「要當作發送對象」的 id 與型別 */
function resolveTarget(src: LineEventSource | undefined): { type: 'user' | 'group' | 'room'; id: string } | null {
  if (!src) return null
  if (src.type === 'group' && src.groupId) return { type: 'group', id: src.groupId }
  if (src.type === 'room' && src.roomId) return { type: 'room', id: src.roomId }
  if (src.type === 'user' && src.userId) return { type: 'user', id: src.userId }
  return null
}

export async function POST(request: Request) {
  const raw = await request.text()
  const signature = request.headers.get('x-line-signature')
  const cfg = await getRelayConfig()

  // 沒設 Channel secret 就無法驗證——回 200 讓 LINE 的「Verify」能過，但不記錄任何來源。
  if (!cfg.channelSecret) return NextResponse.json({ ok: true, note: 'channel secret not configured' })

  if (!verifySignature(raw, signature, cfg.channelSecret)) {
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 })
  }

  let events: LineEvent[] = []
  try {
    const body = JSON.parse(raw) as { events?: LineEvent[] }
    events = Array.isArray(body.events) ? body.events : []
  } catch {
    return NextResponse.json({ ok: true }) // 內容無法解析也回 200，不讓 LINE 重送
  }

  const supabase = createAdminClient()
  for (const ev of events) {
    const target = resolveTarget(ev.source)
    if (!target) continue

    // 盡力取名字（有 token 才查；查不到就只存 id）
    let displayName: string | null = null
    if (cfg.channelAccessToken) {
      if (target.type === 'user') displayName = await getUserProfile(cfg.channelAccessToken, target.id)
      else if (target.type === 'group') displayName = await getGroupSummary(cfg.channelAccessToken, target.id)
    }

    const row: Record<string, unknown> = {
      source_type: target.type,
      source_id: target.id,
      last_event: ev.type ?? null,
      last_seen_at: new Date().toISOString(),
    }
    // 只有查到名字才寫入，避免用 null 蓋掉既有名稱
    if (displayName) row.display_name = displayName

    try {
      await supabase.from('line_relay_sources').upsert(row, { onConflict: 'source_id' })
    } catch {
      // 資料表尚未建立時靜默略過（功能降級，不影響回覆 LINE）
    }
  }

  return NextResponse.json({ ok: true })
}

export function GET() {
  return NextResponse.json({ ok: true, service: 'line-relay webhook', method: 'POST only' })
}

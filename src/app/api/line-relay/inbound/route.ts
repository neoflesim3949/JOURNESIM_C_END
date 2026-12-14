/**
 * LINE 通知轉發 — 對外接收端點（公開，不走後台登入；以 API Key 驗證）。
 *
 * 外部系統：POST /api/line-relay/inbound
 *   Header：X-Relay-Key: <後台產生的 API Key>   （或 Authorization: Bearer <API Key>）
 *   Body  ：LINE 原生訊息，支援三種寫法——
 *            { "messages": [ {"type":"text","text":"..."}, {"type":"flex", ...} ] }
 *            [ {"type":"text","text":"..."} ]
 *            { "type":"text","text":"..." }
 *
 * 行為：驗證 Key → 取出 messages → 原樣 push 給後台設定的每個對象 → 全程留底。
 * 發送對象固定由後台設定，payload 不指定對象。
 */

import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getRelayConfig, pushToTarget, extractMessages, previewMessages, type PushResult } from '@/lib/line-relay'

export const dynamic = 'force-dynamic'

function getApiKey(req: Request): string {
  const x = req.headers.get('x-relay-key')
  if (x) return x.trim()
  const auth = req.headers.get('authorization') || ''
  const m = auth.match(/^Bearer\s+(.+)$/i)
  return m ? m[1].trim() : ''
}

function clientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for') || ''
  return (xff.split(',')[0] || '').trim() || (req.headers.get('x-real-ip') || '').trim()
}

export async function POST(req: Request) {
  const cfg = await getRelayConfig()
  const supabase = createAdminClient()

  const source_ip = clientIp(req)
  const user_agent = (req.headers.get('user-agent') || '').slice(0, 300)

  // 1) API Key 驗證（未設定 Key 時一律拒絕，避免裸奔）
  const presented = getApiKey(req)
  if (!cfg.apiKey || !presented || presented !== cfg.apiKey) {
    // 驗證失敗不落地（避免掃描器灌爆 log），直接 401
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  // 2) 解析 body
  let body: unknown = null
  try {
    body = await req.json()
  } catch {
    await logRejected(supabase, { source_ip, user_agent, request_body: null, error: 'Body 非合法 JSON' })
    return NextResponse.json({ ok: false, error: 'Body 非合法 JSON' }, { status: 400 })
  }

  const messages = extractMessages(body)
  if (!messages) {
    await logRejected(supabase, { source_ip, user_agent, request_body: body, error: 'messages 格式不符（需為 1~5 則帶 type 的 LINE 訊息）' })
    return NextResponse.json({ ok: false, error: 'messages 格式不符（需為 1~5 則帶 type 的 LINE 訊息）' }, { status: 400 })
  }

  const preview = previewMessages(messages)

  // 3) 服務未啟用 / 未設定 Token / 未設定對象 → 不轉發，但留底
  if (!cfg.enabled) {
    await logRejected(supabase, { source_ip, user_agent, request_body: body, message_count: messages.length, message_preview: preview, error: '轉發服務未啟用' })
    return NextResponse.json({ ok: false, error: '轉發服務未啟用' }, { status: 503 })
  }
  if (!cfg.channelAccessToken) {
    await logRejected(supabase, { source_ip, user_agent, request_body: body, message_count: messages.length, message_preview: preview, error: '尚未設定 Channel Access Token' })
    return NextResponse.json({ ok: false, error: '尚未設定 Channel Access Token' }, { status: 503 })
  }
  if (cfg.targets.length === 0) {
    await logRejected(supabase, { source_ip, user_agent, request_body: body, message_count: messages.length, message_preview: preview, error: '尚未設定發送對象' })
    return NextResponse.json({ ok: false, error: '尚未設定發送對象' }, { status: 503 })
  }

  // 4) 逐一轉發（對象可能是 user 或 group，故用 push 而非 multicast）
  const results: { target: string; ok: boolean; status?: number; error?: string }[] = []
  for (const target of cfg.targets) {
    const r: PushResult = await pushToTarget(target, messages, cfg.channelAccessToken)
    results.push(r.ok ? { target, ok: true } : { target, ok: false, status: r.status, error: r.error })
  }

  const success_count = results.filter((r) => r.ok).length
  const fail_count = results.length - success_count
  const status = fail_count === 0 ? 'success' : success_count === 0 ? 'failed' : 'partial'

  await supabase.from('line_relay_logs').insert({
    source_ip,
    user_agent,
    request_body: body,
    message_count: messages.length,
    message_preview: preview,
    targets: cfg.targets,
    forwarded: true,
    status,
    success_count,
    fail_count,
    results,
  })

  const httpStatus = status === 'failed' ? 502 : 200
  return NextResponse.json({ ok: success_count > 0, forwarded: true, status, success: success_count, fail: fail_count, results }, { status: httpStatus })
}

async function logRejected(
  supabase: ReturnType<typeof createAdminClient>,
  p: { source_ip: string; user_agent: string; request_body: unknown; message_count?: number; message_preview?: string; error: string },
) {
  await supabase.from('line_relay_logs').insert({
    source_ip: p.source_ip,
    user_agent: p.user_agent,
    request_body: p.request_body,
    message_count: p.message_count ?? 0,
    message_preview: p.message_preview ?? null,
    targets: [],
    forwarded: false,
    status: 'rejected',
    success_count: 0,
    fail_count: 0,
    error_message: p.error,
  })
}

// 方便用瀏覽器 / 健康檢查確認端點存在（不處理轉發）
export async function GET() {
  return NextResponse.json({ ok: true, endpoint: 'line-relay inbound', method: 'POST', hint: '請以 POST + X-Relay-Key 送出 LINE 訊息' })
}

/**
 * LINE 通知轉發 — 已擷取的互動來源（需管理員登入）。
 *   GET     列出最近互動的 userId / groupId（webhook 記錄），供後台一鍵加入發送對象
 *   DELETE  ?id=<uuid> 從清單移除某筆（僅移除記錄，不影響已設定的發送對象）
 */

import { NextResponse } from 'next/server'
import { checkAdminAuth } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!(await checkAdminAuth())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('line_relay_sources')
    .select('id, source_type, source_id, display_name, last_event, last_seen_at')
    .order('last_seen_at', { ascending: false })
    .limit(100)
  // 資料表未建立時回空清單（功能降級）
  if (error) return NextResponse.json({ sources: [], tableMissing: true })
  return NextResponse.json({ sources: data || [] })
}

export async function DELETE(request: Request) {
  if (!(await checkAdminAuth())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: '缺少 id' }, { status: 400 })
  const supabase = createAdminClient()
  const { error } = await supabase.from('line_relay_sources').delete().eq('id', id)
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

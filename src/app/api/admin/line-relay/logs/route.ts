/**
 * LINE 通知轉發 — 收發紀錄查詢（需管理員登入）。
 * GET ?page=1&status=success|partial|failed|rejected
 */

import { NextResponse } from 'next/server'
import { checkAdminAuth } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 30

export async function GET(request: Request) {
  if (!(await checkAdminAuth())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(request.url)
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
  const status = url.searchParams.get('status') || ''

  const supabase = createAdminClient()
  let query = supabase
    .from('line_relay_logs')
    .select('*', { count: 'exact' })
    .order('received_at', { ascending: false })

  if (status) query = query.eq('status', status)

  const from = (page - 1) * PAGE_SIZE
  query = query.range(from, from + PAGE_SIZE - 1)

  const { data, count } = await query
  return NextResponse.json({ logs: data || [], total: count || 0, pageSize: PAGE_SIZE })
}

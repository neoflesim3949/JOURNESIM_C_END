'use client'

import { Fragment, useCallback, useEffect, useState } from 'react'
import { RefreshCw, ChevronDown, ChevronRight, CheckCircle2, XCircle, AlertTriangle, Ban } from 'lucide-react'

interface RelayLog {
  id: string
  received_at: string
  source_ip: string | null
  user_agent: string | null
  request_body: unknown
  message_count: number
  message_preview: string | null
  targets: string[]
  forwarded: boolean
  status: string
  success_count: number
  fail_count: number
  results: { target: string; ok: boolean; status?: number; error?: string }[] | null
  error_message: string | null
}

const STATUS_META: Record<string, { label: string; cls: string; Icon: React.ElementType }> = {
  success: { label: '全部成功', cls: 'bg-green-100 text-green-700', Icon: CheckCircle2 },
  partial: { label: '部分成功', cls: 'bg-amber-100 text-amber-700', Icon: AlertTriangle },
  failed: { label: '轉發失敗', cls: 'bg-red-100 text-red-700', Icon: XCircle },
  rejected: { label: '未轉發（拒絕）', cls: 'bg-gray-200 text-gray-700', Icon: Ban },
}

const FILTERS = [
  { value: '', label: '全部' },
  { value: 'success', label: '全部成功' },
  { value: 'partial', label: '部分成功' },
  { value: 'failed', label: '轉發失敗' },
  { value: 'rejected', label: '未轉發' },
]

export default function LineRelayLogsPage() {
  const [logs, setLogs] = useState<RelayLog[]>([])
  const [total, setTotal] = useState(0)
  const [pageSize, setPageSize] = useState(30)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)

  const fetchLogs = useCallback(() => {
    const qs = new URLSearchParams({ page: String(page) })
    if (status) qs.set('status', status)
    return fetch(`/api/admin/line-relay/logs?${qs}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) { setLogs(d.logs); setTotal(d.total); setPageSize(d.pageSize) } })
      .finally(() => setLoading(false))
  }, [page, status])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">LINE 通知轉發 · 收發紀錄</h1>
          <p className="mt-1 text-sm text-gray-500">每一筆收到的訊息，以及是否已轉發、對每個對象的結果</p>
        </div>
        <button onClick={() => { setLoading(true); fetchLogs() }} className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> 重新整理
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        {FILTERS.map((f) => (
          <button key={f.value} onClick={() => { setStatus(f.value); setPage(1) }}
            className={`px-3 py-1.5 rounded-lg text-sm ${status === f.value ? 'bg-blue-600 text-white' : 'bg-white border hover:bg-gray-50'}`}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="w-8"></th>
              <th className="text-left px-4 py-3 font-medium">收到時間</th>
              <th className="text-left px-4 py-3 font-medium">狀態</th>
              <th className="text-left px-4 py-3 font-medium">訊息摘要</th>
              <th className="text-left px-4 py-3 font-medium">則數</th>
              <th className="text-left px-4 py-3 font-medium">轉發結果</th>
              <th className="text-left px-4 py-3 font-medium">來源 IP</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 && !loading && (
              <tr><td colSpan={7} className="text-center text-gray-400 py-10">尚無紀錄</td></tr>
            )}
            {logs.map((log) => {
              const meta = STATUS_META[log.status] || STATUS_META.rejected
              const isOpen = expanded === log.id
              return (
                <Fragment key={log.id}>
                  <tr className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => setExpanded(isOpen ? null : log.id)}>
                    <td className="text-center text-gray-400">{isOpen ? <ChevronDown className="w-4 h-4 inline" /> : <ChevronRight className="w-4 h-4 inline" />}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{new Date(log.received_at).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${meta.cls}`}>
                        <meta.Icon className="w-3 h-3" /> {meta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate">{log.message_preview || <span className="text-gray-400">—</span>}</td>
                    <td className="px-4 py-3">{log.message_count}</td>
                    <td className="px-4 py-3">
                      {log.forwarded
                        ? <span className="text-gray-700">成功 {log.success_count} / 失敗 {log.fail_count}</span>
                        : <span className="text-gray-400">未轉發{log.error_message ? `（${log.error_message}）` : ''}</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{log.source_ip || '—'}</td>
                  </tr>
                  {isOpen && (
                    <tr className="border-t bg-gray-50">
                      <td></td>
                      <td colSpan={6} className="px-4 py-4">
                        <div className="grid gap-4">
                          {log.error_message && (
                            <div className="text-sm text-red-600">原因：{log.error_message}</div>
                          )}
                          {log.targets?.length > 0 && (
                            <div>
                              <div className="text-xs font-medium text-gray-500 mb-1">發送對象</div>
                              <div className="font-mono text-xs text-gray-700">{log.targets.join(', ')}</div>
                            </div>
                          )}
                          {log.results && (
                            <div>
                              <div className="text-xs font-medium text-gray-500 mb-1">每個對象的結果</div>
                              <div className="space-y-1">
                                {log.results.map((r, i) => (
                                  <div key={i} className="font-mono text-xs flex items-center gap-2">
                                    {r.ok ? <CheckCircle2 className="w-3 h-3 text-green-600" /> : <XCircle className="w-3 h-3 text-red-600" />}
                                    <span className="text-gray-700">{r.target}</span>
                                    {!r.ok && <span className="text-red-600">{r.status ? `HTTP ${r.status} ` : ''}{r.error}</span>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          <div>
                            <div className="text-xs font-medium text-gray-500 mb-1">收到的原始內容（LINE messages）</div>
                            <pre className="bg-white border rounded-lg p-3 text-xs overflow-auto max-h-64">{JSON.stringify(log.request_body, null, 2)}</pre>
                          </div>
                          {log.user_agent && <div className="text-xs text-gray-400">User-Agent：{log.user_agent}</div>}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between mt-4 text-sm">
        <div className="text-gray-500">共 {total} 筆</div>
        <div className="flex items-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
            className="px-3 py-1.5 border rounded-lg disabled:opacity-50 hover:bg-gray-50">上一頁</button>
          <span>第 {page} / {totalPages} 頁</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
            className="px-3 py-1.5 border rounded-lg disabled:opacity-50 hover:bg-gray-50">下一頁</button>
        </div>
      </div>
    </div>
  )
}

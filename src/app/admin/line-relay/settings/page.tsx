'use client'

import { useEffect, useState } from 'react'
import { Save, RefreshCw, Copy, Check, Send, ShieldCheck, UserPlus, X, Users, User, Webhook } from 'lucide-react'

interface State {
  enabled: boolean
  targets: string[]
  apiKey: string
  hasToken: boolean
  tokenMasked: string
  hasSecret: boolean
  secretMasked: string
}

interface Source {
  id: string
  source_type: 'user' | 'group' | 'room'
  source_id: string
  display_name: string | null
  last_event: string | null
  last_seen_at: string
}

function parseList(raw: string): string[] {
  return (raw || '').split(/[\s,]+/).map((t) => t.trim()).filter(Boolean)
}

export default function LineRelaySettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [targets, setTargets] = useState('')
  const [token, setToken] = useState('')
  const [secret, setSecret] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [hasToken, setHasToken] = useState(false)
  const [tokenMasked, setTokenMasked] = useState('')
  const [hasSecret, setHasSecret] = useState(false)
  const [secretMasked, setSecretMasked] = useState('')
  const [copied, setCopied] = useState(false)
  const [copiedHook, setCopiedHook] = useState(false)
  const [busy, setBusy] = useState<'verify' | 'test' | 'regen' | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [sources, setSources] = useState<Source[]>([])
  const [webhookUrl, setWebhookUrl] = useState('')

  function apply(d: State) {
    setEnabled(d.enabled)
    setTargets((d.targets || []).join('\n'))
    setApiKey(d.apiKey || '')
    setHasToken(d.hasToken)
    setTokenMasked(d.tokenMasked || '')
    setHasSecret(d.hasSecret)
    setSecretMasked(d.secretMasked || '')
  }

  function load() {
    return fetch('/api/admin/line-relay/settings')
      .then((r) => (r.ok ? (r.json() as Promise<State>) : null))
      .then((d) => { if (d) apply(d) })
      .finally(() => setLoading(false))
  }

  function loadSources() {
    return fetch('/api/admin/line-relay/sources')
      .then((r) => (r.ok ? (r.json() as Promise<{ sources: Source[] }>) : null))
      .then((d) => { if (d) setSources(d.sources || []) })
  }

  useEffect(() => {
    setWebhookUrl(`${window.location.origin}/api/line-relay/webhook`)
    load()
    loadSources()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSave() {
    setSaving(true)
    setMsg(null)
    const body: Record<string, unknown> = { enabled, targets }
    if (token.trim()) body.channelAccessToken = token.trim()
    if (secret.trim()) body.channelSecret = secret.trim()
    const res = await fetch('/api/admin/line-relay/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setSaving(false)
    if (res.ok) {
      setToken(''); setSecret('')
      setMsg({ ok: true, text: '已儲存' })
      await load()
    } else {
      setMsg({ ok: false, text: '儲存失敗' })
    }
  }

  async function action(a: 'regenerate_key' | 'verify' | 'test', label: 'verify' | 'test' | 'regen') {
    if (a === 'regenerate_key' && !confirm('重新產生 API Key？舊的 Key 會立即失效，須同步更新對方系統。')) return
    setBusy(label)
    setMsg(null)
    const res = await fetch('/api/admin/line-relay/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: a }),
    })
    const d = await res.json()
    setBusy(null)
    if (a === 'regenerate_key') {
      if (d.ok) { setApiKey(d.apiKey); setMsg({ ok: true, text: '已產生新的 API Key' }) }
      else setMsg({ ok: false, text: d.error || '失敗' })
    } else if (a === 'verify') {
      setMsg(d.ok ? { ok: true, text: `Token 有效：${d.displayName}（${d.basicId}）` } : { ok: false, text: `驗證失敗：${d.error}` })
    } else {
      setMsg(d.ok ? { ok: true, text: `測試訊息已送出：成功 ${d.success} / 失敗 ${d.fail}` } : { ok: false, text: `測試失敗：${d.error || JSON.stringify(d.results)}` })
    }
  }

  /** 把擷取到的來源加入發送對象，並即時儲存 targets（不動其他欄位） */
  async function addTarget(id: string) {
    const list = parseList(targets)
    if (list.includes(id)) return
    const next = [...list, id].join('\n')
    setTargets(next)
    setMsg(null)
    const res = await fetch('/api/admin/line-relay/settings', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targets: next }),
    })
    setMsg(res.ok ? { ok: true, text: `已加入發送對象：${id}` } : { ok: false, text: '加入失敗' })
  }

  async function dismissSource(id: string) {
    await fetch(`/api/admin/line-relay/sources?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
    await loadSources()
  }

  function copyKey() { navigator.clipboard.writeText(apiKey); setCopied(true); setTimeout(() => setCopied(false), 1500) }
  function copyHook() { navigator.clipboard.writeText(webhookUrl); setCopiedHook(true); setTimeout(() => setCopiedHook(false), 1500) }

  if (loading) return <div className="text-gray-500">載入中...</div>

  const currentTargets = parseList(targets)

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">LINE 通知轉發 · 參數設定</h1>
          <p className="mt-1 text-sm text-gray-500">設定推播憑證、發送對象與對外接收用的 API Key</p>
        </div>
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50">
          <Save className="w-4 h-4" /> {saving ? '儲存中...' : '儲存'}
        </button>
      </div>

      {msg && (
        <div className={`mb-4 px-4 py-3 rounded-lg text-sm ${msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</div>
      )}

      {/* 啟用開關 */}
      <div className="bg-white rounded-xl border p-5 mb-4">
        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <div className="font-medium">啟用轉發服務</div>
            <div className="text-sm text-gray-500">關閉時，對外端點會回 503 並拒絕轉發（仍會留底）</div>
          </div>
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="w-5 h-5" />
        </label>
      </div>

      {/* Messaging API Token */}
      <div className="bg-white rounded-xl border p-5 mb-4">
        <div className="font-medium mb-1">Channel Access Token（Messaging API）</div>
        <p className="text-sm text-gray-500 mb-3">
          官方帳號推播用的長期 Token，於 LINE Developers → Messaging API channel 取得。此 channel 與「LINE 登入」是不同 channel。
        </p>
        <input type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off"
          placeholder={hasToken ? `目前已設定（${tokenMasked}），如需更換再輸入新值` : '尚未設定，請貼上 Channel Access Token'}
          className="w-full border rounded-lg px-3 py-2 text-sm font-mono" />
        <div className="mt-3 flex gap-2">
          <button onClick={() => action('verify', 'verify')} disabled={busy !== null || !hasToken}
            className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50">
            <ShieldCheck className="w-4 h-4" /> {busy === 'verify' ? '驗證中...' : '驗證 Token'}
          </button>
          <span className="text-xs text-gray-400 self-center">（先儲存新 Token 再驗證）</span>
        </div>
      </div>

      {/* Channel secret（webhook 驗證用） */}
      <div className="bg-white rounded-xl border p-5 mb-4">
        <div className="font-medium mb-1">Channel Secret（Webhook 驗證）</div>
        <p className="text-sm text-gray-500 mb-3">
          驗證 LINE webhook 來源真偽用，於同一個 Messaging API channel 的「Basic settings」取得。
          只有要用「下方自動擷取收件對象」功能時才需要；純轉發可不填。
        </p>
        <input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off"
          placeholder={hasSecret ? `目前已設定（${secretMasked}），如需更換再輸入新值` : '尚未設定，請貼上 Channel Secret'}
          className="w-full border rounded-lg px-3 py-2 text-sm font-mono" />
      </div>

      {/* Webhook URL */}
      <div className="bg-white rounded-xl border p-5 mb-4">
        <div className="flex items-center gap-1.5 font-medium mb-1"><Webhook className="w-4 h-4" /> Webhook URL</div>
        <p className="text-sm text-gray-500 mb-3">
          複製下方網址，填到 LINE Developers → Messaging API → <span className="font-medium">Webhook URL</span>，並開啟 <span className="font-medium">Use webhook</span>。
          之後有人加官方帳號好友／把機器人拉進群組，就會出現在下方清單讓你一鍵加入。
        </p>
        <div className="flex items-center gap-2">
          <input readOnly value={webhookUrl} className="flex-1 border rounded-lg px-3 py-2 text-sm font-mono bg-gray-50" />
          <button onClick={copyHook} className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50">
            {copiedHook ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />} {copiedHook ? '已複製' : '複製'}
          </button>
        </div>
      </div>

      {/* 發送對象 */}
      <div className="bg-white rounded-xl border p-5 mb-4">
        <div className="font-medium mb-1">發送對象</div>
        <p className="text-sm text-gray-500 mb-3">
          收件的 LINE <code className="text-xs bg-gray-100 px-1 rounded">userId</code> 或 <code className="text-xs bg-gray-100 px-1 rounded">groupId</code>，一行一個（也可用逗號分隔）。
          所有轉發都會送給這些對象；對方系統不需指定要送給誰。
        </p>
        <textarea value={targets} onChange={(e) => setTargets(e.target.value)} rows={4}
          placeholder={'Uxxxxxxxxxxxxxxxx\nCxxxxxxxxxxxxxxxx'}
          className="w-full border rounded-lg px-3 py-2 text-sm font-mono" />
        <div className="mt-3">
          <button onClick={() => action('test', 'test')} disabled={busy !== null}
            className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50">
            <Send className="w-4 h-4" /> {busy === 'test' ? '發送中...' : '發送測試訊息（用已儲存的設定）'}
          </button>
        </div>

        {/* 最近互動（webhook 擷取）——一鍵加入 */}
        <div className="mt-5 border-t pt-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium flex items-center gap-1.5"><UserPlus className="w-4 h-4" /> 最近互動對象（自動擷取）</div>
            <button onClick={loadSources} className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1"><RefreshCw className="w-3 h-3" /> 重新整理</button>
          </div>
          {sources.length === 0 ? (
            <p className="text-xs text-gray-400 leading-relaxed">
              尚無記錄。設定好上方 Webhook URL 與 Channel Secret 後，請對方加官方帳號好友、或把機器人拉進群組，對象就會出現在這裡。
            </p>
          ) : (
            <div className="space-y-1.5">
              {sources.map((s) => {
                const added = currentTargets.includes(s.source_id)
                return (
                  <div key={s.id} className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm">
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] ${s.source_type === 'user' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                      {s.source_type === 'user' ? <User className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                      {s.source_type === 'user' ? '好友' : s.source_type === 'group' ? '群組' : '聊天室'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{s.display_name || <span className="text-gray-400">（未命名）</span>}</div>
                      <div className="truncate text-[11px] text-gray-400 font-mono" title={s.source_id}>{s.source_id}</div>
                    </div>
                    {added ? (
                      <span className="text-xs text-green-600 flex items-center gap-1 flex-none"><Check className="w-3.5 h-3.5" /> 已加入</span>
                    ) : (
                      <button onClick={() => addTarget(s.source_id)}
                        className="flex-none px-2.5 py-1 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700">加入</button>
                    )}
                    <button onClick={() => dismissSource(s.id)} className="flex-none p-1 text-gray-300 hover:text-red-500" aria-label="移除記錄"><X className="w-4 h-4" /></button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* 對外 API Key */}
      <div className="bg-white rounded-xl border p-5">
        <div className="font-medium mb-1">對外接收 API Key</div>
        <p className="text-sm text-gray-500 mb-3">
          對方系統呼叫 <code className="text-xs bg-gray-100 px-1 rounded">/api/line-relay/inbound</code> 時，須在 Header 帶
          <code className="text-xs bg-gray-100 px-1 rounded ml-1">X-Relay-Key</code>。請妥善保管，等同密碼。
        </p>
        <div className="flex items-center gap-2">
          <input readOnly value={apiKey || '（尚未產生）'} className="flex-1 border rounded-lg px-3 py-2 text-sm font-mono bg-gray-50" />
          <button onClick={copyKey} disabled={!apiKey}
            className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50">
            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />} {copied ? '已複製' : '複製'}
          </button>
          <button onClick={() => action('regenerate_key', 'regen')} disabled={busy !== null}
            className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50">
            <RefreshCw className="w-4 h-4" /> {busy === 'regen' ? '產生中...' : apiKey ? '重新產生' : '產生 Key'}
          </button>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useMemo, useState } from 'react'
import { Send, Copy, Check, AlertCircle, LayoutTemplate } from 'lucide-react'
import { FlexPreview } from './flex-preview'
import { FlexBuilder } from './flex-builder'
import { TEMPLATES } from './flex-templates'
import { buildFlex, emptyModel, type LineFlexModel } from './flex-builder-model'

const SAMPLE_SIMPLE = {
  type: 'bubble',
  body: {
    type: 'box', layout: 'vertical', spacing: 'md',
    contents: [
      { type: 'text', text: '新訂單通知', weight: 'bold', size: 'xl' },
      { type: 'text', text: '訂單 #12345', color: '#888888', size: 'sm' },
      { type: 'separator', margin: 'md' },
      {
        type: 'box', layout: 'horizontal', margin: 'md',
        contents: [
          { type: 'text', text: '金額', color: '#888888', size: 'sm', flex: 0 },
          { type: 'text', text: 'NT$1,280', align: 'end', weight: 'bold', size: 'sm' },
        ],
      },
    ],
  },
  footer: {
    type: 'box', layout: 'vertical',
    contents: [
      { type: 'button', style: 'primary', color: '#17c950', action: { type: 'uri', label: '查看訂單', uri: 'https://esimbao.com' } },
    ],
  },
}

const SAMPLE_RECEIPT = {
  type: 'bubble', size: 'mega',
  header: {
    type: 'box', layout: 'vertical',
    contents: [{ type: 'text', text: 'FLESIM', color: '#ffffff', weight: 'bold', size: 'lg' }],
  },
  styles: { header: { backgroundColor: '#17c950' } },
  hero: { type: 'image', url: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600', size: 'full', aspectRatio: '20:13', aspectMode: 'cover' },
  body: {
    type: 'box', layout: 'vertical', spacing: 'sm',
    contents: [
      { type: 'text', text: '出國上網 eSIM', weight: 'bold', size: 'xl', wrap: true },
      { type: 'box', layout: 'baseline', margin: 'md', contents: [
        { type: 'icon', url: 'https://scdn.line-apps.com/n/channel_devcenter/img/fx/review_gold_star_28.png', size: 'sm' },
        { type: 'text', text: '4.8', size: 'sm', color: '#999999', margin: 'sm', flex: 0 },
      ] },
      { type: 'text', text: '日本 5GB／7 天，掃碼即用。', size: 'sm', color: '#555555', wrap: true, margin: 'md' },
    ],
  },
  footer: {
    type: 'box', layout: 'vertical', spacing: 'sm',
    contents: [
      { type: 'button', style: 'primary', color: '#17c950', action: { type: 'uri', label: '立即購買', uri: 'https://esimbao.com' } },
      { type: 'button', style: 'link', action: { type: 'uri', label: '更多方案', uri: 'https://esimbao.com' } },
    ],
  },
}

const SAMPLE_CAROUSEL = {
  type: 'carousel',
  contents: [SAMPLE_SIMPLE, { ...SAMPLE_SIMPLE, body: { ...SAMPLE_SIMPLE.body, contents: [{ type: 'text', text: '第二張', weight: 'bold', size: 'xl' }] } }],
}

/** 初始內容：與可視化編輯器的預設 model 一致，兩邊開場就同步。 */
const INITIAL = buildFlex(emptyModel())

export function FlexSimulator() {
  const [mode, setMode] = useState<'visual' | 'json'>('visual')
  // 可視化編輯器的 model（受控），JSON 編輯器的 text／altText——範本一次設定兩邊。
  const [model, setModel] = useState<LineFlexModel>(emptyModel)
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null)
  const [text, setText] = useState(JSON.stringify(INITIAL.contents, null, 2))
  const [altText, setAltText] = useState(INITIAL.altText)
  const [copied, setCopied] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  /** 選範本：同時換掉可視化 model 與 JSON 內容。 */
  function applyTemplate(id: string, build: () => LineFlexModel) {
    const m = build()
    const b = buildFlex(m)
    setModel(m)
    setText(JSON.stringify(b.contents, null, 2))
    setAltText(b.altText)
    setActiveTemplate(id)
    setResult(null)
  }
  /** 可視化編輯器的改動——同步寫回 JSON，解除範本標示。 */
  function handleModelChange(fn: (m: LineFlexModel) => LineFlexModel) {
    const next = fn(model)
    const b = buildFlex(next)
    setActiveTemplate(null)
    setModel(next)
    setText(JSON.stringify(b.contents, null, 2))
    setAltText(b.altText)
  }

  // contents：給預覽用（第一則 flex 的 contents）。messages：實際要發送／複製的完整陣列。
  const parsed = useMemo(() => {
    type R = { contents: unknown; messages: Record<string, unknown>[] | null; error: string | null }
    const fail = (error: string): R => ({ contents: null, messages: null, error })
    try {
      const obj = JSON.parse(text)
      if (obj && typeof obj === 'object') {
        // 完整 LINE 送信格式 { messages: [...] }（來源系統丟過來的原始格式）——原封不動保留。
        if (Array.isArray(obj.messages)) {
          const msgs = obj.messages as Record<string, unknown>[]
          const flex = msgs.find((m) => m && m.type === 'flex' && m.contents)
          const preview = flex ? flex.contents
            : msgs[0] && (msgs[0].type === 'bubble' || msgs[0].type === 'carousel') ? msgs[0] : null
          if (!preview) return fail('messages 內沒有可預覽的 flex 訊息')
          return { contents: preview, messages: msgs, error: null }
        }
        // 單一 flex 訊息物件——原樣送出。
        if (obj.type === 'flex' && obj.contents) return { contents: obj.contents, messages: [obj], error: null }
        // 裸的 bubble / carousel / {contents}——用 altText 欄位包成一則 flex。
        const bare = obj.type === 'bubble' || obj.type === 'carousel' ? obj : obj.contents ? obj.contents : null
        if (bare) return { contents: bare, messages: [{ type: 'flex', altText, contents: bare }], error: null }
      }
      return fail('最外層需為 bubble / carousel，或完整的 flex 訊息物件（含 { messages: [...] }）')
    } catch (e) {
      return fail(`JSON 解析失敗：${e instanceof Error ? e.message : String(e)}`)
    }
  }, [text, altText])

  function onJsonChange(v: string) { setActiveTemplate(null); setText(v) }
  function loadSample(obj: unknown) { setActiveTemplate(null); setText(JSON.stringify(obj, null, 2)) }

  function copyJson() {
    if (!parsed.messages) return
    navigator.clipboard.writeText(JSON.stringify({ messages: parsed.messages }, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  async function sendTest() {
    if (!parsed.messages) return
    setSending(true)
    setResult(null)
    const res = await fetch('/api/admin/line-relay/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'test_message', messages: parsed.messages }),
    })
    const d = await res.json()
    setSending(false)
    setResult(d.ok ? { ok: true, text: `已送出：成功 ${d.success} / 失敗 ${d.fail}` } : { ok: false, text: d.error || `失敗：${JSON.stringify(d.results || d)}` })
  }

  return (
    <div className="space-y-3">
      {/* 範本：在兩個編輯器外側，點選即同時換掉可視化與 JSON 內容 */}
      <div className="border rounded-lg p-3 bg-gray-50 space-y-2">
        <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
          <LayoutTemplate className="w-4 h-4" /> 範本（參照現有通知，點選即套用到下方兩種編輯器）
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TEMPLATES.map((t) => {
            const active = activeTemplate === t.id
            return (
              <button key={t.id} onClick={() => applyTemplate(t.id, t.build)}
                className={`px-2.5 py-1.5 text-sm rounded-lg border transition ${active ? 'bg-blue-50 border-blue-400 text-blue-700 font-medium' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'}`}>
                {t.name}
              </button>
            )
          })}
        </div>
      </div>

      {/* 模式切換：可視化編輯 / JSON 編輯 */}
      <div className="inline-flex rounded-lg border p-0.5 bg-gray-50">
        <button onClick={() => setMode('visual')}
          className={`px-3 py-1.5 text-sm rounded-md ${mode === 'visual' ? 'bg-white shadow-sm font-medium' : 'text-gray-500'}`}>可視化編輯</button>
        <button onClick={() => setMode('json')}
          className={`px-3 py-1.5 text-sm rounded-md ${mode === 'json' ? 'bg-white shadow-sm font-medium' : 'text-gray-500'}`}>JSON 編輯</button>
      </div>

      {mode === 'visual' && (
        <FlexBuilder model={model} onChange={handleModelChange} />
      )}

      {mode === 'json' && (
      <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <span className="text-xs text-gray-500 self-center">範例：</span>
        <button onClick={() => loadSample(SAMPLE_SIMPLE)} className="px-2 py-1 text-xs border rounded hover:bg-gray-50">訂單通知</button>
        <button onClick={() => loadSample(SAMPLE_RECEIPT)} className="px-2 py-1 text-xs border rounded hover:bg-gray-50">商品卡片</button>
        <button onClick={() => loadSample(SAMPLE_CAROUSEL)} className="px-2 py-1 text-xs border rounded hover:bg-gray-50">輪播</button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* 編輯區 */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-600">Flex JSON（可貼 contents、bubble／carousel，或來源系統的 { '{ messages: [...] }' } 原始格式）</label>
          <textarea value={text} onChange={(e) => onJsonChange(e.target.value)} spellCheck={false}
            className="w-full border rounded-lg p-3 text-xs font-mono h-80 resize-y" />
          {parsed.error && (
            <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 rounded-lg p-2">
              <AlertCircle className="w-4 h-4 flex-none mt-0.5" /> {parsed.error}
            </div>
          )}
          <div>
            <label className="text-xs font-medium text-gray-600">altText（通知列／聊天列表預覽文字）</label>
            <input value={altText} onChange={(e) => setAltText(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
          </div>
        </div>

        {/* 預覽區 */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-600">預覽（近似渲染）</label>
          <div className="rounded-xl border bg-[#8aaed6] p-4 min-h-80 overflow-auto">
            {parsed.contents
              ? <FlexPreview contents={parsed.contents} />
              : <div className="text-xs text-white/80">修正上方 JSON 後即可預覽</div>}
          </div>
          <p className="text-[11px] text-gray-400">近似渲染僅供排版參考，實際樣式以 LINE App 為準。</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={sendTest} disabled={!parsed.messages || sending}
          className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50">
          <Send className="w-4 h-4" /> {sending ? '發送中...' : '發送到測試對象'}
        </button>
        <button onClick={copyJson} disabled={!parsed.messages}
          className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50">
          {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />} {copied ? '已複製' : '複製完整 payload'}
        </button>
        {result && <span className={`text-sm ${result.ok ? 'text-green-700' : 'text-red-600'}`}>{result.text}</span>}
      </div>
      </div>
      )}
    </div>
  )
}

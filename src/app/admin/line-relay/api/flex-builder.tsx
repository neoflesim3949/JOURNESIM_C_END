'use client'

import { useMemo, useState } from 'react'
import { ChevronUp, ChevronDown, X, Plus, Send, Copy, Check, AlertCircle, Settings2 } from 'lucide-react'
import { FlexPreview } from './flex-preview'
import {
  buildFlex, newText, newKV, newImage, newSeparator, newButton, describeBodyComp,
  type LineFlexModel, type BodyComp, type FooterButton, type TextSize, type Align,
} from './flex-builder-model'

function move<T extends { id: string }>(list: T[], id: string, dir: -1 | 1): T[] {
  const i = list.findIndex((x) => x.id === id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= list.length) return list
  const next = [...list]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

const SIZE_OPTS: { v: TextSize; label: string }[] = [
  { v: 'sm', label: '小' }, { v: 'md', label: '中' }, { v: 'lg', label: '大' }, { v: 'xl', label: '特大' },
]
const ALIGN_OPTS: { v: Align; label: string }[] = [
  { v: 'start', label: '靠左' }, { v: 'center', label: '置中' }, { v: 'end', label: '靠右' },
]

export function FlexBuilder({
  model,
  onChange,
}: {
  model: LineFlexModel
  onChange: (fn: (m: LineFlexModel) => LineFlexModel) => void
}) {
  const [styleOpen, setStyleOpen] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [copied, setCopied] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  const built = useMemo(() => buildFlex(model), [model])
  const payload = useMemo(
    () => JSON.stringify({ messages: [{ type: 'flex', altText: built.altText, contents: built.contents }] }, null, 2),
    [built],
  )

  function patch(p: Partial<LineFlexModel>) { onChange((m) => ({ ...m, ...p })) }
  function patchComp(id: string, p: Partial<BodyComp>) {
    onChange((m) => ({ ...m, body: m.body.map((c) => (c.id === id ? ({ ...c, ...p } as BodyComp) : c)) }))
  }
  function patchBtn(id: string, p: Partial<FooterButton>) {
    onChange((m) => ({ ...m, footer: m.footer.map((b) => (b.id === id ? { ...b, ...p } : b)) }))
  }

  async function sendTest() {
    if (built.errors.length) return
    setSending(true); setResult(null)
    const res = await fetch('/api/admin/line-relay/settings', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'test_message', messages: [{ type: 'flex', altText: built.altText, contents: built.contents }] }),
    })
    const d = await res.json()
    setSending(false)
    setResult(d.ok ? { ok: true, text: `已送出：成功 ${d.success} / 失敗 ${d.fail}` } : { ok: false, text: d.error || `失敗：${JSON.stringify(d.results || d)}` })
  }
  function copyPayload() { navigator.clipboard.writeText(payload); setCopied(true); setTimeout(() => setCopied(false), 1500) }

  const field = 'border rounded px-2 py-1 text-sm'
  const chip = 'px-2 py-1 text-xs border rounded hover:bg-gray-50 flex items-center gap-1'

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      {/* ── 編輯區 ── */}
      <div className="space-y-4">
        {/* 標題列 */}
        <div className="border rounded-lg p-3 space-y-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={model.header.enabled} onChange={(e) => patch({ header: { ...model.header, enabled: e.target.checked } })} />
            顯示標題列
          </label>
          {model.header.enabled && (
            <div className="grid grid-cols-[1fr_auto_auto] gap-2 items-end">
              <label className="text-xs text-gray-500">標題文字
                <input className={`${field} w-full mt-1`} value={model.header.text} onChange={(e) => patch({ header: { ...model.header, text: e.target.value } })} />
              </label>
              <label className="text-xs text-gray-500">背景色<br />
                <input type="color" value={model.header.bg} onChange={(e) => patch({ header: { ...model.header, bg: e.target.value } })} className="w-12 h-8 mt-1" />
              </label>
              <label className="text-xs text-gray-500">文字色<br />
                <input type="color" value={model.header.color} onChange={(e) => patch({ header: { ...model.header, color: e.target.value } })} className="w-12 h-8 mt-1" />
              </label>
            </div>
          )}
        </div>

        {/* 主視覺圖 */}
        <div className="border rounded-lg p-3 space-y-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={model.hero.enabled} onChange={(e) => patch({ hero: { ...model.hero, enabled: e.target.checked } })} />
            主視覺圖（頂部大圖）
          </label>
          {model.hero.enabled && (
            <input className={`${field} w-full`} placeholder="https://...（HTTPS 圖片網址）" value={model.hero.url} onChange={(e) => patch({ hero: { ...model.hero, url: e.target.value } })} />
          )}
        </div>

        {/* 內容元件 */}
        <div className="border rounded-lg p-3 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-sm font-medium">內容元件</span>
            <div className="flex gap-1">
              <button className={chip} onClick={() => patch({ body: [...model.body, newKV()] })}><Plus className="w-3 h-3" />欄位</button>
              <button className={chip} onClick={() => patch({ body: [...model.body, newText()] })}><Plus className="w-3 h-3" />文字</button>
              <button className={chip} onClick={() => patch({ body: [...model.body, newImage()] })}><Plus className="w-3 h-3" />圖片</button>
              <button className={chip} onClick={() => patch({ body: [...model.body, newSeparator()] })}><Plus className="w-3 h-3" />分隔線</button>
            </div>
          </div>

          {/* 欄位預設色 */}
          <div className="flex items-center gap-3 text-xs text-gray-500 bg-gray-50 rounded p-2">
            <span className="font-medium text-gray-600">欄位預設色</span>
            <label className="flex items-center gap-1">名稱
              <input type="color" value={model.kvDefaults.labelColor} onChange={(e) => patch({ kvDefaults: { ...model.kvDefaults, labelColor: e.target.value } })} className="w-8 h-6" />
            </label>
            <label className="flex items-center gap-1">內容
              <input type="color" value={model.kvDefaults.valueColor} onChange={(e) => patch({ kvDefaults: { ...model.kvDefaults, valueColor: e.target.value } })} className="w-8 h-6" />
            </label>
            <span className="text-gray-400">所有欄位沿用此配色，個別欄位可在「樣式」覆寫</span>
          </div>

          <div className="space-y-2">
            {model.body.map((c, idx) => (
              <div key={c.id} className="border rounded p-2 space-y-2">
                <div className="flex items-center gap-2">
                  {/* 主要輸入 */}
                  {c.kind === 'kv' && (
                    <>
                      <input className={`${field} flex-1`} placeholder="名稱" value={c.label} onChange={(e) => patchComp(c.id, { label: e.target.value })} />
                      <input className={`${field} flex-1`} placeholder="內容" value={c.value} onChange={(e) => patchComp(c.id, { value: e.target.value })} />
                    </>
                  )}
                  {c.kind === 'text' && (
                    <input className={`${field} flex-1`} placeholder="文字內容" value={c.text} onChange={(e) => patchComp(c.id, { text: e.target.value })} />
                  )}
                  {c.kind === 'image' && (
                    <input className={`${field} flex-1`} placeholder="https://... 圖片網址" value={c.url} onChange={(e) => patchComp(c.id, { url: e.target.value })} />
                  )}
                  {c.kind === 'separator' && <span className="flex-1 text-center text-xs text-gray-400">──── 分隔線 ────</span>}

                  {/* 操作 */}
                  <button className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={idx === 0} onClick={() => patch({ body: move(model.body, c.id, -1) })}><ChevronUp className="w-4 h-4" /></button>
                  <button className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={idx === model.body.length - 1} onClick={() => patch({ body: move(model.body, c.id, 1) })}><ChevronDown className="w-4 h-4" /></button>
                  {(c.kind === 'kv' || c.kind === 'text') && (
                    <button className={`p-1 ${styleOpen === c.id ? 'text-blue-600' : 'text-gray-400 hover:text-gray-700'}`} onClick={() => setStyleOpen(styleOpen === c.id ? null : c.id)} aria-label={`${describeBodyComp(c)} 樣式`}><Settings2 className="w-4 h-4" /></button>
                  )}
                  <button className="p-1 text-gray-400 hover:text-red-600" onClick={() => patch({ body: model.body.filter((x) => x.id !== c.id) })}><X className="w-4 h-4" /></button>
                </div>

                {/* 樣式面板 */}
                {styleOpen === c.id && c.kind === 'kv' && (
                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 border-l-2 border-blue-400 pl-3">
                    <label className="flex items-center gap-1">名稱色
                      <input type="color" value={c.labelColor ?? model.kvDefaults.labelColor} onChange={(e) => patchComp(c.id, { labelColor: e.target.value })} className="w-8 h-6" />
                    </label>
                    <label className="flex items-center gap-1">內容色
                      <input type="color" value={c.valueColor ?? model.kvDefaults.valueColor} onChange={(e) => patchComp(c.id, { valueColor: e.target.value })} className="w-8 h-6" />
                    </label>
                    <button className="underline" onClick={() => patchComp(c.id, { labelColor: null, valueColor: null })}>沿用預設色</button>
                    <label className="flex items-center gap-1"><input type="checkbox" checked={c.valueBold} onChange={(e) => patchComp(c.id, { valueBold: e.target.checked })} />內容粗體</label>
                  </div>
                )}
                {styleOpen === c.id && c.kind === 'text' && (
                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 border-l-2 border-blue-400 pl-3">
                    <label className="flex items-center gap-1">字級
                      <select className={field} value={c.size} onChange={(e) => patchComp(c.id, { size: e.target.value as TextSize })}>
                        {SIZE_OPTS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
                      </select>
                    </label>
                    <label className="flex items-center gap-1">對齊
                      <select className={field} value={c.align} onChange={(e) => patchComp(c.id, { align: e.target.value as Align })}>
                        {ALIGN_OPTS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
                      </select>
                    </label>
                    <label className="flex items-center gap-1">文字色
                      <input type="color" value={c.color} onChange={(e) => patchComp(c.id, { color: e.target.value })} className="w-8 h-6" />
                    </label>
                    <label className="flex items-center gap-1"><input type="checkbox" checked={c.bold} onChange={(e) => patchComp(c.id, { bold: e.target.checked })} />粗體</label>
                  </div>
                )}
              </div>
            ))}
            {model.body.length === 0 && <div className="text-xs text-gray-400 text-center py-3">尚無內容元件，請用上方按鈕新增</div>}
          </div>
        </div>

        {/* 底部按鈕 */}
        <div className="border rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">底部按鈕</span>
            <button className={chip} onClick={() => patch({ footer: [...model.footer, newButton()] })}><Plus className="w-3 h-3" />按鈕</button>
          </div>
          {model.footer.map((b, idx) => (
            <div key={b.id} className="space-y-1 border rounded p-2">
              <div className="flex items-center gap-2">
                <input className={`${field} flex-1`} placeholder="按鈕文字" value={b.label} onChange={(e) => patchBtn(b.id, { label: e.target.value })} />
                <select className={field} value={b.style} onChange={(e) => patchBtn(b.id, { style: e.target.value as FooterButton['style'] })}>
                  <option value="primary">實心</option><option value="secondary">淺底</option><option value="link">文字</option>
                </select>
                <input type="color" value={b.color} onChange={(e) => patchBtn(b.id, { color: e.target.value })} className="w-8 h-7" />
                <button className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={idx === 0} onClick={() => patch({ footer: move(model.footer, b.id, -1) })}><ChevronUp className="w-4 h-4" /></button>
                <button className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={idx === model.footer.length - 1} onClick={() => patch({ footer: move(model.footer, b.id, 1) })}><ChevronDown className="w-4 h-4" /></button>
                <button className="p-1 text-gray-400 hover:text-red-600" onClick={() => patch({ footer: model.footer.filter((x) => x.id !== b.id) })}><X className="w-4 h-4" /></button>
              </div>
              <input className={`${field} w-full`} placeholder="連結 https://..." value={b.url} onChange={(e) => patchBtn(b.id, { url: e.target.value })} />
            </div>
          ))}
        </div>

        {/* altText */}
        <div>
          <label className="text-xs font-medium text-gray-600">altText（通知列／聊天列表預覽文字）</label>
          <input className={`${field} w-full mt-1`} value={model.altText} onChange={(e) => patch({ altText: e.target.value })} />
        </div>
      </div>

      {/* ── 預覽 / 輸出 ── */}
      <div className="space-y-3 lg:sticky lg:top-4 self-start">
        <label className="text-xs font-medium text-gray-600">預覽（近似渲染）</label>
        <div className="rounded-xl border bg-[#8aaed6] p-4 min-h-60 overflow-auto">
          <FlexPreview contents={built.contents} />
        </div>

        {built.errors.length > 0 && (
          <div className="text-xs text-red-600 bg-red-50 rounded-lg p-2 space-y-1">
            {built.errors.map((e, i) => <div key={i} className="flex items-start gap-1.5"><AlertCircle className="w-3.5 h-3.5 flex-none mt-0.5" />{e}</div>)}
          </div>
        )}
        {built.warnings.map((w, i) => <div key={i} className="text-xs text-amber-600">{w}</div>)}

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={sendTest} disabled={built.errors.length > 0 || sending}
            className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50">
            <Send className="w-4 h-4" /> {sending ? '發送中...' : '發送到測試對象'}
          </button>
          <button onClick={copyPayload} className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50">
            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />} {copied ? '已複製' : '複製 payload'}
          </button>
          {result && <span className={`text-sm ${result.ok ? 'text-green-700' : 'text-red-600'}`}>{result.text}</span>}
        </div>
        <p className="text-[11px] text-gray-400">近似渲染僅供排版參考，實際樣式以 LINE App 為準。</p>
      </div>
    </div>
  )
}

/**
 * 可視化 Flex 編輯器的資料模型 ＋「模型 → LINE Flex JSON」翻譯。
 *
 * 移植自 FUFU 專案 src/modules/notifications/templateModel.ts + lineFlex.ts，
 * 只取 LINE Flex 需要的部分（拿掉 Email 區塊、通知事件、{{變數}} 代入）。
 * 編輯器只認得這裡的 LineFlexModel，LINE 只認得官方 Flex JSON，本檔負責翻譯。
 */

export type TextSize = 'sm' | 'md' | 'lg' | 'xl'
export type Align = 'start' | 'center' | 'end'

let seq = 0
export const uid = (prefix: string) => `${prefix}_${Date.now()}_${seq++}`

/** 金色（官網主色），按鈕預設底色 */
export const GOLD = '#d4a24a'
/** kv 欄位的預設配色 */
export const KV_LABEL_COLOR = '#8c8c8c'
export const KV_VALUE_COLOR = '#555555'
export const KV_VALUE_STRONG_COLOR = '#111111'

export interface TextComp {
  id: string
  kind: 'text'
  text: string
  size: TextSize
  bold: boolean
  color: string
  align: Align
}
/** 欄位（名稱 / 內容 兩欄一列）；顏色 null = 沿用卡片預設色 */
export interface KVComp {
  id: string
  kind: 'kv'
  label: string
  value: string
  labelColor: string | null
  valueColor: string | null
  valueBold: boolean
}
export interface ImageComp { id: string; kind: 'image'; url: string }
export interface SeparatorComp { id: string; kind: 'separator' }
export type BodyComp = TextComp | KVComp | ImageComp | SeparatorComp

export interface KVDefaults { labelColor: string; valueColor: string }

export function resolveKVColors(
  o: { labelColor: string | null; valueColor: string | null },
  d: KVDefaults,
): KVDefaults {
  return { labelColor: o.labelColor ?? d.labelColor, valueColor: o.valueColor ?? d.valueColor }
}

export interface FooterButton {
  id: string
  label: string
  style: 'primary' | 'secondary' | 'link'
  color: string
  url: string
}

export interface LineFlexModel {
  altText: string
  header: { enabled: boolean; text: string; bg: string; color: string }
  hero: { enabled: boolean; url: string }
  body: BodyComp[]
  footer: FooterButton[]
  kvDefaults: KVDefaults
}

export const newText = (text = '文字內容'): TextComp => ({ id: uid('t'), kind: 'text', text, size: 'md', bold: false, color: '#333333', align: 'start' })
export const newKV = (label = '欄位名稱', value = '內容', strong = false): KVComp => ({
  id: uid('kv'), kind: 'kv', label, value, labelColor: null, valueColor: strong ? KV_VALUE_STRONG_COLOR : null, valueBold: strong,
})
export const newImage = (url = ''): ImageComp => ({ id: uid('img'), kind: 'image', url })
export const newSeparator = (): SeparatorComp => ({ id: uid('sep'), kind: 'separator' })
export const newButton = (label = '查看詳情'): FooterButton => ({ id: uid('btn'), label, style: 'primary', color: GOLD, url: 'https://esimbao.com' })

export function describeBodyComp(c: BodyComp): string {
  switch (c.kind) {
    case 'kv': return c.label.trim() || '欄位'
    case 'text': return c.text.trim() || '文字'
    case 'image': return '圖片'
    case 'separator': return '分隔線'
  }
}

/** 空白編輯器的起始內容 */
export function emptyModel(): LineFlexModel {
  return {
    altText: '新訊息通知',
    header: { enabled: true, text: '付款成功，感謝您的訂購', bg: '#111111', color: GOLD },
    hero: { enabled: false, url: '' },
    body: [
      newKV('訂單編號', 'A241212001'),
      newKV('商品', '日本 eSIM 5GB／7 天'),
      newKV('金額', 'NT$1,280', true),
      newSeparator(),
      newText('感謝您的訂購，祝旅途順利！'),
    ],
    footer: [newButton('查看訂單')],
    kvDefaults: { labelColor: KV_LABEL_COLOR, valueColor: KV_VALUE_COLOR },
  }
}

function isValidImageUrl(url: string): boolean {
  try { const u = new URL(url.trim()); return u.protocol === 'https:' && u.hostname.length > 0 } catch { return false }
}
function isValidActionUri(url: string): boolean {
  try {
    const u = new URL(url.trim())
    if (u.protocol === 'tel:') return u.pathname.length > 0
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.length > 0
  } catch { return false }
}

/** 單一內容元件 → Flex 節點（best-effort：即使有問題也盡量產生，供預覽；問題寫進 errors 以擋住送出） */
function compToNode(comp: BodyComp, errors: string[], kvDefaults: KVDefaults): Record<string, unknown> {
  switch (comp.kind) {
    case 'kv': {
      const label = comp.label.trim()
      const value = comp.value.trim()
      const colors = resolveKVColors(comp, kvDefaults)
      if (!label && !value) errors.push('有一組「欄位」的名稱與內容都是空的')
      return {
        type: 'box', layout: 'baseline', spacing: 'sm',
        contents: [
          { type: 'text', text: label || ' ', color: colors.labelColor, size: 'sm', flex: 2 },
          { type: 'text', text: value || ' ', wrap: true, size: 'sm', flex: 4, align: 'end', color: colors.valueColor, ...(comp.valueBold ? { weight: 'bold' } : {}) },
        ],
      }
    }
    case 'text': {
      const text = comp.text.trim()
      if (!text) errors.push('有一則「文字」元件是空的')
      return { type: 'text', text: text || ' ', size: comp.size, align: comp.align, color: comp.color, wrap: true, ...(comp.bold ? { weight: 'bold' } : {}) }
    }
    case 'image': {
      const url = comp.url.trim()
      if (!isValidImageUrl(url)) errors.push(url ? `圖片網址不是有效的 HTTPS 網址：${url}` : '有一張「圖片」還沒填網址')
      return { type: 'image', url, size: 'full', aspectMode: 'cover', margin: 'md' }
    }
    case 'separator':
      return { type: 'separator', margin: 'md' }
  }
}

export interface BuildResult {
  contents: Record<string, unknown>
  altText: string
  errors: string[]
  warnings: string[]
}

const ALT_TEXT_MAX = 400

/** 模型 → Flex bubble（contents）＋ altText。errors 非空代表不該送出，但 contents 仍可供預覽。 */
export function buildFlex(model: LineFlexModel): BuildResult {
  const errors: string[] = []
  const warnings: string[] = []

  const bodyContents = model.body.map((c) => compToNode(c, errors, model.kvDefaults))
  if (bodyContents.length === 0) errors.push('內容元件是空的，Flex 卡片至少需要一個元件')

  const bubble: Record<string, unknown> = {
    type: 'bubble',
    body: { type: 'box', layout: 'vertical', spacing: 'md', contents: bodyContents },
  }

  if (model.header.enabled) {
    const t = model.header.text.trim()
    if (!t) errors.push('標題列已開啟但文字是空的')
    bubble.header = {
      type: 'box', layout: 'vertical', backgroundColor: model.header.bg, paddingAll: 'lg',
      contents: [{ type: 'text', text: t || ' ', color: model.header.color, weight: 'bold', size: 'lg', wrap: true }],
    }
  }

  if (model.hero.enabled) {
    const url = model.hero.url.trim()
    if (!isValidImageUrl(url)) errors.push(url ? `主視覺圖網址不是有效的 HTTPS 網址：${url}` : '主視覺圖已開啟但沒填網址')
    bubble.hero = { type: 'image', url, size: 'full', aspectRatio: '20:13', aspectMode: 'cover' }
  }

  if (model.footer.length > 0) {
    const buttons = model.footer.map((btn) => {
      const label = btn.label.trim()
      const uri = btn.url.trim()
      if (!label) errors.push('有一個底部按鈕沒有文字')
      if (!isValidActionUri(uri)) errors.push(label ? `按鈕「${label}」的連結無效：${uri || '（空白）'}` : '有一個按鈕還沒填連結')
      return { type: 'button', style: btn.style, color: btn.color, action: { type: 'uri', label: (label || '按鈕').slice(0, 20), uri: uri || 'https://esimbao.com' } }
    })
    bubble.footer = { type: 'box', layout: 'vertical', spacing: 'sm', contents: buttons }
  }

  let altText = model.altText.trim()
  if (!altText) errors.push('替代文字 altText 不可空白')
  if (altText.length > ALT_TEXT_MAX) { altText = altText.slice(0, ALT_TEXT_MAX); warnings.push(`替代文字超過 ${ALT_TEXT_MAX} 字，已截斷`) }

  return { contents: bubble, altText, errors, warnings }
}

'use client'

/**
 * 簡易 LINE Flex Message 預覽器（近似渲染，非官方）。
 * 支援常用結構：bubble / carousel；box / text / span / button / image / icon / separator / filler。
 * 目的是讓後台人員貼 JSON 後能看出版面，不追求與 LINE 像素級一致。
 */

import React from 'react'

type Obj = Record<string, unknown>

const TEXT_SIZE: Record<string, number> = { xxs: 11, xs: 13, sm: 14, md: 16, lg: 19, xl: 22, xxl: 27, '3xl': 33, '4xl': 40, '5xl': 48 }
const SPACING: Record<string, number> = { none: 0, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 }
const IMG_SIZE: Record<string, number> = { xxs: 40, xs: 60, sm: 80, md: 100, lg: 120, xl: 140, xxl: 160, '3xl': 180, '4xl': 200, '5xl': 220 }
const ICON_SIZE: Record<string, number> = { xxs: 12, xs: 14, sm: 16, md: 20, lg: 24, xl: 28, xxl: 32, '3xl': 36, '4xl': 42, '5xl': 48 }
const BUBBLE_W: Record<string, number> = { nano: 120, micro: 160, kilo: 240, mega: 300, giga: 386 }
const WEIGHT: Record<string, number> = { regular: 400, bold: 700 }

function str(v: unknown): string | undefined { return typeof v === 'string' ? v : undefined }
function num(v: unknown): number | undefined { return typeof v === 'number' ? v : undefined }

/** 把 LINE 的尺寸值（關鍵字 / px / %）轉成 CSS 長度 */
function sizeToCss(v: unknown, map: Record<string, number>): string | undefined {
  const s = str(v)
  if (s == null) return undefined
  if (s === 'full') return '100%'
  if (s.endsWith('px')) return s
  if (s.endsWith('%')) return s
  if (map[s] != null) return `${map[s]}px`
  return s
}

function spacingPx(v: unknown): number {
  const s = str(v)
  if (s == null) return 0
  if (SPACING[s] != null) return SPACING[s]
  if (s.endsWith('px')) return parseInt(s, 10) || 0
  return 0
}

function Text({ node }: { node: Obj }) {
  const style: React.CSSProperties = {
    fontSize: TEXT_SIZE[str(node.size) || 'md'] ?? 16,
    fontWeight: WEIGHT[str(node.weight) || 'regular'] ?? 400,
    color: str(node.color) || '#111111',
    textAlign: (str(node.align) as React.CSSProperties['textAlign']) || 'left',
    lineHeight: 1.35,
    flex: node.flex != null ? `${num(node.flex)} ${num(node.flex)} 0%` : '0 1 auto',
  }
  const wrap = node.wrap === true
  if (!wrap) { style.whiteSpace = 'nowrap'; style.overflow = 'hidden'; style.textOverflow = 'ellipsis' }
  const maxLines = num(node.maxLines)
  if (wrap && maxLines) {
    style.display = '-webkit-box'; (style as Record<string, unknown>).WebkitLineClamp = maxLines
    ;(style as Record<string, unknown>).WebkitBoxOrient = 'vertical'; style.overflow = 'hidden'
  }
  if (str(node.decoration) === 'underline') style.textDecoration = 'underline'
  if (str(node.decoration) === 'line-through') style.textDecoration = 'line-through'
  if (str(node.style) === 'italic') style.fontStyle = 'italic'

  const spans = Array.isArray(node.contents) ? (node.contents as Obj[]) : null
  return (
    <div style={style}>
      {spans
        ? spans.map((sp, i) => (
            <span key={i} style={{ fontSize: sp.size ? TEXT_SIZE[str(sp.size)!] : undefined, fontWeight: WEIGHT[str(sp.weight) || 'regular'], color: str(sp.color), textDecoration: str(sp.decoration) === 'underline' ? 'underline' : undefined }}>
              {str(sp.text)}
            </span>
          ))
        : (str(node.text) ?? '')}
    </div>
  )
}

function ImageNode({ node }: { node: Obj }) {
  const w = sizeToCss(node.size, IMG_SIZE) || '100%'
  const ratio = str(node.aspectRatio) // "20:13"
  let aspect: string | undefined
  if (ratio && ratio.includes(':')) { const [a, b] = ratio.split(':').map(Number); if (a && b) aspect = `${a} / ${b}` }
  const cover = str(node.aspectMode) === 'cover'
  const alignSelf = { start: 'flex-start', center: 'center', end: 'flex-end' }[str(node.align) || 'center']
  return (
    <div style={{ width: w === '100%' ? '100%' : undefined, alignSelf, marginTop: spacingPx(node.margin), backgroundColor: str(node.backgroundColor) }}>
      {str(node.url)
        ? <img src={str(node.url)} alt="" style={{ width: w, aspectRatio: aspect || '1 / 1', objectFit: cover ? 'cover' : 'contain', display: 'block', borderRadius: 2 }} />
        : <div style={{ width: w, aspectRatio: aspect || '1 / 1', background: '#e5e7eb', display: 'grid', placeItems: 'center', color: '#9ca3af', fontSize: 11 }}>image</div>}
    </div>
  )
}

function IconNode({ node }: { node: Obj }) {
  const s = sizeToCss(node.size, ICON_SIZE) || '20px'
  return str(node.url)
    ? <img src={str(node.url)} alt="" style={{ width: s, height: s, objectFit: 'contain', marginLeft: spacingPx(node.margin), verticalAlign: 'middle' }} />
    : <span style={{ display: 'inline-block', width: s, height: s, background: '#e5e7eb', borderRadius: 2, marginLeft: spacingPx(node.margin) }} />
}

function Button({ node }: { node: Obj }) {
  const styleKind = str(node.style) || 'link'
  const color = str(node.color)
  const height = str(node.height) === 'sm' ? 36 : 44
  const base: React.CSSProperties = {
    minHeight: height, display: 'flex', alignItems: 'center', justifyContent: 'center',
    borderRadius: 6, fontSize: 15, fontWeight: 700, padding: '0 12px', marginTop: spacingPx(node.margin),
    flex: node.flex != null ? `${num(node.flex)} ${num(node.flex)} 0%` : undefined,
  }
  if (styleKind === 'primary') { base.background = color || '#17c950'; base.color = '#ffffff' }
  else if (styleKind === 'secondary') { base.background = color || '#e8eaec'; base.color = '#111111' }
  else { base.background = 'transparent'; base.color = color || '#17c950' }
  const action = (node.action as Obj) || {}
  return <div style={base}>{str(action.label) || '按鈕'}</div>
}

function Separator({ node }: { node: Obj }) {
  return <div style={{ height: 1, background: str(node.color) || '#e5e7eb', marginTop: spacingPx(node.margin), marginBottom: spacingPx(node.margin) }} />
}

function Box({ node }: { node: Obj }) {
  const layout = str(node.layout) || 'vertical'
  const horizontal = layout === 'horizontal' || layout === 'baseline'
  const style: React.CSSProperties = {
    display: 'flex',
    flexDirection: horizontal ? 'row' : 'column',
    gap: spacingPx(node.spacing),
    backgroundColor: str(node.backgroundColor),
    borderRadius: sizeToCss(node.cornerRadius, SPACING),
    border: num(node.borderWidth) || str(node.borderWidth) ? `${sizeToCss(node.borderWidth, SPACING) || '1px'} solid ${str(node.borderColor) || '#e5e7eb'}` : undefined,
    marginTop: spacingPx(node.margin),
    width: sizeToCss(node.width, {}),
    height: sizeToCss(node.height, {}),
    flex: node.flex != null ? `${num(node.flex)} ${num(node.flex)} 0%` : undefined,
    justifyContent: mapJustify(str(node.justifyContent)),
    alignItems: mapAlign(str(node.alignItems)) ?? (layout === 'baseline' ? 'baseline' : undefined),
    position: 'relative',
  }
  const padAll = spacingPx(node.paddingAll)
  style.padding = padAll || undefined
  if (node.paddingTop) style.paddingTop = spacingPx(node.paddingTop)
  if (node.paddingBottom) style.paddingBottom = spacingPx(node.paddingBottom)
  if (node.paddingStart) style.paddingLeft = spacingPx(node.paddingStart)
  if (node.paddingEnd) style.paddingRight = spacingPx(node.paddingEnd)

  const children = Array.isArray(node.contents) ? (node.contents as Obj[]) : []
  return (
    <div style={style}>
      {children.map((c, i) => <Component key={i} node={c} inRow={horizontal} />)}
    </div>
  )
}

function mapJustify(v?: string): React.CSSProperties['justifyContent'] {
  switch (v) { case 'center': return 'center'; case 'flex-end': return 'flex-end'; case 'space-between': return 'space-between'; case 'space-around': return 'space-around'; case 'space-evenly': return 'space-evenly'; default: return undefined }
}
function mapAlign(v?: string): React.CSSProperties['alignItems'] {
  switch (v) { case 'center': return 'center'; case 'flex-end': return 'flex-end'; case 'flex-start': return 'flex-start'; default: return undefined }
}

function Component({ node, inRow }: { node: Obj; inRow?: boolean }) {
  switch (str(node.type)) {
    case 'box': return <Box node={node} />
    case 'text': return <div style={inRow ? { flex: node.flex != null ? `${num(node.flex)} ${num(node.flex)} 0%` : '1 1 0%', minWidth: 0 } : undefined}><Text node={node} /></div>
    case 'button': return <Button node={node} />
    case 'image': return <ImageNode node={node} />
    case 'icon': return <IconNode node={node} />
    case 'separator': return <Separator node={node} />
    case 'filler': return <div style={{ flex: node.flex != null ? `${num(node.flex)} ${num(node.flex)} 0%` : '1 1 auto' }} />
    case 'span': return <span>{str(node.text)}</span>
    default: return <div style={{ fontSize: 11, color: '#9ca3af' }}>[{str(node.type) || '未知元件'}]</div>
  }
}

function blockStyle(styles: Obj | undefined, key: string): React.CSSProperties {
  const s = styles?.[key] as Obj | undefined
  if (!s) return {}
  return { backgroundColor: str(s.backgroundColor), borderTop: s.separator ? `1px solid ${str(s.separatorColor) || '#e5e7eb'}` : undefined }
}

function Bubble({ node }: { node: Obj }) {
  const width = BUBBLE_W[str(node.size) || 'mega'] ?? 300
  const styles = node.styles as Obj | undefined
  const blocks: [string, Obj | undefined][] = [
    ['header', node.header as Obj],
    ['hero', node.hero as Obj],
    ['body', node.body as Obj],
    ['footer', node.footer as Obj],
  ]
  return (
    <div style={{ width, background: '#ffffff', borderRadius: 10, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,.18)', flex: '0 0 auto' }}>
      {blocks.map(([key, block]) => {
        if (!block) return null
        const sstyle = blockStyle(styles, key)
        // 區塊自身的底色（如標題列的 backgroundColor）應延伸到卡片邊緣，與 LINE 一致。
        const bg = str(block.backgroundColor) ?? sstyle.backgroundColor
        // 區塊已自帶 padding（如標題列 paddingAll）時，外層不再補 padding，避免底色被白框包住。
        const hasOwnPad = ['paddingAll', 'paddingTop', 'paddingBottom', 'paddingStart', 'paddingEnd'].some((k) => block[k] != null)
        const pad = key === 'hero' ? 0 : hasOwnPad ? 0 : 14
        return (
          <div key={key} style={{ ...sstyle, padding: pad, backgroundColor: bg }}>
            {key === 'hero' && str(block.type) === 'image' ? <ImageNode node={{ ...block, size: block.size || 'full' }} /> : <Component node={block} />}
          </div>
        )
      })}
    </div>
  )
}

export function FlexPreview({ contents }: { contents: unknown }) {
  const c = contents as Obj
  if (!c || typeof c !== 'object') return <div className="text-xs text-gray-400 p-4">無內容</div>
  if (str(c.type) === 'carousel') {
    const bubbles = Array.isArray(c.contents) ? (c.contents as Obj[]) : []
    return (
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: 4 }}>
        {bubbles.map((b, i) => <Bubble key={i} node={b} />)}
      </div>
    )
  }
  if (str(c.type) === 'bubble') return <Bubble node={c} />
  return <div className="text-xs text-red-500 p-4">contents 必須是 bubble 或 carousel</div>
}

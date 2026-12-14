'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Copy, Check, Wand2 } from 'lucide-react'

const BASE = 'https://esimbao.com'
const ENDPOINT = `${BASE}/api/line-relay/inbound`

function Code({ children }: { children: string }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(children)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="relative group">
      <pre className="bg-gray-900 text-gray-100 rounded-lg p-4 text-xs overflow-auto">{children}</pre>
      <button onClick={copy} className="absolute top-2 right-2 px-2 py-1 bg-gray-700 text-gray-100 rounded text-xs flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}{copied ? '已複製' : '複製'}
      </button>
    </div>
  )
}

interface Field {
  name: string
  type: string
  required: boolean
  desc: string
}

function Fields({ rows }: { rows: Field[] }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-500">
          <tr>
            <th className="text-left px-3 py-2 font-medium w-40">欄位</th>
            <th className="text-left px-3 py-2 font-medium w-28">型別</th>
            <th className="text-left px-3 py-2 font-medium w-20">必填</th>
            <th className="text-left px-3 py-2 font-medium">說明</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => (
            <tr key={f.name} className="border-t align-top">
              <td className="px-3 py-2"><code className="text-xs bg-gray-100 px-1 rounded">{f.name}</code></td>
              <td className="px-3 py-2 text-gray-600">{f.type}</td>
              <td className="px-3 py-2">
                {f.required
                  ? <span className="text-xs text-red-600 font-medium">必填</span>
                  : <span className="text-xs text-gray-400">選填</span>}
              </td>
              <td className="px-3 py-2 text-gray-700">{f.desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function LineRelayApiDocPage() {
  const [apiKey, setApiKey] = useState('<你的 API Key>')

  useEffect(() => {
    fetch('/api/admin/line-relay/settings').then((r) => r.json()).then((d) => { if (d.apiKey) setApiKey(d.apiKey) }).catch(() => {})
  }, [])

  const curlText = `curl -X POST '${ENDPOINT}' \\
  -H 'X-Relay-Key: ${apiKey}' \\
  -H 'Content-Type: application/json' \\
  -d '{
    "messages": [
      { "type": "text", "text": "您有一筆新訂單 #12345" }
    ]
  }'`

  const curlFlex = `curl -X POST '${ENDPOINT}' \\
  -H 'X-Relay-Key: ${apiKey}' \\
  -H 'Content-Type: application/json' \\
  -d '{
    "messages": [
      {
        "type": "flex",
        "altText": "新訂單通知",
        "contents": {
          "type": "bubble",
          "body": {
            "type": "box", "layout": "vertical",
            "contents": [
              { "type": "text", "text": "新訂單 #12345", "weight": "bold", "size": "lg" },
              { "type": "text", "text": "金額 NT$1,280", "color": "#888888" }
            ]
          }
        }
      }
    ]
  }'`

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">LINE 通知轉發 · API 規格說明</h1>
        <p className="mt-1 text-sm text-gray-500">提供給「對方系統」接入用。對方以 LINE 原生訊息格式把訊息丟給本端點，本站原樣轉發給後台設定的對象。</p>
      </div>

      <section className="bg-white rounded-xl border p-5 space-y-3">
        <h2 className="font-semibold">端點</h2>
        <div className="flex items-center gap-2 text-sm">
          <span className="px-2 py-1 bg-green-100 text-green-700 rounded font-mono text-xs">POST</span>
          <code className="font-mono text-sm">{ENDPOINT}</code>
        </div>
        <p className="text-sm text-gray-500">此端點公開（不需後台登入），僅以 API Key 驗證。發送對象固定由後台「參數設定」決定，payload 不需也不會指定對象。</p>
      </section>

      <section className="bg-white rounded-xl border p-5 space-y-3">
        <h2 className="font-semibold">認證</h2>
        <p className="text-sm text-gray-600">每次請求須於 Header 帶 API Key，二擇一：</p>
        <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">
          <li><code className="bg-gray-100 px-1 rounded text-xs">X-Relay-Key: {apiKey}</code></li>
          <li><code className="bg-gray-100 px-1 rounded text-xs">Authorization: Bearer {apiKey}</code></li>
        </ul>
        <p className="text-xs text-gray-400">Key 可於「參數設定」查看與重新產生。Key 錯誤或未啟用服務時，請求會被拒絕。</p>
      </section>

      <section className="bg-white rounded-xl border p-5 space-y-4">
        <h2 className="font-semibold">請求內容（Body）</h2>
        <p className="text-sm text-gray-600">
          JSON，內容是 <b>LINE 原生的訊息物件陣列</b>（與 LINE Messaging API push 的 <code className="bg-gray-100 px-1 rounded text-xs">messages</code> 欄位完全相同），
          支援 text、flex 等所有 LINE 訊息型別。本端點<b>原樣轉發</b>，不改寫內容。單次 1～5 則。接受三種寫法：
        </p>
        <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">
          <li><code className="bg-gray-100 px-1 rounded text-xs">{'{ "messages": [ ... ] }'}</code>（建議）</li>
          <li><code className="bg-gray-100 px-1 rounded text-xs">{'[ { "type": "text", ... } ]'}</code>（直接給陣列）</li>
          <li><code className="bg-gray-100 px-1 rounded text-xs">{'{ "type": "text", "text": "..." }'}</code>（單一則）</li>
        </ul>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">頂層欄位</h3>
          <Fields rows={[
            { name: 'messages', type: 'array', required: true, desc: 'LINE 訊息物件陣列，1～5 個。每個物件的欄位依 type 而定（見下）。' },
          ]} />
          <p className="text-xs text-gray-400">註：發送對象（to）由後台「參數設定」固定，請勿在 body 內帶 to；帶了也會被忽略。</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">共同欄位（每個訊息物件）</h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: '訊息型別。常用 "text"（純文字）、"flex"（Flex 版型）。其餘 LINE 型別（image、sticker、template…）亦照單全收。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">文字訊息 <code className="text-xs bg-gray-100 px-1 rounded">type: &quot;text&quot;</code></h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: '固定為 "text"。' },
            { name: 'text', type: 'string', required: true, desc: '訊息文字，上限 5000 字。可含換行 \\n 與 LINE 表情符號。' },
            { name: 'emojis', type: 'array', required: false, desc: 'LINE 表情符號定義（搭配 text 內的佔位符使用），依 LINE 規範。' },
            { name: 'quickReply', type: 'object', required: false, desc: '快速回覆按鈕，依 LINE 規範。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">Flex 訊息 <code className="text-xs bg-gray-100 px-1 rounded">type: &quot;flex&quot;</code></h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: '固定為 "flex"。' },
            { name: 'altText', type: 'string', required: true, desc: '替代文字，上限 400 字。顯示於聊天列表預覽與通知列（Flex 無法呈現時的後備文字）。' },
            { name: 'contents', type: 'object', required: true, desc: 'Flex 容器，為 bubble（單張）或 carousel（多張輪播）。結構見下方完整欄位。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">容器：bubble（單張卡片）</h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: '固定為 "bubble"。' },
            { name: 'size', type: 'string', required: false, desc: '卡片寬度：nano / micro / kilo / mega（預設）/ giga。' },
            { name: 'direction', type: 'string', required: false, desc: '文字方向：ltr（預設）/ rtl。' },
            { name: 'header', type: 'object', required: false, desc: '頂部區塊，內容為一個 box。' },
            { name: 'hero', type: 'object', required: false, desc: '主視覺區塊，通常放 image（或 box / video）。' },
            { name: 'body', type: 'object', required: false, desc: '主內容區塊，內容為一個 box。' },
            { name: 'footer', type: 'object', required: false, desc: '底部區塊，通常放按鈕，內容為一個 box。' },
            { name: 'styles', type: 'object', required: false, desc: '各區塊的樣式（背景色、分隔線）。見下方 styles。' },
            { name: 'action', type: 'object', required: false, desc: '點整張卡片時觸發的動作。見下方 action。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">容器：carousel（多張輪播）</h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: '固定為 "carousel"。' },
            { name: 'contents', type: 'bubble[]', required: true, desc: 'bubble 陣列，1～12 張，橫向滑動。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">區塊樣式：styles.header / hero / body / footer</h3>
          <Fields rows={[
            { name: 'backgroundColor', type: 'string', required: false, desc: '該區塊背景色，#RRGGBB。' },
            { name: 'separator', type: 'boolean', required: false, desc: '是否在該區塊上緣畫分隔線。' },
            { name: 'separatorColor', type: 'string', required: false, desc: '分隔線顏色，#RRGGBB。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">元件：box（版面容器，可巢狀）</h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: '固定為 "box"。' },
            { name: 'layout', type: 'string', required: true, desc: '排列方向：vertical（直）/ horizontal（橫）/ baseline（橫＋文字基線對齊）。' },
            { name: 'contents', type: 'component[]', required: true, desc: '子元件陣列（box / text / button / image / icon / separator / filler）。' },
            { name: 'spacing', type: 'string', required: false, desc: '子元件間距：none / xs / sm / md / lg / xl / xxl 或 Npx。' },
            { name: 'margin', type: 'string', required: false, desc: '與前一個元件的間距，同上關鍵字或 Npx。' },
            { name: 'paddingAll / paddingTop / paddingBottom / paddingStart / paddingEnd', type: 'string', required: false, desc: '內距，關鍵字或 Npx 或 %。' },
            { name: 'backgroundColor', type: 'string', required: false, desc: '背景色，#RRGGBB(AA)。' },
            { name: 'cornerRadius', type: 'string', required: false, desc: '圓角，關鍵字或 Npx。' },
            { name: 'borderWidth / borderColor', type: 'string', required: false, desc: '外框線寬與顏色。' },
            { name: 'width / height', type: 'string', required: false, desc: '固定寬 / 高，Npx 或 %。' },
            { name: 'flex', type: 'number', required: false, desc: '在父 box 主軸上的伸縮比例（0＝不伸縮）。' },
            { name: 'justifyContent', type: 'string', required: false, desc: '主軸對齊：flex-start / center / flex-end / space-between / space-around / space-evenly。' },
            { name: 'alignItems', type: 'string', required: false, desc: '交叉軸對齊：flex-start / center / flex-end。' },
            { name: 'action', type: 'object', required: false, desc: '點此 box 觸發的動作。見下方 action。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">元件：text（文字）</h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: '固定為 "text"。' },
            { name: 'text', type: 'string', required: true, desc: '文字內容（若用 contents 放 span 則可省略）。' },
            { name: 'contents', type: 'span[]', required: false, desc: '以多段 span 組成一行不同樣式的文字。' },
            { name: 'size', type: 'string', required: false, desc: 'xxs / xs / sm / md（預設）/ lg / xl / xxl / 3xl / 4xl / 5xl 或 Npx。' },
            { name: 'weight', type: 'string', required: false, desc: 'regular（預設）/ bold。' },
            { name: 'color', type: 'string', required: false, desc: '文字顏色，#RRGGBB。' },
            { name: 'align', type: 'string', required: false, desc: '水平對齊：start（預設）/ center / end。' },
            { name: 'gravity', type: 'string', required: false, desc: '垂直對齊：top / center / bottom。' },
            { name: 'wrap', type: 'boolean', required: false, desc: '是否自動換行（預設 false，超出以 … 截斷）。' },
            { name: 'maxLines', type: 'number', required: false, desc: '最多顯示行數，超出截斷（需 wrap:true）。' },
            { name: 'decoration', type: 'string', required: false, desc: 'none / underline / line-through。' },
            { name: 'style', type: 'string', required: false, desc: 'normal / italic。' },
            { name: 'flex', type: 'number', required: false, desc: '在父 box 主軸上的伸縮比例。' },
            { name: 'margin', type: 'string', required: false, desc: '與前一個元件的間距。' },
          ]} />
          <p className="text-xs text-gray-500">span（text.contents 內）：<code className="bg-gray-100 px-1 rounded">text</code>（必填）、<code className="bg-gray-100 px-1 rounded">size</code>、<code className="bg-gray-100 px-1 rounded">weight</code>、<code className="bg-gray-100 px-1 rounded">color</code>、<code className="bg-gray-100 px-1 rounded">decoration</code>。</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">元件：button（按鈕）</h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: '固定為 "button"。' },
            { name: 'action', type: 'object', required: true, desc: '按下觸發的動作（label 即按鈕文字）。見下方 action。' },
            { name: 'style', type: 'string', required: false, desc: 'link（預設，純文字）/ primary（實心）/ secondary（淺底）。' },
            { name: 'color', type: 'string', required: false, desc: 'primary/secondary 的底色，或 link 的文字色，#RRGGBB。' },
            { name: 'height', type: 'string', required: false, desc: 'sm / md（預設）。' },
            { name: 'margin / flex / gravity', type: 'string / number', required: false, desc: '同其他元件。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">元件：image（圖片）</h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: '固定為 "image"。' },
            { name: 'url', type: 'string', required: true, desc: '圖片網址（HTTPS，JPEG／PNG，建議 ≤ 1MB）。' },
            { name: 'size', type: 'string', required: false, desc: 'xxs…5xl / full 或 Npx / %。預設 md。hero 常用 full。' },
            { name: 'aspectRatio', type: 'string', required: false, desc: '寬高比，如 "20:13"、"1:1"（預設 1:1）。' },
            { name: 'aspectMode', type: 'string', required: false, desc: 'fit（完整顯示，預設）/ cover（填滿裁切）。' },
            { name: 'align / gravity / margin', type: 'string', required: false, desc: '對齊與間距。' },
            { name: 'backgroundColor', type: 'string', required: false, desc: '圖片底色（透明圖用），#RRGGBB。' },
            { name: 'action', type: 'object', required: false, desc: '點圖片觸發的動作。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">元件：icon / separator / filler</h3>
          <Fields rows={[
            { name: 'icon.url', type: 'string', required: true, desc: 'icon：行內小圖（僅限 baseline box 內），需 url；size 同 text。' },
            { name: 'separator.color', type: 'string', required: false, desc: 'separator：分隔線，可設 color 與 margin。' },
            { name: 'filler.flex', type: 'number', required: false, desc: 'filler：彈性空白，撐開版面用，可設 flex。' },
          ]} />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">action（動作物件）</h3>
          <Fields rows={[
            { name: 'type', type: 'string', required: true, desc: 'uri / message / postback / datetimepicker。' },
            { name: 'label', type: 'string', required: false, desc: '顯示文字（button 必填、作為按鈕字樣）。' },
            { name: 'uri', type: 'string', required: false, desc: 'type=uri：點擊開啟的網址（https / tel: / line://）。' },
            { name: 'text', type: 'string', required: false, desc: 'type=message：點擊後以使用者身分送出的文字。' },
            { name: 'data', type: 'string', required: false, desc: 'type=postback：回傳給 webhook 的資料字串。' },
          ]} />
          <p className="text-[11px] text-gray-400">完整規格可對照 LINE 官方文件
            <a href="https://developers.line.biz/en/reference/messaging-api/#flex-message" target="_blank" rel="noreferrer" className="text-blue-600 underline ml-1">Flex Message</a>；本頁下方提供可即時預覽的模擬器。</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">各對象的轉發結果 <code className="text-xs bg-gray-100 px-1 rounded">results[]</code>（回應內）</h3>
          <Fields rows={[
            { name: 'target', type: 'string', required: true, desc: '該筆發送的對象 ID（後台設定的 userId / groupId）。' },
            { name: 'ok', type: 'boolean', required: true, desc: 'true＝該對象推播成功；false＝失敗。' },
            { name: 'status', type: 'number', required: false, desc: '失敗時 LINE 回傳的 HTTP 狀態碼（例如 400／401／429）。' },
            { name: 'error', type: 'string', required: false, desc: '失敗時的錯誤訊息（LINE 回應內容或連線例外）。' },
          ]} />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">範例：純文字</h2>
        <Code>{curlText}</Code>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">範例：Flex 訊息</h2>
        <Code>{curlFlex}</Code>
      </section>

      <section className="bg-white rounded-xl border p-5 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-semibold">Flex 內容編輯器</h2>
          <p className="text-sm text-gray-500 mt-1">可視化拉版面或編輯 JSON、即時預覽、套用現成範本，並直接發送測試。已獨立成一頁，版面更寬敞。</p>
        </div>
        <Link href="/admin/line-relay/flex-editor" className="flex-none flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          <Wand2 className="w-4 h-4" /> 開啟 Flex 內容編輯
        </Link>
      </section>

      <section className="bg-white rounded-xl border p-5 space-y-3">
        <h2 className="font-semibold">回應</h2>
        <p className="text-sm text-gray-600">成功（HTTP 200）：</p>
        <Code>{`{ "ok": true, "forwarded": true, "status": "success", "success": 1, "fail": 0, "results": [ { "target": "Uxxxx", "ok": true } ] }`}</Code>
        <div className="text-sm text-gray-700 space-y-1">
          <p><b>HTTP 狀態碼</b></p>
          <ul className="list-disc pl-5 space-y-1 text-gray-600">
            <li><code className="bg-gray-100 px-1 rounded text-xs">200</code>：全部或部分對象成功（看 status：success / partial）</li>
            <li><code className="bg-gray-100 px-1 rounded text-xs">400</code>：messages 格式不符（非 1～5 則帶 type 的訊息）</li>
            <li><code className="bg-gray-100 px-1 rounded text-xs">401</code>：API Key 錯誤或缺少</li>
            <li><code className="bg-gray-100 px-1 rounded text-xs">502</code>：所有對象都推播失敗</li>
            <li><code className="bg-gray-100 px-1 rounded text-xs">503</code>：服務未啟用 / 未設定 Token / 未設定對象</li>
          </ul>
        </div>
        <p className="text-xs text-gray-400">每一次請求（含被拒絕的）都會記錄在「收發紀錄」，可核對是否成功轉發。</p>
      </section>
    </div>
  )
}

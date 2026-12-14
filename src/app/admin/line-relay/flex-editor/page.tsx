import Link from 'next/link'
import { FileText } from 'lucide-react'
import { FlexSimulator } from '../api/flex-simulator'

export default function LineRelayFlexEditorPage() {
  return (
    <div className="max-w-6xl">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">LINE Flex 內容編輯</h1>
          <p className="mt-1 text-sm text-gray-500">
            可視化拉版面或直接編輯 JSON，即時預覽後可「發送到測試對象」。上方可一鍵套用參照現有通知做好的範本。
          </p>
        </div>
        <Link href="/admin/line-relay/api" className="flex-none flex items-center gap-1.5 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50">
          <FileText className="w-4 h-4" /> API 規格說明
        </Link>
      </div>

      <div className="bg-white rounded-xl border p-5">
        <FlexSimulator />
      </div>
    </div>
  )
}

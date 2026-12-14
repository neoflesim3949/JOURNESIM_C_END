'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Package, ShoppingCart, RefreshCw, LogOut,
  Users, Wifi, UserCog, Globe, ChevronDown, Image, CreditCard, Gift, Landmark, FileText, Plane, Link2, BarChart3, Send
} from 'lucide-react'
import { useState } from 'react'

interface NavItem {
  href: string
  label: string
  icon: React.ElementType
  children?: { href: string; label: string }[]
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', label: '儀表盤', icon: LayoutDashboard },
  { href: '/admin/core-dashboard', label: '核心儀表盤', icon: RefreshCw },
  {
    href: '/admin/products', label: '商品管理', icon: Package,
    children: [
      { href: '/admin/products', label: '方案管理' },
      { href: '/admin/packages', label: '套餐管理' },
    ],
  },
  {
    href: '/admin/plans', label: '套餐列表', icon: Wifi,
    children: [
      { href: '/admin/plans/esim', label: 'eSIM 套餐' },
      { href: '/admin/plans/sim', label: 'SIM 套餐' },
      { href: '/admin/plans/acceleration', label: '加速包套餐' },
      { href: '/admin/plans/series', label: '复充商品系列' },
      { href: '/admin/plans/compare', label: '套餐比較' },
    ],
  },
  {
    href: '/admin/orders', label: '訂單管理', icon: ShoppingCart,
    children: [
      { href: '/admin/orders/list', label: '訂單列表' },
      { href: '/admin/orders/after-sales', label: '售後列表' },
    ],
  },
  {
    href: '/admin/cards', label: '卡片管理', icon: CreditCard,
    children: [
      { href: '/admin/cards', label: '卡片管理' },
      { href: '/admin/cards/orders', label: '卡片訂單' },
    ],
  },
  { 
    href: '/admin/members', label: '會員管理', icon: Users,
    children: [
      { href: '/admin/members', label: '會員名單' },
      { href: '/admin/members/points', label: '點數管理 (F Point)' },
    ]
  },
  {
    href: '/admin/marketing', label: '行銷管理', icon: Gift,
    children: [
        { href: '/admin/params/referral', label: '聯盟行銷設定' },
        { href: '/admin/marketing/tiers', label: '會員等級管理' },
    ]
  },
  {
    href: '/admin/shopee', label: '平台銷售', icon: Landmark,
    children: [
      { href: '/admin/shopee/dashboard', label: '蝦皮儀表板' },
      { href: '/admin/shopee/orders', label: '蝦皮訂單' },
      { href: '/admin/shopee/aftersales', label: '蝦皮售後' },
      { href: '/admin/shopee/mappings-v2', label: '商品對應 V2' },
      { href: '/admin/shopee/coverage', label: '跨帳號對應主檔' },
      { href: '/admin/shopee/accounts', label: '帳號管理' },
      { href: '/admin/shopee/cards-lookup', label: '卡片查詢退卡' },
      { href: '/admin/shopee/cards-acceleration', label: '卡片加購' },
    ],
  },
  {
    href: '/admin/invoices', label: '發票管理', icon: FileText,
    children: [
      { href: '/admin/invoices/issue', label: '發票開立' },
      { href: '/admin/invoices/list', label: '發票列表' },
      { href: '/admin/invoices/tracks', label: '發票字軌' },
      { href: '/admin/invoices/allowances', label: '折讓列表' },
      { href: '/admin/invoices/cancellations', label: '作廢列表' },
      { href: '/admin/invoices/voids', label: '註銷列表' },
    ],
  },
  {
    href: '/admin/travel', label: '旅行社專區', icon: Plane,
    children: [
      { href: '/admin/travel', label: '旅行社管理' },
      { href: '/travel', label: '旅行社後台（預覽）' },
    ],
  },
  {
    href: '/admin/stats', label: '統計專區', icon: BarChart3,
    children: [
      { href: '/admin/stats', label: '方案統計分析' },
      { href: '/admin/stats/detail', label: '方案統計明細列表' },
      { href: '/admin/stats/sku-list', label: '方案列表' },
      { href: '/admin/stats/sku-analysis', label: 'SKU 分析' },
      { href: '/admin/stats/order-analysis', label: '訂單統計分析' },
      { href: '/admin/stats/history-orders', label: '歷史採購訂單明細' },
      { href: '/admin/stats/history-aftersales', label: '歷史採購售後明細' },
      { href: '/admin/stats/cost-recalc', label: '成本重算（自訂分組）' },
      { href: '/admin/stats/cost-recalc-system', label: '成本重算（系統組別）' },
    ],
  },
  {
    href: '/admin/urls', label: '網址管理', icon: Link2,
    children: [
      { href: '/admin/marketing/redirects', label: '短網址管理' },
      { href: '/admin/params/rsp', label: 'RSP 管理' },
    ],
  },
  { href: '/admin/sync', label: 'BC 同步', icon: RefreshCw },
  {
    href: '/admin/line-relay', label: 'LINE 通知轉發', icon: Send,
    children: [
      { href: '/admin/line-relay/api', label: 'API 規格說明' },
      { href: '/admin/line-relay/flex-editor', label: 'Flex 內容編輯' },
      { href: '/admin/line-relay/settings', label: '參數設定' },
      { href: '/admin/line-relay/logs', label: '收發紀錄' },
    ],
  },
  {
    href: '/admin/logs', label: 'Log', icon: RefreshCw,
    children: [
      { href: '/admin/bc-logs', label: 'BC Log' },
      { href: '/admin/antom-logs', label: 'Antom Log' },
      { href: '/admin/tappay-logs', label: 'TapPay Log' },
      { href: '/admin/smse-logs', label: 'smse Log' },
    ],
  },
  {
    href: '/admin/params', label: '參數管理', icon: Globe,
    children: [
      { href: '/admin/params/settings', label: '系統設定' },
      { href: '/admin/params/bc', label: 'BC 參數設定' },
      { href: '/admin/params/ads', label: '廣告追蹤' },
      { href: '/admin/params/exchange-rate', label: '匯率管理' },
      { href: '/admin/params/countries', label: '國家 MCC 管理' },
      { href: '/admin/params/login', label: '登入管理' },
      { href: '/admin/params/articles', label: '文章管理' },
    ],
  },
  { href: '/admin/media', label: '圖片庫', icon: Image },
  { href: '/admin/accounts', label: '帳號管理', icon: UserCog },
]

export function AdminSidebar() {
  const pathname = usePathname()

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE' })
    window.location.href = '/admin-login'
  }

  return (
    <aside className="fixed inset-y-0 left-0 w-64 bg-gray-900 text-white flex flex-col overflow-y-auto">
      <div className="px-6 py-5 border-b border-gray-700">
        <h1 className="text-lg font-bold">FLESIM</h1>
        <p className="text-xs text-gray-400">後台管理</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => (
          <NavEntry key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-gray-700">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white transition-colors"
        >
          <LogOut className="w-5 h-5" />
          登出
        </button>
      </div>
    </aside>
  )
}

function NavEntry({ item, pathname }: { item: NavItem; pathname: string }) {
  const hasChildren = item.children && item.children.length > 0
  const isChildActive = hasChildren && item.children!.some((c) => pathname.startsWith(c.href))
  const isActive = pathname === item.href || (!hasChildren && pathname.startsWith(item.href) && item.href !== '/admin')
  const [open, setOpen] = useState(isChildActive)

  if (hasChildren) {
    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            isChildActive
              ? 'bg-gray-800 text-white'
              : 'text-gray-300 hover:bg-gray-800 hover:text-white'
          }`}
        >
          <div className="flex items-center gap-3">
            <item.icon className="w-5 h-5" />
            {item.label}
          </div>
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && (
          <div className="mt-1 ml-8 space-y-1">
            {item.children!.map((child) => {
              // 同組下級取「最長匹配」高亮，避免 /admin/cards 與 /admin/cards/orders 同時亮
              const best = item.children!.filter((c) => pathname.startsWith(c.href))
                .sort((a, b) => b.href.length - a.href.length)[0]
              const childActive = best?.href === child.href
              return (
                <Link
                  key={child.href}
                  href={child.href}
                  className={`block px-3 py-2 rounded-lg text-sm transition-colors ${
                    childActive
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  {child.label}
                </Link>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <Link
      href={item.href}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        isActive
          ? 'bg-blue-600 text-white'
          : 'text-gray-300 hover:bg-gray-800 hover:text-white'
      }`}
    >
      <item.icon className="w-5 h-5" />
      {item.label}
    </Link>
  )
}

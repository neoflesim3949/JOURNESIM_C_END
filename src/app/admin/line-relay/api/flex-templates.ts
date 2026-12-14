/**
 * 內建 Flex 範本——參照「另一套系統」目前的通知類型做成現成版型。
 * 每個範本回傳全新的 model（含新 id），載入後可自由修改。
 * 範本內為範例值，實際發送時由來源系統帶入對應內容。
 */

import {
  newKV, newText, newSeparator, newButton,
  KV_LABEL_COLOR, KV_VALUE_COLOR, type LineFlexModel,
} from './flex-builder-model'

function base(): Pick<LineFlexModel, 'hero' | 'kvDefaults'> {
  return { hero: { enabled: false, url: '' }, kvDefaults: { labelColor: KV_LABEL_COLOR, valueColor: KV_VALUE_COLOR } }
}

export interface FlexTemplate {
  id: string
  name: string
  build: () => LineFlexModel
}

export const TEMPLATES: FlexTemplate[] = [
  {
    id: 'topup-review',
    name: '儲值申請待稽核',
    build: () => ({
      altText: '儲值申請待稽核 — 光宜企業社 TWD 5,000',
      header: { enabled: true, text: '儲值申請待稽核', bg: '#f59e0b', color: '#ffffff' },
      body: [
        newKV('會員', '光宜企業社'),
        newKV('申請單號', 'RC261116143333AOWP'),
        newKV('金額', 'TWD 5,000.00', true),
        newKV('申請時間', '2026-11-16 14:40:44'),
        newSeparator(),
        newText('此儲值申請等待稽核，請盡速處理。'),
      ],
      footer: [newButton('檢視業務')],
      ...base(),
    }),
  },
  {
    id: 'aftersale-refund',
    name: '訂單售後待退款',
    build: () => ({
      altText: '訂單售後待退款 AF261116115335NWHT',
      header: { enabled: true, text: '訂單售後待退款', bg: '#ef4444', color: '#ffffff' },
      body: [
        newKV('申請類型', '代理'),
        newKV('售後單號', 'AF261116115335NWHT'),
        newKV('申請時間', '2026-11-19 13:25:27'),
        newSeparator(),
        newText('代理的售後申請，等待處理退款。'),
      ],
      footer: [newButton('檢視業務')],
      ...base(),
    }),
  },
  {
    id: 'aftersale-confirm-refund',
    name: '訂單售後待確認退款',
    build: () => ({
      altText: '訂單售後待確認退款 AF261027135236UZGB',
      header: { enabled: true, text: '訂單售後待確認退款', bg: '#f97316', color: '#ffffff' },
      body: [
        newKV('申請類型', '代理'),
        newKV('售後單號', 'AF261027135236UZGB'),
        newKV('申請時間', '2026-10-27 13:52:46'),
        newSeparator(),
        newText('代理的售後申請，等待確認退款處理。'),
      ],
      footer: [newButton('檢視業務')],
      ...base(),
    }),
  },
  {
    id: 'card-order-ship',
    name: '卡片訂單待發貨',
    build: () => ({
      altText: '卡片訂單待發貨 CA261116150803KTPI',
      header: { enabled: true, text: '卡片訂單待發貨', bg: '#2563eb', color: '#ffffff' },
      body: [
        newKV('客戶', '光宜企業社'),
        newKV('訂單編號', 'CA261116150803KTPI'),
        newKV('品項', '空白卡 30 張 × 30'),
        newKV('下單時間', '2026-11-16 15:08:04'),
        newSeparator(),
        newText('此卡片訂單等待發貨。'),
      ],
      footer: [newButton('檢視業務')],
      ...base(),
    }),
  },
  {
    id: 'payment-success',
    name: '訂單付款成功',
    build: () => ({
      altText: '付款成功，感謝您的訂購',
      header: { enabled: true, text: '付款成功，感謝您的訂購', bg: '#16a34a', color: '#ffffff' },
      body: [
        newKV('訂單編號', 'A241212001'),
        newKV('商品', '日本 eSIM 5GB／7 天'),
        newKV('金額', 'NT$1,280', true),
        newSeparator(),
        newText('感謝您的訂購，祝旅途順利！'),
      ],
      footer: [newButton('查看訂單')],
      ...base(),
    }),
  },
]

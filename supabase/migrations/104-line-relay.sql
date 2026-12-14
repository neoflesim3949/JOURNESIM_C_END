-- LINE 通知轉發（獨立功能，與既有 LINE 登入 / 其他模組不重疊）
-- 外部系統無法直接發 LINE 通知，改以 LINE 原生訊息格式（text / flex）POST 給本站，
-- 本站驗證 API Key 後，原樣轉發（push）給後台設定的固定收件對象。
-- 本表留底每一次「收到的資訊」與「有沒有轉發出去、對每個對象的結果」。
CREATE TABLE IF NOT EXISTS line_relay_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),  -- 收到請求的時間
  source_ip TEXT,                                  -- 來源 IP（x-forwarded-for 首段）
  user_agent TEXT,
  request_body JSONB,                              -- 收到的 LINE messages（原樣留底）
  message_count INTEGER NOT NULL DEFAULT 0,        -- 本次訊息則數
  message_preview TEXT,                            -- 文字摘要，列表快速檢視
  targets TEXT[] NOT NULL DEFAULT '{}',            -- 嘗試發送的對象（userId / groupId）
  forwarded BOOLEAN NOT NULL DEFAULT false,        -- 是否有實際轉發出去
  status TEXT NOT NULL DEFAULT 'pending',          -- success / partial / failed / rejected
  success_count INTEGER NOT NULL DEFAULT 0,
  fail_count INTEGER NOT NULL DEFAULT 0,
  results JSONB,                                   -- 每個對象的結果 [{target, ok, status, error}]
  error_message TEXT,                              -- rejected / 整體錯誤原因
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_line_relay_logs_received_at ON line_relay_logs(received_at DESC);
CREATE INDEX IF NOT EXISTS idx_line_relay_logs_status ON line_relay_logs(status);

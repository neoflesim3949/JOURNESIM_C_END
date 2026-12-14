-- LINE 通知轉發：webhook 擷取到的互動來源（加好友 / 入群 / 發訊息）
-- 管理員可從這份清單把對象「加入發送對象」，不必手動貼 Uxxx / Cxxx。
create table if not exists line_relay_sources (
  id            uuid primary key default gen_random_uuid(),
  source_type   text not null,                 -- 'user' | 'group' | 'room'
  source_id     text not null unique,          -- Uxxxx / Cxxxx / Rxxxx
  display_name  text,                          -- 使用者暱稱或群組名稱（查得到才有）
  last_event    text,                          -- follow / unfollow / join / leave / message ...
  last_seen_at  timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create index if not exists line_relay_sources_last_seen_idx on line_relay_sources (last_seen_at desc);


-- Math Quest security migration
-- Chạy trong Supabase SQL Editor bằng tài khoản postgres.
-- Sau khi chạy, thêm UUID tài khoản quản trị vào public.admin_users.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------
-- 1) AI rate limit: tối đa 20 lượt / tài khoản / 1 giờ
-- ---------------------------------------------------------
create table if not exists public.ai_rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  window_start timestamptz not null,
  request_count integer not null default 0,
  primary key (user_id, window_start)
);

alter table public.ai_rate_limits enable row level security;
revoke all on public.ai_rate_limits from anon, authenticated;
grant all on public.ai_rate_limits to service_role;

create or replace function public.consume_ai_rate_limit(
  p_user_id uuid,
  p_limit integer default 20,
  p_window_seconds integer default 3600
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_window timestamptz;
  v_count integer;
begin
  if p_user_id is null or p_limit < 1 or p_window_seconds < 1 then
    return false;
  end if;

  v_window := to_timestamp(
    floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds
  );

  insert into public.ai_rate_limits(user_id, window_start, request_count)
  values (p_user_id, v_window, 1)
  on conflict (user_id, window_start)
  do update set request_count = public.ai_rate_limits.request_count + 1
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;

revoke all on function public.consume_ai_rate_limit(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_rate_limit(uuid, integer, integer) to service_role;

-- ---------------------------------------------------------
-- 2) Mini game: mỗi tài khoản chỉ nhận 1 lần mỗi ngày.
--    Ngày được tính theo UTC của database.
-- ---------------------------------------------------------
create table if not exists public.minigame_reward_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_date date not null default (timezone('utc', now())::date),
  xp_awarded integer not null default 40,
  coins_awarded integer not null default 15,
  created_at timestamptz not null default now(),
  constraint minigame_reward_once_per_day unique (user_id, reward_date)
);

alter table public.minigame_reward_claims enable row level security;
revoke all on public.minigame_reward_claims from anon, authenticated;
grant select, insert, update, delete on public.minigame_reward_claims to service_role;

create or replace function public.claim_minigame_daily_reward()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := timezone('utc', now())::date;
  v_xp integer;
  v_coins integer;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  insert into public.minigame_reward_claims(user_id, reward_date)
  values (v_user_id, v_today)
  on conflict (user_id, reward_date) do nothing;

  if not found then
    return jsonb_build_object('claimed', false);
  end if;

  update public.profiles
  set xp = coalesce(xp, 0) + 40,
      coins = coalesce(coins, 0) + 15
  where id = v_user_id
  returning xp, coins into v_xp, v_coins;

  if not found then
    raise exception 'Profile not found';
  end if;

  return jsonb_build_object(
    'claimed', true,
    'xp', v_xp,
    'coins', v_coins
  );
end;
$$;

revoke all on function public.claim_minigame_daily_reward() from public, anon;
grant execute on function public.claim_minigame_daily_reward() to authenticated;

-- ---------------------------------------------------------
-- 3) Admin: quyền quản trị nằm trong database, không ở email
--    hard-code trong giao diện.
-- ---------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant all on public.admin_users to service_role;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.player_events enable row level security;

-- Người chơi chỉ đọc/thêm/sửa hồ sơ của chính mình.
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
on public.profiles for select to authenticated
using (id = auth.uid());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
on public.profiles for insert to authenticated
with check (id = auth.uid());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "Admins can read all profiles" on public.profiles;
create policy "Admins can read all profiles"
on public.profiles for select to authenticated
using (public.is_admin());

-- Người chơi chỉ xem/tạo event gắn với chính user_id của mình.
drop policy if exists "Users can read own player events" on public.player_events;
create policy "Users can read own player events"
on public.player_events for select to authenticated
using (user_id = auth.uid());

drop policy if exists "Users can insert own player events" on public.player_events;
create policy "Users can insert own player events"
on public.player_events for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "Admins can read player events" on public.player_events;
create policy "Admins can read player events"
on public.player_events for select to authenticated
using (public.is_admin());

-- LƯU Ý QUAN TRỌNG:
-- RLS policies dạng permissive được kết hợp bằng OR. Nếu trước đây đã có
-- policy cho phép anon/authenticated đọc toàn bộ profiles hoặc player_events,
-- hãy xóa/sửa policy cũ đó trong Supabase > Database > Policies.
-- Không tạo policy "USING (true)" cho các bảng chứa dữ liệu người chơi.

-- ---------------------------------------------------------
-- 4) Dọn các bucket rate limit cũ (có thể chạy định kỳ)
-- ---------------------------------------------------------
-- delete from public.ai_rate_limits
-- where window_start < now() - interval '2 days';


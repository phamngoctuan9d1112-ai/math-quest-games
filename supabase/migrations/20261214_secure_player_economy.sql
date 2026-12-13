-- Math Quest: authoritative XP/Coin protection.
-- Run AFTER 20261212_security_hardening.sql and 20261213_admin_economy.sql.

create table if not exists public.game_answer_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  world_id integer not null check (world_id between 1 and 79),
  stage integer not null check (stage between 1 and 3),
  question_id text not null,
  xp_awarded integer not null default 0,
  coins_awarded integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, world_id, stage, question_id)
);
alter table public.game_answer_claims enable row level security;
revoke all on public.game_answer_claims from anon, authenticated;
grant all on public.game_answer_claims to service_role;

create table if not exists public.game_question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  world_id integer not null check (world_id between 1 and 79),
  stage integer not null check (stage between 1 and 3),
  question_id text not null,
  first_attempt_at timestamptz not null default now(),
  last_attempt_at timestamptz not null default now(),
  unique(user_id, world_id, stage, question_id)
);
alter table public.game_question_attempts enable row level security;
revoke all on public.game_question_attempts from anon, authenticated;
grant all on public.game_question_attempts to service_role;

create table if not exists public.game_daily_answer_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  claim_date date not null default (timezone('utc', now())::date),
  world_id integer not null,
  stage integer not null,
  question_id text not null,
  created_at timestamptz not null default now(),
  unique(user_id, claim_date, world_id, stage, question_id)
);
alter table public.game_daily_answer_claims enable row level security;
revoke all on public.game_daily_answer_claims from anon, authenticated;
grant all on public.game_daily_answer_claims to service_role;

create table if not exists public.economy_daily_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  claim_type text not null check (claim_type in ('daily_login','daily_quest')),
  claim_date date not null default (timezone('utc', now())::date),
  created_at timestamptz not null default now(),
  unique(user_id, claim_type, claim_date)
);
alter table public.economy_daily_claims enable row level security;
revoke all on public.economy_daily_claims from anon, authenticated;
grant all on public.economy_daily_claims to service_role;

-- Client-side direct balance writes are blocked even if an old broad RLS policy remains.
create or replace function public.guard_player_economy_columns()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      if coalesce(new.xp, 0) <> 0 or coalesce(new.coins, 0) <> 0 then
        raise exception 'XP/Coin must be initialized by the server' using errcode = '42501';
      end if;
      if coalesce(new.unlocked_worlds, array[1,27,62]::integer[]) <> array[1,27,62]::integer[] then
        raise exception 'Initial unlocked worlds must use the default progression' using errcode = '42501';
      end if;
      if coalesce(new.sub_node_progress::jsonb, '{}'::jsonb) <> '{"1":1,"27":1,"62":1}'::jsonb then
        raise exception 'Initial stage progress must use the default progression' using errcode = '42501';
      end if;
    else
      if new.xp is distinct from old.xp or new.coins is distinct from old.coins then
        raise exception 'Direct XP/Coin updates are forbidden' using errcode = '42501';
      end if;
      if new.unlocked_worlds is distinct from old.unlocked_worlds
         or new.sub_node_progress::jsonb is distinct from old.sub_node_progress::jsonb then
        raise exception 'World progression can only be changed by the server' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_player_economy_columns on public.profiles;
create trigger guard_player_economy_columns
before insert or update on public.profiles
for each row execute function public.guard_player_economy_columns();

-- Only the trusted Next.js server (service_role) may call this function.
create or replace function public.award_game_answer(
  p_user_id uuid,
  p_world_id integer,
  p_stage integer,
  p_question_id text,
  p_xp integer,
  p_coins integer
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_xp integer;
  v_coins integer;
begin
  if p_user_id is null or p_world_id not between 1 and 79 or p_stage not between 1 and 3
     or p_question_id is null or length(p_question_id) > 100
     or p_xp not between 0 and 100 or p_coins not between 0 and 100 then
    raise exception 'Invalid reward request' using errcode = '22023';
  end if;

  insert into public.game_daily_answer_claims(user_id, claim_date, world_id, stage, question_id)
  values (p_user_id, timezone('utc', now())::date, p_world_id, p_stage, p_question_id)
  on conflict do nothing;

  insert into public.game_answer_claims(user_id, world_id, stage, question_id, xp_awarded, coins_awarded)
  values (p_user_id, p_world_id, p_stage, p_question_id, p_xp, p_coins)
  on conflict (user_id, world_id, stage, question_id) do nothing;
  if not found then
    select xp, coins into v_xp, v_coins from public.profiles where id = p_user_id;
    return jsonb_build_object('awarded', false, 'xp', v_xp, 'coins', v_coins, 'reason', 'already_claimed');
  end if;

  update public.profiles
  set xp = coalesce(xp, 0) + p_xp,
      coins = coalesce(coins, 0) + p_coins
  where id = p_user_id
  returning xp, coins into v_xp, v_coins;
  if not found then raise exception 'Profile not found' using errcode = 'P0002'; end if;

  if p_xp > 0 then
    insert into public.economy_ledger(user_id, actor_user_id, currency, delta, balance_after, source, reason, idempotency_key)
    values (p_user_id, p_user_id, 'xp', p_xp, v_xp, 'correct_answer', 'Verified correct answer',
      'answer:' || p_world_id || ':' || p_stage || ':' || p_question_id || ':xp');
  end if;
  if p_coins > 0 then
    insert into public.economy_ledger(user_id, actor_user_id, currency, delta, balance_after, source, reason, idempotency_key)
    values (p_user_id, p_user_id, 'coins', p_coins, v_coins, 'correct_answer', 'Verified correct answer',
      'answer:' || p_world_id || ':' || p_stage || ':' || p_question_id || ':coins');
  end if;
  return jsonb_build_object('awarded', true, 'xp', v_xp, 'coins', v_coins);
end;
$$;
revoke all on function public.award_game_answer(uuid, integer, integer, text, integer, integer) from public, anon, authenticated;
grant execute on function public.award_game_answer(uuid, integer, integer, text, integer, integer) to service_role;

create or replace function public.award_world_completion(
  p_user_id uuid,
  p_world_id integer,
  p_required_question_ids text[]
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
  v_xp integer;
  v_coins integer;
  v_next_world integer;
begin
  if p_user_id is null or p_world_id not between 1 and 79 or coalesce(array_length(p_required_question_ids, 1),0) = 0 then
    raise exception 'Invalid completion request' using errcode = '22023';
  end if;
  select count(distinct question_id) into v_count
  from public.game_question_attempts
  where user_id = p_user_id and world_id = p_world_id
    and stage = 3 and question_id = any(p_required_question_ids);
  if v_count <> array_length(p_required_question_ids, 1) then
    raise exception 'World stage has not been completed' using errcode = '42501';
  end if;

  insert into public.economy_daily_claims(user_id, claim_type, claim_date)
  values (p_user_id, 'daily_quest', (date '2000-01-01' + p_world_id))
  on conflict do nothing;
  if not found then
    select xp, coins into v_xp, v_coins from public.profiles where id = p_user_id;
    return jsonb_build_object('awarded', false, 'xp', v_xp, 'coins', v_coins);
  end if;

  v_next_world := case
    when p_world_id between 1 and 25 then p_world_id + 1
    when p_world_id between 27 and 60 then p_world_id + 1
    when p_world_id between 62 and 78 then p_world_id + 1
    else null end;
  update public.profiles
  set xp = coalesce(xp,0) + 50,
      coins = coalesce(coins,0) + 20,
      unlocked_worlds = case when v_next_world is null then unlocked_worlds
        else array(select distinct u.world_id from unnest(coalesce(unlocked_worlds, array[]::integer[]) || array[v_next_world]) as u(world_id) order by u.world_id) end
  where id = p_user_id returning xp, coins into v_xp, v_coins;
  if not found then raise exception 'Profile not found' using errcode = 'P0002'; end if;
  insert into public.economy_ledger(user_id, actor_user_id, currency, delta, balance_after, source, reason, idempotency_key)
  values (p_user_id,p_user_id,'xp',50,v_xp,'world_completion','First verified completion','world:'||p_world_id||':xp'),
         (p_user_id,p_user_id,'coins',20,v_coins,'world_completion','First verified completion','world:'||p_world_id||':coins');
  return jsonb_build_object('awarded', true, 'xp', v_xp, 'coins', v_coins);
end;
$$;
revoke all on function public.award_world_completion(uuid, integer, text[]) from public, anon, authenticated;
grant execute on function public.award_world_completion(uuid, integer, text[]) to service_role;

create or replace function public.claim_daily_economy(p_user_id uuid, p_claim_type text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_coins integer;
begin
  if p_claim_type not in ('daily_login','daily_quest') then raise exception 'Invalid claim type'; end if;
  if p_claim_type = 'daily_quest' and (
    select count(*) from public.game_daily_answer_claims
    where user_id = p_user_id and claim_date = timezone('utc', now())::date
  ) < 5 then
    raise exception 'Cần trả lời đúng ít nhất 5 câu hôm nay.' using errcode = '42501';
  end if;
  insert into public.economy_daily_claims(user_id, claim_type, claim_date)
  values (p_user_id, p_claim_type, timezone('utc', now())::date)
  on conflict do nothing;
  if not found then
    select coins into v_coins from public.profiles where id = p_user_id;
    return jsonb_build_object('awarded', false, 'coins', v_coins);
  end if;
  update public.profiles set coins = coalesce(coins,0) + 50 where id = p_user_id returning coins into v_coins;
  insert into public.economy_ledger(user_id, actor_user_id, currency, delta, balance_after, source, reason, idempotency_key)
  values (p_user_id,p_user_id,'coins',50,v_coins,p_claim_type,'Daily reward',p_claim_type||':'||timezone('utc',now())::date::text);
  return jsonb_build_object('awarded', true, 'coins', v_coins);
end;
$$;
revoke all on function public.claim_daily_economy(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_daily_economy(uuid, text) to service_role;

-- Mini-game daily reward is now callable only from the trusted server and records both ledger entries.
create or replace function public.claim_minigame_daily_reward(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_today date := timezone('utc', now())::date;
  v_xp integer;
  v_coins integer;
begin
  if p_user_id is null then raise exception 'User is required' using errcode = '22023'; end if;
  insert into public.minigame_reward_claims(user_id, reward_date) values (p_user_id, v_today)
  on conflict (user_id, reward_date) do nothing;
  if not found then
    select xp, coins into v_xp, v_coins from public.profiles where id = p_user_id;
    return jsonb_build_object('claimed', false, 'xp', v_xp, 'coins', v_coins);
  end if;
  update public.profiles set xp = coalesce(xp,0)+40, coins = coalesce(coins,0)+15
  where id = p_user_id returning xp, coins into v_xp, v_coins;
  if not found then raise exception 'Profile not found' using errcode = 'P0002'; end if;
  insert into public.economy_ledger(user_id, actor_user_id, currency, delta, balance_after, source, reason, idempotency_key)
  values (p_user_id,p_user_id,'xp',40,v_xp,'minigame_daily','Daily mini-game reward','minigame:'||v_today::text||':xp'),
         (p_user_id,p_user_id,'coins',15,v_coins,'minigame_daily','Daily mini-game reward','minigame:'||v_today::text||':coins');
  return jsonb_build_object('claimed', true, 'xp', v_xp, 'coins', v_coins);
end;
$$;
revoke all on function public.claim_minigame_daily_reward() from public, anon, authenticated;
revoke all on function public.claim_minigame_daily_reward(uuid) from public, anon, authenticated;
grant execute on function public.claim_minigame_daily_reward(uuid) to service_role;

-- Existing admin_adjust_balance() is SECURITY DEFINER and therefore remains authorized.

create table if not exists public.economy_owned_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  purchased_at timestamptz not null default now(),
  primary key(user_id, item_id)
);
alter table public.economy_owned_items enable row level security;
revoke all on public.economy_owned_items from anon, authenticated;
grant all on public.economy_owned_items to service_role;

create or replace function public.purchase_game_item(p_user_id uuid, p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_price integer;
  v_coins integer;
  v_after_debit integer;
begin
  v_price := case p_item_id
    when 'heart' then 20 when 'shield' then 300 when 'book' then 250
    when 'scroll' then 150 when 'magic' then 180 when 'potion' then 350
    when 'dog' then 100 when 'cat' then 200 when 'dragonPet' then 500
    when 'phoenix' then 1200 when 'robot' then 900
    when 'wizard' then 50 when 'hero' then 100 when 'dragon' then 200 when 'king' then 500
    when 'sword' then 400 when 'axe' then 700 when 'staff' then 950 when 'vip' then 2000
    else null end;
  if v_price is null then raise exception 'Item không hợp lệ hoặc chưa hỗ trợ mua bằng Coin.' using errcode = '22023'; end if;

  select coins into v_coins from public.profiles where id = p_user_id for update;
  if not found then raise exception 'Profile not found' using errcode = 'P0002'; end if;
  if coalesce(v_coins,0) < v_price then raise exception 'Không đủ Coin' using errcode = '22023'; end if;
  if p_item_id in ('dog','cat','dragonPet','phoenix','robot','wizard','hero','dragon','king','sword','axe','staff','vip') then
    insert into public.economy_owned_items(user_id,item_id) values(p_user_id,p_item_id) on conflict do nothing;
    if not found then raise exception 'Bạn đã sở hữu vật phẩm này.' using errcode = '22023'; end if;
  end if;

  update public.profiles set coins = coalesce(coins,0) - v_price where id = p_user_id returning coins into v_coins;
  v_after_debit := v_coins;
  if p_item_id = 'heart' then update public.profiles set hearts = coalesce(hearts,0)+1 where id=p_user_id;
  elsif p_item_id = 'shield' then update public.profiles set shield = coalesce(shield,0)+1 where id=p_user_id;
  elsif p_item_id = 'book' then update public.profiles set book = coalesce(book,0)+1 where id=p_user_id;
  elsif p_item_id = 'scroll' then update public.profiles set scroll = coalesce(scroll,0)+1 where id=p_user_id;
  elsif p_item_id = 'magic' then update public.profiles set magic_stone = coalesce(magic_stone,0)+1 where id=p_user_id;
  elsif p_item_id = 'potion' then update public.profiles set potion = coalesce(potion,0)+1 where id=p_user_id;
  elsif p_item_id in ('dog','cat','dragonPet','phoenix','robot') then
    update public.profiles set pet = case p_item_id when 'dog' then '🐶' when 'cat' then '🐱' when 'dragonPet' then '🐉' when 'phoenix' then '🦅' else '🤖' end where id=p_user_id;
  elsif p_item_id in ('wizard','hero','dragon','king') then
    update public.profiles set avatar = p_item_id where id=p_user_id;
  elsif p_item_id = 'vip' then
    update public.profiles set avatar = 'king', coins = coalesce(coins,0) + 1000 where id=p_user_id returning coins into v_coins;
  elsif p_item_id in ('sword','axe','staff') then
    update public.profiles set weapon = case p_item_id when 'sword' then '⚔️' when 'axe' then '🪓' else '🪄' end where id=p_user_id;
  end if;

  insert into public.economy_ledger(user_id,actor_user_id,currency,delta,balance_after,source,reason,idempotency_key)
  values(p_user_id,p_user_id,'coins',-v_price,v_after_debit,'shop_purchase','Purchase: '||p_item_id,
    'purchase:'||p_item_id||':'||gen_random_uuid()::text);
  if p_item_id = 'vip' then
    insert into public.economy_ledger(user_id,actor_user_id,currency,delta,balance_after,source,reason,idempotency_key)
    values(p_user_id,p_user_id,'coins',1000,v_coins,'shop_purchase','VIP Pack coin bonus','purchase:vip:bonus:'||gen_random_uuid()::text);
  end if;
  return jsonb_build_object('success',true,'coins',v_coins,'price',v_price);
end;
$$;
revoke all on function public.purchase_game_item(uuid,text) from public, anon, authenticated;
grant execute on function public.purchase_game_item(uuid,text) to service_role;

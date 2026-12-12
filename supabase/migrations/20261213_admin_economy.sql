-- Math Quest: admin economy ledger + audited balance adjustments
-- Run after 20261212_security_hardening.sql in Supabase SQL Editor.

create table if not exists public.economy_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  currency text not null check (currency in ('xp', 'coins')),
  delta integer not null check (delta <> 0),
  balance_after integer not null check (balance_after >= 0),
  source text not null,
  reason text,
  idempotency_key text,
  created_at timestamptz not null default now()
);

create unique index if not exists economy_ledger_idempotency_unique
  on public.economy_ledger(user_id, source, idempotency_key)
  where idempotency_key is not null;
create index if not exists economy_ledger_user_created_idx
  on public.economy_ledger(user_id, created_at desc);
create index if not exists economy_ledger_created_idx
  on public.economy_ledger(created_at desc);

alter table public.economy_ledger enable row level security;
revoke all on public.economy_ledger from anon, authenticated;
grant select on public.economy_ledger to authenticated;

drop policy if exists "Admins can read economy ledger" on public.economy_ledger;
create policy "Admins can read economy ledger"
  on public.economy_ledger for select to authenticated
  using (public.is_admin());

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_user_id uuid references auth.users(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_created_idx
  on public.admin_audit_log(created_at desc);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;
drop policy if exists "Admins can read admin audit log" on public.admin_audit_log;
create policy "Admins can read admin audit log"
  on public.admin_audit_log for select to authenticated
  using (public.is_admin());

create or replace function public.admin_adjust_balance(
  p_user_id uuid,
  p_currency text,
  p_delta integer,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin uuid := auth.uid();
  v_balance integer;
  v_old integer;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if v_admin is null or not public.is_admin() then
    raise exception 'Admin permission required' using errcode = '42501';
  end if;
  if p_user_id is null then
    raise exception 'Target user is required' using errcode = '22023';
  end if;
  if p_currency is null or p_currency not in ('xp', 'coins') then
    raise exception 'Currency must be xp or coins' using errcode = '22023';
  end if;
  if p_delta is null or p_delta = 0 or p_delta > 100000 or p_delta < -100000 then
    raise exception 'Adjustment must be between -100000 and 100000 and non-zero' using errcode = '22023';
  end if;
  if v_reason is null or length(v_reason) < 5 or length(v_reason) > 300 then
    raise exception 'A reason of 5 to 300 characters is required' using errcode = '22023';
  end if;

  if p_currency = 'xp' then
    select coalesce(xp, 0) into v_old from public.profiles where id = p_user_id for update;
    if not found then raise exception 'Profile not found' using errcode = 'P0002'; end if;
    v_balance := v_old + p_delta;
    if v_balance < 0 then raise exception 'XP balance cannot be negative' using errcode = '22023'; end if;
    update public.profiles set xp = v_balance where id = p_user_id;
  else
    select coalesce(coins, 0) into v_old from public.profiles where id = p_user_id for update;
    if not found then raise exception 'Profile not found' using errcode = 'P0002'; end if;
    v_balance := v_old + p_delta;
    if v_balance < 0 then raise exception 'Coin balance cannot be negative' using errcode = '22023'; end if;
    update public.profiles set coins = v_balance where id = p_user_id;
  end if;

  insert into public.economy_ledger(user_id, actor_user_id, currency, delta, balance_after, source, reason)
  values (p_user_id, v_admin, p_currency, p_delta, v_balance, 'admin_adjustment', v_reason);

  insert into public.admin_audit_log(admin_user_id, action, target_user_id, details)
  values (v_admin, 'balance_adjustment', p_user_id,
    jsonb_build_object('currency', p_currency, 'delta', p_delta, 'balance_after', v_balance, 'reason', v_reason));

  return jsonb_build_object('success', true, 'currency', p_currency, 'balance', v_balance, 'delta', p_delta);
end;
$$;

revoke all on function public.admin_adjust_balance(uuid, text, integer, text) from public, anon;
grant execute on function public.admin_adjust_balance(uuid, text, integer, text) to authenticated;

-- Intentionally does not revoke client profile XP/Coin updates yet.
-- Existing gameplay still writes balances from multiple client-side reward paths.
-- Revoke those column privileges only after every reward path is migrated to
-- server-validated RPCs, otherwise legitimate gameplay rewards will stop working.

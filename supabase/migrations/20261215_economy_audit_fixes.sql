-- =====================================================================
-- Math Quest: bản vá bảo mật kinh tế (CHẠY FILE NÀY NGAY, kể cả khi đã chạy 20261214)
--
-- Gồm 2 sửa:
--   1. [LỖI NẶNG] Cột profiles.unlocked_worlds của bạn là JSONB, nhưng migration 20261214 viết
--      cho mảng số nguyên. Hậu quả khi đã chạy 20261214:
--        - Tạo hồ sơ cho tài khoản MỚI báo lỗi (trigger so sánh jsonb với integer[]).
--        - Nhận thưởng hoàn thành World báo lỗi (gán integer[] vào cột jsonb).
--      File này thay hai hàm đó bằng bản đúng kiểu jsonb.
--   2. Không cho trình duyệt tự đặt thú cưng (pet) để lấy thêm Coin.
--
-- Cách chạy: Supabase -> SQL Editor -> New query -> dán TOÀN BỘ file -> Run.
-- Chạy lại nhiều lần vẫn an toàn (create or replace).
-- =====================================================================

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
      if coalesce(new.unlocked_worlds::jsonb, '[1,27,62]'::jsonb) <> '[1,27,62]'::jsonb then
        raise exception 'Initial unlocked worlds must use the default progression' using errcode = '42501';
      end if;
      if coalesce(new.sub_node_progress::jsonb, '{}'::jsonb) <> '{"1":1,"27":1,"62":1}'::jsonb then
        raise exception 'Initial stage progress must use the default progression' using errcode = '42501';
      end if;
      if new.pet in ('🐶', '🐱', '🐉', '🦅', '🤖') then
        raise exception 'Pets can only be obtained from the shop' using errcode = '42501';
      end if;
    else
      if new.xp is distinct from old.xp or new.coins is distinct from old.coins then
        raise exception 'Direct XP/Coin updates are forbidden' using errcode = '42501';
      end if;
      if new.unlocked_worlds is distinct from old.unlocked_worlds
         or new.sub_node_progress::jsonb is distinct from old.sub_node_progress::jsonb then
        raise exception 'World progression can only be changed by the server' using errcode = '42501';
      end if;
      -- pet chỉ đổi được qua cửa hàng (hàm mua hàng chạy bằng quyền máy chủ)
      new.pet := old.pet;
    end if;
  end if;
  return new;
end;
$$;

-- (Trigger đã có từ migration 20261214; thay thân hàm là đủ. Tạo lại cho chắc chắn.)
drop trigger if exists guard_player_economy_columns on public.profiles;
create trigger guard_player_economy_columns
before insert or update on public.profiles
for each row execute function public.guard_player_economy_columns();


-- =====================================================================
-- Hàm hoàn thành World: bản đúng kiểu jsonb cho unlocked_worlds
-- =====================================================================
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
      unlocked_worlds = case
        when v_next_world is null then unlocked_worlds
        when exists (select 1 from jsonb_array_elements_text(coalesce(unlocked_worlds, '[]'::jsonb)) as e(v) where e.v::integer = v_next_world)
          then unlocked_worlds
        else coalesce(unlocked_worlds, '[]'::jsonb) || to_jsonb(v_next_world)
      end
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


-- =====================================================================
-- KIỂM TRA SAU KHI CHẠY (chỉ đọc, không đổi dữ liệu)
-- Mỗi câu là một query riêng.
-- =====================================================================
--
-- (A) Hai hàm đã hết dấu vết "mảng số nguyên"? Cả hai cột phải là false:
--   select proname, (prosrc like '%array[1,27,62]%' or prosrc like '%array[]::integer[]%') as con_loi_kieu_mang
--   from pg_proc where proname in ('guard_player_economy_columns', 'award_world_completion');
--
-- (B) Bản vá pet đã có? Phải là true:
--   select prosrc like '%new.pet := old.pet%' as da_co_ban_va_pet
--   from pg_proc where proname = 'guard_player_economy_columns';
--
-- (C) Thử cách mở khóa World bằng jsonb. Phải ra [1, 27, 62, 2]:
--   select case
--     when exists (select 1 from jsonb_array_elements_text('[1,27,62]'::jsonb) as e(v) where e.v::integer = 2)
--       then '[1,27,62]'::jsonb
--     else '[1,27,62]'::jsonb || to_jsonb(2) end as ket_qua;

-- 005_lock_triggers.sql — 시작 뒤 잠금 안전망 (DESIGN v0.8 3.5절, 3.5.1절, PLAN S4)
-- 함수 검사에 더해, 대회의 starts_at ≤ now()이면 문항·자료의 INSERT/UPDATE/DELETE와 대회 UPDATE를 막는다.
-- 함수 실수나 관리자(postgres)의 실수까지 막는다(TEST-PLAN T-LOCK-3).
-- 대회 행이 이미 지워져 찾을 수 없으면(대회 삭제에 따른 CASCADE) 막지 않는다. 대회 삭제 경로는 앱에 없다.

create function public.qz_lock_after_start()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_ids    uuid[];
  v_starts timestamptz;
  v_cid    uuid;
begin
  if tg_table_name = 'qz_contests' then
    if now() >= old.starts_at then
      raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    v_ids := array[new.contest_id];
  elsif tg_op = 'DELETE' then
    v_ids := array[old.contest_id];
  else
    v_ids := array[old.contest_id, new.contest_id];
  end if;

  foreach v_cid in array v_ids loop
    select c.starts_at into v_starts from public.qz_contests c where c.id = v_cid;
    if found and now() >= v_starts then
      raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
    end if;
  end loop;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.qz_lock_after_start() from public, anon, authenticated;

create trigger qz_contests_lock_after_start
  before update on public.qz_contests
  for each row execute function public.qz_lock_after_start();

create trigger qz_questions_lock_after_start
  before insert or update or delete on public.qz_questions
  for each row execute function public.qz_lock_after_start();

create trigger qz_contest_sources_lock_after_start
  before insert or update or delete on public.qz_contest_sources
  for each row execute function public.qz_lock_after_start();

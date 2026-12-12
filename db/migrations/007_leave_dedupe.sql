-- 007: 화면 이탈 중복 집계 방어(DESIGN v0.14 3장·4.4절, report/cases.md 사례 7)
-- Edge에서 탭 전환 1번이 여러 번으로 세어졌다. 브라우저 쪽 원인이 무엇이든, 직전에 센 때부터 2초 안의 호출은 늘리지 않는다.

alter table public.qz_attempts add column last_leave_at timestamptz;

create or replace function public.qz_record_leave(p_attempt_id uuid)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_a     public.qz_attempts%rowtype;
  v_now   timestamptz;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select a.* into v_a from public.qz_attempts a where a.id = p_attempt_id for update;
  if not found or v_a.player_id <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 응시가 아닙니다';
  end if;
  if v_a.submitted_at is not null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:이미 냈음';
  end if;
  v_now := clock_timestamp();
  -- 2초 안의 중복 호출: 늘리지 않고 지금 값을 돌려준다
  if v_a.last_leave_at is not null and v_now - v_a.last_leave_at < interval '2 seconds' then
    return v_a.leave_count;
  end if;
  update public.qz_attempts a
     set leave_count = a.leave_count + 1, last_leave_at = v_now
   where a.id = p_attempt_id
  returning a.leave_count into v_a.leave_count;
  return v_a.leave_count;
end;
$$;

-- create or replace는 권한을 유지하지만, 004의 원칙대로 다시 적어 둔다
revoke all on function public.qz_record_leave(uuid) from public, anon;
grant execute on function public.qz_record_leave(uuid) to authenticated;

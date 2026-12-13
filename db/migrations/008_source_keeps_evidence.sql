-- 008: 승인 뒤 자료 변경으로 근거 문장이 자료에서 사라지는 것을 막는다(DESIGN v0.17 3.6절 6번, 사례 9).
-- qz_save_source는 대회 행을 잠근 뒤, 그 대회의 승인된 문항마다 근거 문장(앞뒤 공백 뺀 값)이
-- 새 자료에 그대로 들어 있는지 검사한다. 하나라도 없으면 저장하지 않는다. 같은 자료의 재저장은 통과한다.
create or replace function public.qz_save_source(p_contest_id uuid, p_text text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_setter uuid;
  v_starts timestamptz;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select c.setter_id, c.starts_at into v_setter, v_starts
    from public.qz_contests c where c.id = p_contest_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 없습니다';
  end if;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  if clock_timestamp() >= v_starts then
    raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
  end if;
  if p_text is null or char_length(p_text) not between 1 and 20000 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:자료는 1~20,000자여야 합니다';
  end if;
  if exists (select 1 from public.qz_questions q
              where q.contest_id = p_contest_id and q.approved
                and strpos(p_text, btrim(coalesce(q.evidence, ''))) = 0) then
    raise exception using errcode = 'P0001',
      message = 'BLOCKED:승인된 문항의 근거 문장이 새 자료에 없습니다(승인 취소 후 바꾸세요)';
  end if;
  insert into public.qz_contest_sources (contest_id, source_text, updated_at)
    values (p_contest_id, p_text, now())
  on conflict (contest_id) do update
    set source_text = excluded.source_text, updated_at = excluded.updated_at;
end;
$$;

-- create or replace는 권한을 유지하지만, 004의 원칙대로 다시 적어 둔다
revoke all on function public.qz_save_source(uuid, text) from public, anon;
grant execute on function public.qz_save_source(uuid, text) to authenticated;

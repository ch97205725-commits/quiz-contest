-- 006_review_hardening.sql — S4 리뷰 반영 (DESIGN v0.9 3.5.1절, report/cases.md 사례 5)
-- 1) 시작 시각 판정: now()는 트랜잭션 시작 시각이라, 시작 직전에 열린 트랜잭션이 시작 뒤에 문항을 넣을 수 있었다.
--    출제자 함수·qz_ai_begin·잠금 트리거·응시 시작·제출의 시각 판정을 대상 행을 잠근 뒤 clock_timestamp()로 한다.
--    qz_start_attempt는 대회 행을 for share로 읽어 같은 대회의 승인·수정이 끝나기를 기다린다.
-- 2) 선택지 검사: 빈 배열이면 array_ndims가 NULL이라 검사를 건너뛰고 CHECK 오류 원문이 나갔다 → 길이를 먼저 본다.
-- 함수 본문은 004·005의 정의에서 위 부분만 바꾼 것이다. create or replace는 기존 EXECUTE 권한을 그대로 둔다.

create or replace function public.qz_update_contest(p_id uuid, p_title text, p_starts_at timestamptz, p_ends_at timestamptz)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_setter uuid;
  v_starts timestamptz;
  v_title  text := btrim(coalesce(p_title, ''));
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select c.setter_id, c.starts_at into v_setter, v_starts
    from public.qz_contests c where c.id = p_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 없습니다';
  end if;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  if clock_timestamp() >= v_starts then
    raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
  end if;
  if char_length(v_title) not between 1 and 100 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:제목은 1~100자여야 합니다';
  end if;
  if p_starts_at is null or p_ends_at is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:시작 시각과 종료 시각을 넣으세요';
  end if;
  if p_starts_at <= now() then
    raise exception using errcode = 'P0001', message = 'BLOCKED:시작 시각은 지금 이후여야 합니다';
  end if;
  if p_ends_at - p_starts_at < interval '6 minutes' or p_ends_at - p_starts_at > interval '24 hours' then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회 길이는 6분 이상 24시간 이하여야 합니다';
  end if;
  update public.qz_contests c
     set title = v_title, starts_at = p_starts_at, ends_at = p_ends_at
   where c.id = p_id;
end;
$$;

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
  insert into public.qz_contest_sources (contest_id, source_text, updated_at)
    values (p_contest_id, p_text, now())
  on conflict (contest_id) do update
    set source_text = excluded.source_text, updated_at = excluded.updated_at;
end;
$$;

create or replace function public.qz_delete_question(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_cid    uuid;
  v_setter uuid;
  v_starts timestamptz;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select q.contest_id into v_cid from public.qz_questions q where q.id = p_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:문항이 없습니다';
  end if;
  select c.setter_id, c.starts_at into v_setter, v_starts
    from public.qz_contests c where c.id = v_cid for update;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  if clock_timestamp() >= v_starts then
    raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
  end if;
  delete from public.qz_questions q where q.id = p_id;
end;
$$;

create or replace function public.qz_approve_question(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_q      public.qz_questions%rowtype;
  v_setter uuid;
  v_starts timestamptz;
  v_source text;
  v_ev     text;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select q.contest_id into v_q.contest_id from public.qz_questions q where q.id = p_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:문항이 없습니다';
  end if;
  select c.setter_id, c.starts_at into v_setter, v_starts
    from public.qz_contests c where c.id = v_q.contest_id for update;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  if clock_timestamp() >= v_starts then
    raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
  end if;
  select q.* into v_q from public.qz_questions q where q.id = p_id for update;
  if v_q.approved then
    raise exception using errcode = 'P0001', message = 'BLOCKED:이미 승인된 문항입니다';
  end if;

  -- 1. 최상급 표현이 있으면 판단 기준이 필요하다(R-APV-1)
  if (v_q.body || ' ' || array_to_string(v_q.choices, ' ')) ~ '(가장|최초|최고|제일|최대|최소)'
     and coalesce(btrim(v_q.criterion), '') = '' then
    raise exception using errcode = 'P0001',
      message = 'BLOCKED:최상급 표현(가장·최초·최고·제일·최대·최소)이 있어 판단 기준을 적어야 합니다';
  end if;

  -- 2. 근거 문장: 앞뒤 공백을 뺀 값이 비어 있지 않고, 저장된 자료에 그대로 들어 있어야 한다(R-APV-2)
  v_ev := btrim(coalesce(v_q.evidence, ''));
  if v_ev = '' then
    raise exception using errcode = 'P0001', message = 'BLOCKED:근거 문장이 비어 있습니다';
  end if;
  select s.source_text into v_source from public.qz_contest_sources s where s.contest_id = v_q.contest_id;
  if v_source is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:자료가 저장되어 있지 않습니다';
  end if;
  if strpos(v_source, v_ev) = 0 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:근거 문장이 자료에 그대로 들어 있지 않습니다';
  end if;

  -- 3. 근거의 출처(R-APV-3)
  if coalesce(btrim(v_q.evidence_source), '') = '' then
    raise exception using errcode = 'P0001', message = 'BLOCKED:근거의 출처가 비어 있습니다';
  end if;

  -- 4. 선택지 4개가 서로 다르고 빈 것이 없어야 한다: 앞뒤 공백 제거, 연속 공백 1개, 소문자(R-APV-4)
  if (select count(distinct n) filter (where n <> '')
        from (select lower(regexp_replace(btrim(x), '\s+', ' ', 'g')) as n from unnest(v_q.choices) x) t) <> 4 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:선택지 4개가 서로 달라야 하고 빈 선택지가 없어야 합니다';
  end if;

  update public.qz_questions q set approved = true where q.id = p_id;
end;
$$;

create or replace function public.qz_unapprove_question(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_cid    uuid;
  v_setter uuid;
  v_starts timestamptz;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select q.contest_id into v_cid from public.qz_questions q where q.id = p_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:문항이 없습니다';
  end if;
  select c.setter_id, c.starts_at into v_setter, v_starts
    from public.qz_contests c where c.id = v_cid for update;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  if clock_timestamp() >= v_starts then
    raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
  end if;
  update public.qz_questions q set approved = false where q.id = p_id;
end;
$$;

create or replace function public.qz_ai_begin(p_contest_id uuid)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_setter    uuid;
  v_starts    timestamptz;
  v_len       integer;
  v_day_start timestamptz;
  v_id        bigint;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select c.setter_id, c.starts_at into v_setter, v_starts from public.qz_contests c where c.id = p_contest_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 없습니다';
  end if;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  if clock_timestamp() >= v_starts then
    raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
  end if;
  select char_length(s.source_text) into v_len from public.qz_contest_sources s where s.contest_id = p_contest_id;
  if v_len is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:자료를 먼저 저장하세요';
  end if;
  if v_len > 20000 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:자료는 20,000자까지입니다';
  end if;
  -- 같은 사용자의 동시 요청을 차례로 센다
  perform 1 from public.qz_profiles p where p.user_id = v_uid for update;
  if (select count(*) from public.qz_ai_calls k
       where k.user_id = v_uid and k.created_at > now() - interval '10 minutes') >= 30 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:호출 제한(10분에 30회)';
  end if;
  v_day_start := date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
  if (select count(*) from public.qz_ai_calls k
       where k.user_id = v_uid and k.created_at >= v_day_start) >= 200 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:호출 제한(하루 200회)';
  end if;
  insert into public.qz_ai_calls (user_id, contest_id) values (v_uid, p_contest_id) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.qz_save_question(
  p_contest_id uuid, p_body text, p_choices text[], p_correct integer,
  p_criterion text, p_evidence text, p_evidence_source text, p_origin text default 'manual')
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_setter uuid;
  v_starts timestamptz;
  v_id     uuid;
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
  if p_body is null or char_length(p_body) not between 1 and 1000 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:문항 본문은 1~1,000자여야 합니다';
  end if;
  if p_choices is null or coalesce(array_length(p_choices, 1), 0) <> 4 or array_ndims(p_choices) <> 1 or array_lower(p_choices, 1) <> 1
     or array_length(p_choices, 1) <> 4
     or exists (select 1 from unnest(p_choices) x where x is null or char_length(x) not between 1 and 200) then
    raise exception using errcode = 'P0001', message = 'BLOCKED:선택지는 4개이고 각각 1~200자여야 합니다';
  end if;
  if p_correct is null or p_correct not between 1 and 4 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:정답은 1~4번 가운데 하나여야 합니다';
  end if;
  if coalesce(p_origin, 'manual') not in ('manual', 'ai') then
    raise exception using errcode = 'P0001', message = 'BLOCKED:문항 출처 값이 잘못되었습니다';
  end if;
  insert into public.qz_questions
    (contest_id, body, choices, correct_choice, approved, criterion, evidence, evidence_source, origin)
  values
    (p_contest_id, p_body, p_choices, p_correct, false,
     nullif(btrim(p_criterion), ''), nullif(btrim(p_evidence), ''), nullif(btrim(p_evidence_source), ''),
     coalesce(p_origin, 'manual'))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.qz_update_question(
  p_id uuid, p_body text, p_choices text[], p_correct integer,
  p_criterion text, p_evidence text, p_evidence_source text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_cid      uuid;
  v_approved boolean;
  v_setter   uuid;
  v_starts   timestamptz;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select q.contest_id into v_cid from public.qz_questions q where q.id = p_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:문항이 없습니다';
  end if;
  select c.setter_id, c.starts_at into v_setter, v_starts
    from public.qz_contests c where c.id = v_cid for update;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  if clock_timestamp() >= v_starts then
    raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
  end if;
  select q.approved into v_approved from public.qz_questions q where q.id = p_id for update;
  if v_approved then
    raise exception using errcode = 'P0001', message = 'BLOCKED:승인된 문항은 고칠 수 없습니다(승인을 취소한 뒤 고치세요)';
  end if;
  if p_body is null or char_length(p_body) not between 1 and 1000 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:문항 본문은 1~1,000자여야 합니다';
  end if;
  if p_choices is null or coalesce(array_length(p_choices, 1), 0) <> 4 or array_ndims(p_choices) <> 1 or array_lower(p_choices, 1) <> 1
     or array_length(p_choices, 1) <> 4
     or exists (select 1 from unnest(p_choices) x where x is null or char_length(x) not between 1 and 200) then
    raise exception using errcode = 'P0001', message = 'BLOCKED:선택지는 4개이고 각각 1~200자여야 합니다';
  end if;
  if p_correct is null or p_correct not between 1 and 4 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:정답은 1~4번 가운데 하나여야 합니다';
  end if;
  update public.qz_questions q
     set body = p_body, choices = p_choices, correct_choice = p_correct,
         criterion = nullif(btrim(p_criterion), ''),
         evidence = nullif(btrim(p_evidence), ''),
         evidence_source = nullif(btrim(p_evidence_source), '')
   where q.id = p_id;
end;
$$;

create or replace function public.qz_start_attempt(p_contest_id uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_role   text;
  v_starts timestamptz;
  v_ends   timestamptz;
  v_count  integer;
  v_id     uuid;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select p.role into v_role from public.qz_profiles p where p.user_id = v_uid;
  if v_role is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:역할을 먼저 고르세요';
  end if;
  if v_role <> 'player' then
    raise exception using errcode = 'P0001', message = 'BLOCKED:출제자는 응시할 수 없습니다';
  end if;
  select c.starts_at, c.ends_at into v_starts, v_ends from public.qz_contests c where c.id = p_contest_id for share;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 없습니다';
  end if;
  if clock_timestamp() < v_starts then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 아직 시작하지 않았습니다';
  end if;
  if clock_timestamp() >= v_ends then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 끝났습니다';
  end if;
  if exists (select 1 from public.qz_attempts a where a.contest_id = p_contest_id and a.player_id = v_uid) then
    raise exception using errcode = 'P0001', message = 'BLOCKED:이미 응시했습니다(한 대회에 한 번만)';
  end if;
  select count(*) into v_count from public.qz_questions q where q.contest_id = p_contest_id and q.approved;
  if v_count < 5 or v_count > 20 then
    raise exception using errcode = 'P0001',
      message = format('BLOCKED:승인된 문항이 5~20개일 때만 응시할 수 있습니다(지금 %s개)', v_count);
  end if;
  begin
    insert into public.qz_attempts (contest_id, player_id, started_at) values (p_contest_id, v_uid, clock_timestamp()) returning id into v_id;
  exception when unique_violation then
    raise exception using errcode = 'P0001', message = 'BLOCKED:이미 응시했습니다(한 대회에 한 번만)';
  end;
  -- 문항 순서와 문항별 선택지 순서를 섞어 저장한다(R-ATT-5). lateral로 문항마다 따로 섞는다.
  insert into public.qz_attempt_questions (attempt_id, contest_id, question_id, position, choice_order)
  select v_id, p_contest_id, t.id, t.pos, o.ord
    from (select q.id, (row_number() over (order by random()))::smallint as pos
            from public.qz_questions q
           where q.contest_id = p_contest_id and q.approved) t
    cross join lateral (
      select array_agg(x order by random()) as ord
        from unnest(array[1, 2, 3, 4]::smallint[]) x
       where t.id is not null) o;
  return v_id;
end;
$$;

create or replace function public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_a     public.qz_attempts%rowtype;
  v_el    jsonb;
  v_qid   uuid;
  v_num   numeric;
  v_seen  uuid[] := '{}';
  v_late  boolean;
  v_score integer;
  v_t     timestamptz;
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
  if p_answers is null then
    p_answers := '[]'::jsonb;
  end if;
  if jsonb_typeof(p_answers) <> 'array' then
    raise exception using errcode = 'P0001', message = 'BLOCKED:답안 형식이 잘못되었습니다';
  end if;
  for v_el in select e from jsonb_array_elements(p_answers) e loop
    if jsonb_typeof(v_el) <> 'object'
       or jsonb_typeof(v_el -> 'question_id') is distinct from 'string'
       or jsonb_typeof(v_el -> 'choice') is distinct from 'number' then
      raise exception using errcode = 'P0001', message = 'BLOCKED:답안 형식이 잘못되었습니다';
    end if;
    begin
      v_qid := (v_el ->> 'question_id')::uuid;
    exception when others then
      raise exception using errcode = 'P0001', message = 'BLOCKED:답안 형식이 잘못되었습니다';
    end;
    v_num := (v_el ->> 'choice')::numeric;
    if v_num <> trunc(v_num) or v_num not between 1 and 4 then
      raise exception using errcode = 'P0001', message = 'BLOCKED:선택지 번호는 1~4여야 합니다';
    end if;
    if not exists (select 1 from public.qz_attempt_questions aq
                    where aq.attempt_id = v_a.id and aq.question_id = v_qid) then
      raise exception using errcode = 'P0001', message = 'BLOCKED:이 응시에 배정된 문항이 아닙니다';
    end if;
    if v_qid = any (v_seen) then
      raise exception using errcode = 'P0001', message = 'BLOCKED:같은 문항에 두 번 답했습니다';
    end if;
    v_seen := v_seen || v_qid;
  end loop;

  insert into public.qz_responses (attempt_id, question_id, choice)
  select v_a.id, (e ->> 'question_id')::uuid, (e ->> 'choice')::numeric::smallint
    from jsonb_array_elements(p_answers) e;

  v_t := clock_timestamp();
  v_late := v_t - v_a.started_at > interval '300 seconds';
  if v_late then
    v_score := 0;
  else
    select count(*) into v_score
      from public.qz_responses r
      join public.qz_questions q on q.id = r.question_id
     where r.attempt_id = v_a.id and r.choice = q.correct_choice;
  end if;

  update public.qz_attempts a
     set submitted_at = v_t, score = v_score, is_late = v_late
   where a.id = v_a.id and a.submitted_at is null;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:이미 냈음';
  end if;
  return jsonb_build_object('kind', case when v_late then 'late' else 'submitted' end, 'score', v_score);
end;
$$;

create or replace function public.qz_lock_after_start()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_ids    uuid[];
  v_starts timestamptz;
  v_cid    uuid;
begin
  if tg_table_name = 'qz_contests' then
    if clock_timestamp() >= old.starts_at then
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
    if found and clock_timestamp() >= v_starts then
      raise exception using errcode = 'P0001', message = 'BLOCKED:시작된 대회는 고칠 수 없습니다';
    end if;
  end loop;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

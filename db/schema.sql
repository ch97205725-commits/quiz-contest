-- db/schema.sql — 공정한 온라인 퀴즈 대회의 DB 정의(공고 2.7.2항)
-- Supabase 프로젝트의 현재 상태를 Supabase MCP execute_sql로 카탈로그에서 내보냈다(2026-12-13, 한국 시각). 2026-12-14 00:05에 같은 질의로 다시 내보내 본문이 한 글자도 다르지 않음을 확인했다(1,162줄).
--   테이블·제약: pg_attribute, pg_constraint(pg_get_constraintdef), 색인: pg_get_indexdef
--   RLS·권한: pg_class.relrowsecurity, pg_policies, information_schema.role_table_grants·column_privileges·routine_privileges
--   함수·트리거: pg_get_functiondef, pg_get_triggerdef
-- 변경 이력은 db/migrations/001~008에 있다. 008(2026-12-13 23:05 적용, 사례 9)은 qz_save_source만 바꿨고, 아래 함수는 적용 뒤의 정의다. 이 파일은 그 결과를 한 번에 보인다.
-- 전제: Supabase의 auth 스키마(auth.users, auth.uid())와 역할 anon, authenticated가 있다.
-- 확인(2026-12-13): PGlite에 이 파일만 적용한 DB와 001~008을 차례로 적용한 DB의 카탈로그를 비교했다(252항목, 2026-12-13 008 적용 뒤, 2026-12-14 00:06 다시 비교).
--   다른 것은 qz_record_leave의 함수 본문 1곳뿐이다. 007 파일에 있는 주석 1줄
--   「-- 2초 안의 중복 호출: 늘리지 않고 지금 값을 돌려준다」가 Supabase에 적용된 본문에는 없다. 주석을 빼면 같다.

-- =====================================================================
-- 1. 테이블과 제약(8개)
-- =====================================================================
create table public.qz_profiles (
  user_id uuid not null,
  display_name text not null,
  role text not null,
  created_at timestamp with time zone default now() not null,
  constraint qz_profiles_pkey PRIMARY KEY (user_id),
  constraint qz_profiles_display_name_chk CHECK (((display_name = btrim(display_name)) AND ((char_length(display_name) >= 1) AND (char_length(display_name) <= 30)))),
  constraint qz_profiles_role_chk CHECK ((role = ANY (ARRAY['setter'::text, 'player'::text])))
);

create table public.qz_contests (
  id uuid default gen_random_uuid() not null,
  setter_id uuid not null,
  title text not null,
  starts_at timestamp with time zone not null,
  ends_at timestamp with time zone not null,
  created_at timestamp with time zone default now() not null,
  constraint qz_contests_pkey PRIMARY KEY (id),
  constraint qz_contests_length_chk CHECK ((((ends_at - starts_at) >= '00:06:00'::interval) AND ((ends_at - starts_at) <= '24:00:00'::interval))),
  constraint qz_contests_title_chk CHECK (((title = btrim(title)) AND ((char_length(title) >= 1) AND (char_length(title) <= 100))))
);

create table public.qz_contest_sources (
  contest_id uuid not null,
  source_text text not null,
  updated_at timestamp with time zone default now() not null,
  constraint qz_contest_sources_pkey PRIMARY KEY (contest_id),
  constraint qz_contest_sources_len_chk CHECK (((char_length(source_text) >= 1) AND (char_length(source_text) <= 20000)))
);

create table public.qz_questions (
  id uuid default gen_random_uuid() not null,
  contest_id uuid not null,
  body text not null,
  choices text[] not null,
  correct_choice smallint not null,
  approved boolean default false not null,
  criterion text,
  evidence text,
  evidence_source text,
  origin text default 'manual'::text not null,
  created_at timestamp with time zone default now() not null,
  constraint qz_questions_pkey PRIMARY KEY (id),
  constraint qz_questions_id_contest_uq UNIQUE (id, contest_id),
  constraint qz_questions_body_chk CHECK (((char_length(body) >= 1) AND (char_length(body) <= 1000))),
  constraint qz_questions_choices_chk CHECK (((array_ndims(choices) = 1) AND (array_lower(choices, 1) = 1) AND (array_length(choices, 1) = 4) AND ((COALESCE(char_length(choices[1]), 0) >= 1) AND (COALESCE(char_length(choices[1]), 0) <= 200)) AND ((COALESCE(char_length(choices[2]), 0) >= 1) AND (COALESCE(char_length(choices[2]), 0) <= 200)) AND ((COALESCE(char_length(choices[3]), 0) >= 1) AND (COALESCE(char_length(choices[3]), 0) <= 200)) AND ((COALESCE(char_length(choices[4]), 0) >= 1) AND (COALESCE(char_length(choices[4]), 0) <= 200)))),
  constraint qz_questions_correct_chk CHECK (((correct_choice >= 1) AND (correct_choice <= 4))),
  constraint qz_questions_origin_chk CHECK ((origin = ANY (ARRAY['manual'::text, 'ai'::text])))
);

create table public.qz_attempts (
  id uuid default gen_random_uuid() not null,
  contest_id uuid not null,
  player_id uuid not null,
  started_at timestamp with time zone default now() not null,
  submitted_at timestamp with time zone,
  score smallint,
  is_late boolean default false not null,
  leave_count integer default 0 not null,
  last_leave_at timestamp with time zone,
  constraint qz_attempts_pkey PRIMARY KEY (id),
  constraint qz_attempts_id_contest_uq UNIQUE (id, contest_id),
  constraint qz_attempts_once_uq UNIQUE (contest_id, player_id),
  constraint qz_attempts_late_score_chk CHECK (((NOT is_late) OR (COALESCE((score)::integer, '-1'::integer) = 0))),
  constraint qz_attempts_leave_chk CHECK ((leave_count >= 0)),
  constraint qz_attempts_score_chk CHECK (((score >= 0) AND (score <= 20))),
  constraint qz_attempts_submitted_after_start_chk CHECK (((submitted_at IS NULL) OR (submitted_at >= started_at))),
  constraint qz_attempts_submitted_score_chk CHECK (((submitted_at IS NULL) = (score IS NULL)))
);

create table public.qz_attempt_questions (
  attempt_id uuid not null,
  question_id uuid not null,
  "position" smallint not null,
  choice_order smallint[] not null,
  contest_id uuid not null,
  constraint qz_attempt_questions_pkey PRIMARY KEY (attempt_id, question_id),
  constraint qz_attempt_questions_pos_uq UNIQUE (attempt_id, "position"),
  constraint qz_attempt_questions_order_chk CHECK (((array_ndims(choice_order) = 1) AND (array_length(choice_order, 1) = 4) AND (choice_order @> ARRAY[(1)::smallint, (2)::smallint, (3)::smallint, (4)::smallint]))),
  constraint qz_attempt_questions_pos_chk CHECK ((("position" >= 1) AND ("position" <= 20)))
);

create table public.qz_responses (
  attempt_id uuid not null,
  question_id uuid not null,
  choice smallint not null,
  constraint qz_responses_pkey PRIMARY KEY (attempt_id, question_id),
  constraint qz_responses_choice_chk CHECK (((choice >= 1) AND (choice <= 4)))
);

create table public.qz_ai_calls (
  id bigint generated always as identity not null,
  user_id uuid not null,
  contest_id uuid,
  created_at timestamp with time zone default now() not null,
  ok boolean,
  constraint qz_ai_calls_pkey PRIMARY KEY (id)
);

-- 외래 키
alter table public.qz_profiles add constraint qz_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.qz_contests add constraint qz_contests_setter_id_fkey FOREIGN KEY (setter_id) REFERENCES qz_profiles(user_id);
alter table public.qz_contest_sources add constraint qz_contest_sources_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id) ON DELETE CASCADE;
alter table public.qz_questions add constraint qz_questions_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id) ON DELETE CASCADE;
alter table public.qz_attempts add constraint qz_attempts_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id);
alter table public.qz_attempts add constraint qz_attempts_player_id_fkey FOREIGN KEY (player_id) REFERENCES qz_profiles(user_id);
alter table public.qz_attempt_questions add constraint qz_attempt_questions_attempt_contest_fk FOREIGN KEY (attempt_id, contest_id) REFERENCES qz_attempts(id, contest_id) ON DELETE CASCADE;
alter table public.qz_attempt_questions add constraint qz_attempt_questions_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES qz_attempts(id) ON DELETE CASCADE;
alter table public.qz_attempt_questions add constraint qz_attempt_questions_question_contest_fk FOREIGN KEY (question_id, contest_id) REFERENCES qz_questions(id, contest_id);
alter table public.qz_attempt_questions add constraint qz_attempt_questions_question_id_fkey FOREIGN KEY (question_id) REFERENCES qz_questions(id);
alter table public.qz_responses add constraint qz_responses_assigned_fk FOREIGN KEY (attempt_id, question_id) REFERENCES qz_attempt_questions(attempt_id, question_id) ON DELETE CASCADE;
alter table public.qz_ai_calls add constraint qz_ai_calls_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id) ON DELETE SET NULL;
alter table public.qz_ai_calls add constraint qz_ai_calls_user_id_fkey FOREIGN KEY (user_id) REFERENCES qz_profiles(user_id) ON DELETE CASCADE;

-- 색인
CREATE INDEX qz_contests_setter_idx ON public.qz_contests USING btree (setter_id);
CREATE INDEX qz_contests_starts_idx ON public.qz_contests USING btree (starts_at);
CREATE INDEX qz_questions_contest_idx ON public.qz_questions USING btree (contest_id);
CREATE INDEX qz_attempts_player_idx ON public.qz_attempts USING btree (player_id);
CREATE INDEX qz_attempt_questions_question_idx ON public.qz_attempt_questions USING btree (question_id);
CREATE INDEX qz_ai_calls_user_time_idx ON public.qz_ai_calls USING btree (user_id, created_at);

-- =====================================================================
-- 2. RLS, 테이블 권한, RLS 정책
-- =====================================================================
alter table public.qz_profiles enable row level security;
alter table public.qz_contests enable row level security;
alter table public.qz_contest_sources enable row level security;
alter table public.qz_questions enable row level security;
alter table public.qz_attempts enable row level security;
alter table public.qz_attempt_questions enable row level security;
alter table public.qz_responses enable row level security;
alter table public.qz_ai_calls enable row level security;

-- 테이블 권한: 먼저 모두 회수한 뒤 필요한 것만 준다
revoke all on public.qz_profiles, public.qz_contests, public.qz_contest_sources, public.qz_questions, public.qz_attempts, public.qz_attempt_questions, public.qz_responses, public.qz_ai_calls from public, anon, authenticated;
grant select on public.qz_attempt_questions to authenticated;
grant select on public.qz_attempts to authenticated;
grant select on public.qz_contests to anon, authenticated;
grant select on public.qz_profiles to authenticated;
grant select on public.qz_responses to authenticated;
grant select (approved, body, choices, contest_id, created_at, id, origin) on public.qz_questions to authenticated;
revoke all on sequence public.qz_ai_calls_id_seq from public, anon, authenticated;

-- RLS 정책(읽기만. 쓰기 정책은 두지 않는다)
create policy qz_profiles_select_own on public.qz_profiles as permissive for select to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy qz_contests_select_all on public.qz_contests as permissive for select to anon, authenticated
  using (true);

create policy qz_questions_select_setter_or_assigned on public.qz_questions as permissive for select to authenticated
  using (((EXISTS ( SELECT 1
   FROM qz_contests c
  WHERE ((c.id = qz_questions.contest_id) AND (c.setter_id = ( SELECT auth.uid() AS uid))))) OR (approved AND (EXISTS ( SELECT 1
   FROM (qz_attempt_questions aq
     JOIN qz_attempts a ON ((a.id = aq.attempt_id)))
  WHERE ((aq.question_id = qz_questions.id) AND (a.player_id = ( SELECT auth.uid() AS uid))))))));

create policy qz_attempts_select_own_or_setter on public.qz_attempts as permissive for select to authenticated
  using (((player_id = ( SELECT auth.uid() AS uid)) OR (EXISTS ( SELECT 1
   FROM qz_contests c
  WHERE ((c.id = qz_attempts.contest_id) AND (c.setter_id = ( SELECT auth.uid() AS uid)))))));

create policy qz_attempt_questions_select_own on public.qz_attempt_questions as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM qz_attempts a
  WHERE ((a.id = qz_attempt_questions.attempt_id) AND (a.player_id = ( SELECT auth.uid() AS uid))))));

create policy qz_responses_select_own on public.qz_responses as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM qz_attempts a
  WHERE ((a.id = qz_responses.attempt_id) AND (a.player_id = ( SELECT auth.uid() AS uid))))));

-- =====================================================================
-- 3. 함수(22개: RPC 21개와 잠금 트리거 함수 1개), 트리거, 함수 실행 권한
-- =====================================================================
CREATE OR REPLACE FUNCTION public.qz_ai_begin(p_contest_id uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_ai_finish(p_call_id bigint, p_ok boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  update public.qz_ai_calls k set ok = coalesce(p_ok, false)
   where k.id = p_call_id and k.user_id = v_uid and k.ok is null;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:호출 기록이 없습니다';
  end if;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_approve_question(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_attempt_list(p_contest_id uuid)
 RETURNS TABLE(display_name text, started_at timestamp with time zone, submitted_at timestamp with time zone, is_late boolean, score smallint, leave_count integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
#variable_conflict use_column
declare
  v_uid    uuid := auth.uid();
  v_setter uuid;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select c.setter_id into v_setter from public.qz_contests c where c.id = p_contest_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 없습니다';
  end if;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  return query
    select p.display_name, a.started_at, a.submitted_at, a.is_late, a.score, a.leave_count
      from public.qz_attempts a
      join public.qz_profiles p on p.user_id = a.player_id
     where a.contest_id = p_contest_id
     order by a.started_at, a.id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_attempt_view(p_attempt_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_a   public.qz_attempts%rowtype;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select a.* into v_a from public.qz_attempts a where a.id = p_attempt_id;
  if not found or v_a.player_id <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 응시가 아닙니다';
  end if;
  return jsonb_build_object(
    'attempt_id', v_a.id,
    'contest_id', v_a.contest_id,
    'started_at', v_a.started_at,
    'deadline_at', v_a.started_at + interval '300 seconds',
    'db_now', now(),
    'submitted', v_a.submitted_at is not null,
    'is_late', v_a.is_late,
    'leave_count', v_a.leave_count,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'question_id', q.id,
               'position', aq.position,
               'body', q.body,
               'choices', (select jsonb_agg(jsonb_build_object('no', o.no, 'text', q.choices[o.no]) order by o.ord)
                             from unnest(aq.choice_order) with ordinality as o(no, ord)))
             order by aq.position)
        from public.qz_attempt_questions aq
        join public.qz_questions q on q.id = aq.question_id
       where aq.attempt_id = v_a.id), '[]'::jsonb));
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_contest_status(p_contest_id uuid)
 RETURNS TABLE(approved_count integer, status text, starts_at timestamp with time zone, ends_at timestamp with time zone, reveal_at timestamp with time zone, db_now timestamp with time zone, my_role text, my_attempt_id uuid, my_state text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_c   public.qz_contests%rowtype;
  v_a   public.qz_attempts%rowtype;
  v_role text;
begin
  select c.* into v_c from public.qz_contests c where c.id = p_contest_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 없습니다';
  end if;
  if v_uid is not null then
    select p.role into v_role from public.qz_profiles p where p.user_id = v_uid;
    select a.* into v_a from public.qz_attempts a where a.contest_id = p_contest_id and a.player_id = v_uid;
  end if;
  return query select
    (select count(*)::integer from public.qz_questions q where q.contest_id = p_contest_id and q.approved),
    case when now() < v_c.starts_at then 'scheduled' when now() < v_c.ends_at then 'running' else 'ended' end,
    v_c.starts_at,
    v_c.ends_at,
    v_c.ends_at + interval '5 minutes',
    now(),
    v_role,
    v_a.id,
    case when v_a.id is null then null
         when v_a.submitted_at is null then 'in_progress'
         when v_a.is_late then 'late'
         else 'submitted' end;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_create_contest(p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid   uuid := auth.uid();
  v_role  text;
  v_title text := btrim(coalesce(p_title, ''));
  v_id    uuid;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select p.role into v_role from public.qz_profiles p where p.user_id = v_uid;
  if v_role is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:역할을 먼저 고르세요';
  end if;
  if v_role <> 'setter' then
    raise exception using errcode = 'P0001', message = 'BLOCKED:출제자만 대회를 열 수 있습니다';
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
  insert into public.qz_contests (setter_id, title, starts_at, ends_at)
    values (v_uid, v_title, p_starts_at, p_ends_at)
    returning id into v_id;
  return v_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_create_profile(p_display_name text, p_role text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid  uuid := auth.uid();
  v_name text := btrim(coalesce(p_display_name, ''));
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  if exists (select 1 from public.qz_profiles p where p.user_id = v_uid) then
    raise exception using errcode = 'P0001', message = 'BLOCKED:역할은 이미 정했습니다(바꿀 수 없음)';
  end if;
  if p_role is null or p_role not in ('setter', 'player') then
    raise exception using errcode = 'P0001', message = 'BLOCKED:역할은 출제자 또는 응시자만 고를 수 있습니다';
  end if;
  if char_length(v_name) not between 1 and 30 then
    raise exception using errcode = 'P0001', message = 'BLOCKED:표시 이름은 1~30자여야 합니다';
  end if;
  begin
    insert into public.qz_profiles (user_id, display_name, role) values (v_uid, v_name, p_role);
  exception when unique_violation then
    raise exception using errcode = 'P0001', message = 'BLOCKED:역할은 이미 정했습니다(바꿀 수 없음)';
  end;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_delete_question(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_leaderboard(p_contest_id uuid)
 RETURNS TABLE(rank bigint, name text, score smallint, elapsed integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select rank() over (order by t.score desc, t.elapsed asc) as rank,
         t.name, t.score, t.elapsed
  from (
    select p.display_name as name,
           a.score,
           floor(extract(epoch from a.submitted_at - a.started_at))::integer as elapsed,
           a.submitted_at
    from public.qz_attempts a
    join public.qz_profiles p on p.user_id = a.player_id
    where a.contest_id = p_contest_id and a.submitted_at is not null and not a.is_late
  ) t
  order by 1, t.submitted_at;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_lock_after_start()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_my_answers(p_contest_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid  uuid := auth.uid();
  v_a    public.qz_attempts%rowtype;
  v_ends timestamptz;
  v_rev  boolean;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select a.* into v_a from public.qz_attempts a where a.contest_id = p_contest_id and a.player_id = v_uid;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:이 대회에 응시한 기록이 없습니다';
  end if;
  if v_a.submitted_at is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:아직 답안을 내지 않았습니다';
  end if;
  select c.ends_at into v_ends from public.qz_contests c where c.id = p_contest_id;
  v_rev := now() >= v_ends + interval '5 minutes';
  return jsonb_build_object(
    'attempt_id', v_a.id,
    'score', v_a.score,
    'is_late', v_a.is_late,
    'elapsed', floor(extract(epoch from v_a.submitted_at - v_a.started_at))::integer,
    'revealed', v_rev,
    'reveal_at', v_ends + interval '5 minutes',
    'rows', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'position', aq.position,
                 'question_id', q.id,
                 'body', q.body,
                 'choices', to_jsonb(q.choices),
                 'my_choice', r.choice)
               || case when v_rev then jsonb_build_object('correct_choice', q.correct_choice) else '{}'::jsonb end
             order by aq.position)
        from public.qz_attempt_questions aq
        join public.qz_questions q on q.id = aq.question_id
        left join public.qz_responses r on r.attempt_id = aq.attempt_id and r.question_id = aq.question_id
       where aq.attempt_id = v_a.id), '[]'::jsonb));
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_record_leave(p_attempt_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if v_a.last_leave_at is not null and v_now - v_a.last_leave_at < interval '2 seconds' then
    return v_a.leave_count;
  end if;
  update public.qz_attempts a
     set leave_count = a.leave_count + 1, last_leave_at = v_now
   where a.id = p_attempt_id
  returning a.leave_count into v_a.leave_count;
  return v_a.leave_count;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_save_question(p_contest_id uuid, p_body text, p_choices text[], p_correct integer, p_criterion text, p_evidence text, p_evidence_source text, p_origin text DEFAULT 'manual'::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_save_source(p_contest_id uuid, p_text text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_setter_questions(p_contest_id uuid)
 RETURNS TABLE(id uuid, body text, choices text[], correct_choice smallint, approved boolean, criterion text, evidence text, evidence_source text, origin text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
#variable_conflict use_column
declare
  v_uid    uuid := auth.uid();
  v_setter uuid;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select c.setter_id into v_setter from public.qz_contests c where c.id = p_contest_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 없습니다';
  end if;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  return query
    select q.id, q.body, q.choices, q.correct_choice, q.approved,
           q.criterion, q.evidence, q.evidence_source, q.origin, q.created_at
      from public.qz_questions q
     where q.contest_id = p_contest_id
     order by q.created_at, q.id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_setter_source(p_contest_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid    uuid := auth.uid();
  v_setter uuid;
  v_text   text;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'BLOCKED:로그인이 필요합니다';
  end if;
  select c.setter_id into v_setter from public.qz_contests c where c.id = p_contest_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'BLOCKED:대회가 없습니다';
  end if;
  if v_setter <> v_uid then
    raise exception using errcode = 'P0001', message = 'BLOCKED:본인 대회가 아닙니다';
  end if;
  select s.source_text into v_text from public.qz_contest_sources s where s.contest_id = p_contest_id;
  return v_text;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_start_attempt(p_contest_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_unapprove_question(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_update_contest(p_id uuid, p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_update_question(p_id uuid, p_body text, p_choices text[], p_correct integer, p_criterion text, p_evidence text, p_evidence_source text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

-- 트리거
CREATE TRIGGER qz_contest_sources_lock_after_start BEFORE INSERT OR DELETE OR UPDATE ON public.qz_contest_sources FOR EACH ROW EXECUTE FUNCTION qz_lock_after_start();
CREATE TRIGGER qz_contests_lock_after_start BEFORE UPDATE ON public.qz_contests FOR EACH ROW EXECUTE FUNCTION qz_lock_after_start();
CREATE TRIGGER qz_questions_lock_after_start BEFORE INSERT OR DELETE OR UPDATE ON public.qz_questions FOR EACH ROW EXECUTE FUNCTION qz_lock_after_start();

-- 함수 실행 권한: 기본 public 실행 권한을 회수하고 필요한 역할에만 준다
revoke all on function public.qz_ai_begin(p_contest_id uuid) from public, anon, authenticated;
revoke all on function public.qz_ai_finish(p_call_id bigint, p_ok boolean) from public, anon, authenticated;
revoke all on function public.qz_approve_question(p_id uuid) from public, anon, authenticated;
revoke all on function public.qz_attempt_list(p_contest_id uuid) from public, anon, authenticated;
revoke all on function public.qz_attempt_view(p_attempt_id uuid) from public, anon, authenticated;
revoke all on function public.qz_contest_status(p_contest_id uuid) from public, anon, authenticated;
revoke all on function public.qz_create_contest(p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone) from public, anon, authenticated;
revoke all on function public.qz_create_profile(p_display_name text, p_role text) from public, anon, authenticated;
revoke all on function public.qz_delete_question(p_id uuid) from public, anon, authenticated;
revoke all on function public.qz_leaderboard(p_contest_id uuid) from public, anon, authenticated;
revoke all on function public.qz_lock_after_start() from public, anon, authenticated;
revoke all on function public.qz_my_answers(p_contest_id uuid) from public, anon, authenticated;
revoke all on function public.qz_record_leave(p_attempt_id uuid) from public, anon, authenticated;
revoke all on function public.qz_save_question(p_contest_id uuid, p_body text, p_choices text[], p_correct integer, p_criterion text, p_evidence text, p_evidence_source text, p_origin text) from public, anon, authenticated;
revoke all on function public.qz_save_source(p_contest_id uuid, p_text text) from public, anon, authenticated;
revoke all on function public.qz_setter_questions(p_contest_id uuid) from public, anon, authenticated;
revoke all on function public.qz_setter_source(p_contest_id uuid) from public, anon, authenticated;
revoke all on function public.qz_start_attempt(p_contest_id uuid) from public, anon, authenticated;
revoke all on function public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb) from public, anon, authenticated;
revoke all on function public.qz_unapprove_question(p_id uuid) from public, anon, authenticated;
revoke all on function public.qz_update_contest(p_id uuid, p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone) from public, anon, authenticated;
revoke all on function public.qz_update_question(p_id uuid, p_body text, p_choices text[], p_correct integer, p_criterion text, p_evidence text, p_evidence_source text) from public, anon, authenticated;
grant execute on function public.qz_ai_begin(p_contest_id uuid) to authenticated;
grant execute on function public.qz_ai_finish(p_call_id bigint, p_ok boolean) to authenticated;
grant execute on function public.qz_approve_question(p_id uuid) to authenticated;
grant execute on function public.qz_attempt_list(p_contest_id uuid) to authenticated;
grant execute on function public.qz_attempt_view(p_attempt_id uuid) to authenticated;
grant execute on function public.qz_contest_status(p_contest_id uuid) to anon;
grant execute on function public.qz_contest_status(p_contest_id uuid) to authenticated;
grant execute on function public.qz_create_contest(p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone) to authenticated;
grant execute on function public.qz_create_profile(p_display_name text, p_role text) to authenticated;
grant execute on function public.qz_delete_question(p_id uuid) to authenticated;
grant execute on function public.qz_leaderboard(p_contest_id uuid) to anon;
grant execute on function public.qz_leaderboard(p_contest_id uuid) to authenticated;
grant execute on function public.qz_my_answers(p_contest_id uuid) to authenticated;
grant execute on function public.qz_record_leave(p_attempt_id uuid) to authenticated;
grant execute on function public.qz_save_question(p_contest_id uuid, p_body text, p_choices text[], p_correct integer, p_criterion text, p_evidence text, p_evidence_source text, p_origin text) to authenticated;
grant execute on function public.qz_save_source(p_contest_id uuid, p_text text) to authenticated;
grant execute on function public.qz_setter_questions(p_contest_id uuid) to authenticated;
grant execute on function public.qz_setter_source(p_contest_id uuid) to authenticated;
grant execute on function public.qz_start_attempt(p_contest_id uuid) to authenticated;
grant execute on function public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb) to authenticated;
grant execute on function public.qz_unapprove_question(p_id uuid) to authenticated;
grant execute on function public.qz_update_contest(p_id uuid, p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone) to authenticated;
grant execute on function public.qz_update_question(p_id uuid, p_body text, p_choices text[], p_correct integer, p_criterion text, p_evidence text, p_evidence_source text) to authenticated;


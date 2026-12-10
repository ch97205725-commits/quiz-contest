-- 002_grants_rls.sql — 테이블 권한과 RLS (DESIGN 3.3~3.4절, PLAN S3)
-- 원칙: anon/authenticated에는 쓰기 권한을 주지 않는다. 쓰기는 S4의 SECURITY DEFINER 함수로만 한다.
-- 다른 테이블에 영향이 없도록 qz_ 테이블만 하나씩 지정한다.

-- 1. 권한: 모두 회수한 뒤 읽기만 다시 준다
revoke all on table
  public.qz_profiles, public.qz_contests, public.qz_contest_sources, public.qz_questions,
  public.qz_attempts, public.qz_attempt_questions, public.qz_responses, public.qz_ai_calls
  from public, anon, authenticated;

grant select on table public.qz_contests to anon, authenticated;
grant select on table public.qz_profiles, public.qz_attempts,
  public.qz_attempt_questions, public.qz_responses to authenticated;

-- 문항: 비밀 열(correct_choice, criterion, evidence, evidence_source)은 빼고 열 단위로만 준다
grant select (id, contest_id, body, choices, approved, origin, created_at)
  on table public.qz_questions to authenticated;

-- qz_contest_sources, qz_ai_calls: 아무 권한도 주지 않는다
revoke all on sequence public.qz_ai_calls_id_seq from public, anon, authenticated;

-- 2. RLS: 모든 qz_ 테이블에서 켠다. 쓰기 정책은 두지 않는다(권한도 없음 → 이중 차단)
alter table public.qz_profiles          enable row level security;
alter table public.qz_contests          enable row level security;
alter table public.qz_contest_sources   enable row level security;
alter table public.qz_questions         enable row level security;
alter table public.qz_attempts          enable row level security;
alter table public.qz_attempt_questions enable row level security;
alter table public.qz_responses         enable row level security;
alter table public.qz_ai_calls          enable row level security;

-- 프로필: 자기 행만. 남의 표시 이름은 순위표·응시 목록 함수로만 (PRD S-15)
create policy qz_profiles_select_own on public.qz_profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

-- 대회: 모두 볼 수 있다(목록·대회 화면은 외부인도 봄, F-LIST-1)
create policy qz_contests_select_all on public.qz_contests
  for select to anon, authenticated
  using (true);

-- 문항: ① 그 대회 출제자, ② 승인된 문항이고 본인 응시에 배정된 문항 (R-VIS-1~4, S-23)
--   시작 전에는 응시가 없으므로 ②가 성립하지 않는다 → 시작 전 문항은 출제자만 본다.
create policy qz_questions_select_setter_or_assigned on public.qz_questions
  for select to authenticated
  using (
    exists (
      select 1 from public.qz_contests c
      where c.id = qz_questions.contest_id
        and c.setter_id = (select auth.uid())
    )
    or (
      approved
      and exists (
        select 1
        from public.qz_attempt_questions aq
        join public.qz_attempts a on a.id = aq.attempt_id
        where aq.question_id = qz_questions.id
          and a.player_id = (select auth.uid())
      )
    )
  );

-- 응시: ① 본인 응시, ② 그 대회 출제자 (R-VIS-7~9, S-24)
create policy qz_attempts_select_own_or_setter on public.qz_attempts
  for select to authenticated
  using (
    player_id = (select auth.uid())
    or exists (
      select 1 from public.qz_contests c
      where c.id = qz_attempts.contest_id
        and c.setter_id = (select auth.uid())
    )
  );

-- 배정 문항: 본인 응시의 행만 (R-ATT-4)
create policy qz_attempt_questions_select_own on public.qz_attempt_questions
  for select to authenticated
  using (
    exists (
      select 1 from public.qz_attempts a
      where a.id = qz_attempt_questions.attempt_id
        and a.player_id = (select auth.uid())
    )
  );

-- 답안: 본인 응시의 행만. 출제자도 남의 답안은 직접 읽지 못한다 (R-MY-3, S-5)
create policy qz_responses_select_own on public.qz_responses
  for select to authenticated
  using (
    exists (
      select 1 from public.qz_attempts a
      where a.id = qz_responses.attempt_id
        and a.player_id = (select auth.uid())
    )
  );

-- qz_contest_sources, qz_ai_calls: 정책 없음 + 권한 없음 → 직접 읽기 불가

-- 001_tables.sql — qz_ 테이블 8개와 제약 (DESIGN 3.2절, PLAN S3)
-- 굵은 열(공고 2.7.3항)의 이름은 바꾸지 않는다. 나머지 열과 테이블은 이 앱이 더한 것(README에 명시).

-- 1. 프로필: 역할은 여기에만 둔다(공고 2.7.2항, role 열을 옮기지 않음)
create table public.qz_profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  display_name text not null
    constraint qz_profiles_display_name_chk
    check (display_name = btrim(display_name) and char_length(display_name) between 1 and 30),
  role         text not null
    constraint qz_profiles_role_chk check (role in ('setter', 'player')),
  created_at   timestamptz not null default now()
);

-- 2. 대회: 「시작 시각은 지금 이후」는 시각에 따라 바뀌므로 함수에서 검사(S4)
create table public.qz_contests (
  id         uuid primary key default gen_random_uuid(),
  setter_id  uuid not null references public.qz_profiles(user_id),
  title      text not null
    constraint qz_contests_title_chk
    check (title = btrim(title) and char_length(title) between 1 and 100),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  created_at timestamptz not null default now(),
  constraint qz_contests_length_chk
    check (ends_at - starts_at between interval '6 minutes' and interval '24 hours')
);
create index qz_contests_setter_idx on public.qz_contests (setter_id);
create index qz_contests_starts_idx on public.qz_contests (starts_at);

-- 3. 대회 자료(비밀): 권한을 주지 않고 출제자는 함수로만 읽는다
create table public.qz_contest_sources (
  contest_id  uuid primary key references public.qz_contests(id) on delete cascade,
  source_text text not null
    constraint qz_contest_sources_len_chk check (char_length(source_text) between 1 and 20000),
  updated_at  timestamptz not null default now()
);

-- 4. 문항: 비밀 열(correct_choice, criterion, evidence, evidence_source)은 열 권한으로 가린다(002)
create table public.qz_questions (
  id              uuid primary key default gen_random_uuid(),
  contest_id      uuid not null references public.qz_contests(id) on delete cascade,
  body            text not null
    constraint qz_questions_body_chk check (char_length(body) between 1 and 1000),
  choices         text[] not null
    constraint qz_questions_choices_chk check (
      array_ndims(choices) = 1
      and array_lower(choices, 1) = 1
      and array_length(choices, 1) = 4
      and coalesce(char_length(choices[1]), 0) between 1 and 200
      and coalesce(char_length(choices[2]), 0) between 1 and 200
      and coalesce(char_length(choices[3]), 0) between 1 and 200
      and coalesce(char_length(choices[4]), 0) between 1 and 200
    ),
  correct_choice  smallint not null
    constraint qz_questions_correct_chk check (correct_choice between 1 and 4),
  approved        boolean not null default false,
  criterion       text,
  evidence        text,
  evidence_source text,
  origin          text not null default 'manual'
    constraint qz_questions_origin_chk check (origin in ('manual', 'ai')),
  created_at      timestamptz not null default now()
);
create index qz_questions_contest_idx on public.qz_questions (contest_id);

-- 5. 응시: 한 대회에 1회(UNIQUE), 제출 여부와 점수는 함께 정해진다
create table public.qz_attempts (
  id           uuid primary key default gen_random_uuid(),
  contest_id   uuid not null references public.qz_contests(id),
  player_id    uuid not null references public.qz_profiles(user_id),
  started_at   timestamptz not null default now(),
  submitted_at timestamptz,
  score        smallint
    constraint qz_attempts_score_chk check (score between 0 and 20),
  is_late      boolean not null default false,
  leave_count  integer not null default 0
    constraint qz_attempts_leave_chk check (leave_count >= 0),
  constraint qz_attempts_once_uq unique (contest_id, player_id),
  constraint qz_attempts_submitted_score_chk check ((submitted_at is null) = (score is null)),
  constraint qz_attempts_late_score_chk check (not is_late or score = 0)
);
create index qz_attempts_player_idx on public.qz_attempts (player_id);

-- 6. 응시마다 섞은 문항 순서와 선택지 순서(새로 고침에도 유지)
create table public.qz_attempt_questions (
  attempt_id   uuid not null references public.qz_attempts(id) on delete cascade,
  question_id  uuid not null references public.qz_questions(id),
  position     smallint not null
    constraint qz_attempt_questions_pos_chk check (position between 1 and 20),
  choice_order smallint[] not null
    constraint qz_attempt_questions_order_chk check (
      array_ndims(choice_order) = 1
      and array_length(choice_order, 1) = 4
      and choice_order @> array[1, 2, 3, 4]::smallint[]
    ),
  primary key (attempt_id, question_id),
  constraint qz_attempt_questions_pos_uq unique (attempt_id, position)
);
create index qz_attempt_questions_question_idx on public.qz_attempt_questions (question_id);

-- 7. 답안: 그 응시에 배정된 문항에만 답할 수 있다(복합 FK, PRD S-12)
create table public.qz_responses (
  attempt_id  uuid not null,
  question_id uuid not null,
  choice      smallint not null
    constraint qz_responses_choice_chk check (choice between 1 and 4),
  primary key (attempt_id, question_id),
  constraint qz_responses_assigned_fk foreign key (attempt_id, question_id)
    references public.qz_attempt_questions (attempt_id, question_id) on delete cascade
);

-- 8. AI 호출 기록(호출 횟수 제한, PRD S-17). 실제로 OpenRouter를 부를 때만 행을 남긴다(DESIGN 5장)
create table public.qz_ai_calls (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.qz_profiles(user_id) on delete cascade,
  contest_id uuid references public.qz_contests(id) on delete set null,
  created_at timestamptz not null default now(),
  ok         boolean
);
create index qz_ai_calls_user_time_idx on public.qz_ai_calls (user_id, created_at);

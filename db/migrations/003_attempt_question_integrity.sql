-- 003_attempt_question_integrity.sql — S3 리뷰 반영 (DESIGN v0.7 3.2절, report/cases.md 사례 3)
-- 1) 응시에 배정한 문항이 그 응시의 대회 문항인지 DB가 강제한다.
--    없으면 함수 결함 하나로 다른 대회(시작 전 대회 포함)의 승인 문항이 RLS ②로 응시자에게 보인다(S-12, S-23).
-- 2) 지각이면 반드시 제출됐고 0점, 제출 시각은 시작 시각보다 앞설 수 없다.

alter table public.qz_questions
  add constraint qz_questions_id_contest_uq unique (id, contest_id);
alter table public.qz_attempts
  add constraint qz_attempts_id_contest_uq unique (id, contest_id);

-- 이 마이그레이션 시점에 qz_attempt_questions는 비어 있다(쓰기 함수는 S4에서 생김).
alter table public.qz_attempt_questions
  add column contest_id uuid not null;
alter table public.qz_attempt_questions
  add constraint qz_attempt_questions_attempt_contest_fk foreign key (attempt_id, contest_id)
    references public.qz_attempts (id, contest_id) on delete cascade,
  add constraint qz_attempt_questions_question_contest_fk foreign key (question_id, contest_id)
    references public.qz_questions (id, contest_id);

alter table public.qz_attempts
  drop constraint qz_attempts_late_score_chk,
  add constraint qz_attempts_late_score_chk check (not is_late or coalesce(score, -1) = 0),
  add constraint qz_attempts_submitted_after_start_chk
    check (submitted_at is null or submitted_at >= started_at);

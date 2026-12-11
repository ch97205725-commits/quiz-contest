-- S5: Supabase에서 authenticated 역할 + 채점용 계정 JWT 클레임으로 핵심 규칙 시험. 끝에서 예외로 모두 되돌린다.
-- 실행: Supabase MCP execute_sql (2026-12-12, 결과는 report/test-runs/20261212-S5-SB.md)
do $$
declare
  s1 uuid; p1 uuid; p2 uuid; p3 uuid; c uuid; a1 uuid; a2 uuid; a3 uuid; q1 uuid; ans jsonb;
  out text[] := '{}'; r text; i int;
begin
  create function pg_temp.t(p_uid uuid, p_sql text) returns text language plpgsql as $f$
  declare r text;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    set local role authenticated;
    begin
      execute p_sql into r;
      r := 'ok ' || coalesce(r, '(null)');
    exception when others then r := sqlstate || ' ' || sqlerrm;
    end;
    reset role;
    return r;
  end $f$;

  select user_id into s1 from public.qz_profiles where display_name = '출제자1';
  select user_id into p1 from public.qz_profiles where display_name = '응시자1';
  select user_id into p2 from public.qz_profiles where display_name = '응시자2';
  select user_id into p3 from public.qz_profiles where display_name = '응시자3';

  -- 준비(관리자): 시작 전 대회에 승인 문항 5개를 넣은 뒤 시작 시각을 과거로 옮긴다
  insert into public.qz_contests (setter_id, title, starts_at, ends_at)
    values (s1, '시험-S5-SB', now() + interval '1 hour', now() + interval '2 hours') returning id into c;
  for i in 1..5 loop
    insert into public.qz_questions (contest_id, body, choices, correct_choice, approved, origin)
      values (c, '시험-문항' || i, array['가','나','다','라'], (i % 4) + 1, true, 'manual');
  end loop;
  select id into q1 from public.qz_questions where contest_id = c order by body limit 1;
  update public.qz_contests set starts_at = now() - interval '1 minute', ends_at = now() + interval '1 hour' where id = c;

  -- 1. 응시 1회
  r := pg_temp.t(p1, format('select public.qz_start_attempt(%L)::text', c)); out := out || ('1-1 응시자1 첫 응시: ' || r);
  a1 := substr(r, 4)::uuid;
  out := out || ('1-2 응시자1 두 번째 응시: ' || pg_temp.t(p1, format('select public.qz_start_attempt(%L)::text', c)));
  out := out || ('1-3 출제자1 응시: ' || pg_temp.t(s1, format('select public.qz_start_attempt(%L)::text', c)));
  out := out || ('1-4 응시자1 직접 INSERT qz_attempts: ' || pg_temp.t(p1, format('insert into public.qz_attempts (contest_id, player_id) values (%L, %L) returning id::text', c, p1)));

  -- 2. 시작 뒤 잠금
  out := out || ('2-1 출제자1 qz_save_question: ' || pg_temp.t(s1, format($s$select public.qz_save_question(%L, '시작 뒤 문항', array['a','b','c','d'], 1, null, null, null)::text$s$, c)));
  out := out || ('2-2 출제자1 qz_unapprove_question: ' || pg_temp.t(s1, format('select public.qz_unapprove_question(%L)::text', q1)));
  out := out || ('2-3 출제자1 qz_delete_question: ' || pg_temp.t(s1, format('select public.qz_delete_question(%L)::text', q1)));
  out := out || ('2-4 출제자1 qz_update_contest: ' || pg_temp.t(s1, format($s$select public.qz_update_contest(%L, '바꾼 제목', now() + interval '1 day', now() + interval '1 day 1 hour')::text$s$, c)));
  out := out || ('2-5 출제자1 직접 UPDATE qz_questions: ' || pg_temp.t(s1, format($s$update public.qz_questions set correct_choice = 1 where id = %L returning id::text$s$, q1)));
  begin
    update public.qz_questions set correct_choice = 1 where id = q1;
    out := out || '2-6 관리자(postgres) 직접 UPDATE qz_questions: ok(막히지 않음)'::text;
  exception when others then out := out || ('2-6 관리자(postgres) 직접 UPDATE qz_questions: ' || sqlstate || ' ' || sqlerrm); end;

  -- 3. 정답 열 읽기 막힘
  out := out || ('3-1 응시자1 select correct_choice: ' || pg_temp.t(p1, 'select correct_choice::text from public.qz_questions limit 1'));
  out := out || ('3-2 응시자1 select evidence: ' || pg_temp.t(p1, 'select evidence from public.qz_questions limit 1'));
  out := out || ('3-3 출제자1 select correct_choice(직접): ' || pg_temp.t(s1, 'select correct_choice::text from public.qz_questions limit 1'));
  out := out || ('3-4 응시자1 select qz_contest_sources: ' || pg_temp.t(p1, 'select count(*)::text from public.qz_contest_sources'));
  out := out || ('3-5 응시자1 qz_attempt_view에 correct 글자: ' || pg_temp.t(p1, format($s$select (public.qz_attempt_view(%L)::text like '%%correct%%')::text$s$, a1)));
  out := out || ('3-6 응시자1 qz_setter_questions: ' || pg_temp.t(p1, format('select count(*)::text from public.qz_setter_questions(%L)', c)));

  -- 4. 점수·답안 수정 막힘
  select jsonb_agg(jsonb_build_object('question_id', q.id, 'choice', q.correct_choice)) into ans
    from public.qz_attempt_questions aq join public.qz_questions q on q.id = aq.question_id where aq.attempt_id = a1;
  out := out || ('4-1 응시자1 직접 UPDATE score: ' || pg_temp.t(p1, format('update public.qz_attempts set score = 5 where id = %L returning score::text', a1)));
  out := out || ('4-2 응시자1 직접 INSERT qz_responses: ' || pg_temp.t(p1, format('insert into public.qz_responses (attempt_id, question_id, choice) values (%L, %L, 1) returning choice::text', a1, q1)));
  out := out || ('4-3 응시자2가 응시자1의 응시 제출: ' || pg_temp.t(p2, format('select public.qz_submit_attempt(%L, %L)::text', a1, ans)));
  out := out || ('4-4 응시자1 제출(5문항 정답): ' || pg_temp.t(p1, format('select public.qz_submit_attempt(%L, %L)::text', a1, ans)));
  out := out || ('4-5 응시자1 다시 제출: ' || pg_temp.t(p1, format('select public.qz_submit_attempt(%L, %L)::text', a1, '[]')));
  out := out || ('4-6 응시자1 직접 UPDATE qz_responses: ' || pg_temp.t(p1, format('update public.qz_responses set choice = 1 where attempt_id = %L returning choice::text', a1)));
  out := out || ('4-7 응시자1 직접 DELETE qz_responses: ' || pg_temp.t(p1, format('delete from public.qz_responses where attempt_id = %L returning choice::text', a1)));
  out := out || ('4-8 응시자1 qz_my_answers에 correct_choice 글자(공개 전): ' || pg_temp.t(p1, format($s$select (public.qz_my_answers(%L)::text like '%%correct_choice%%')::text$s$, c)));
  out := out || ('4-9 DB의 응시자1 점수: ' || (select format('score=%s, is_late=%s, leave_count=%s', score, is_late, leave_count) from public.qz_attempts where id = a1));

  -- 5. 이탈 기록(리뷰 지적 3)
  out := out || ('5-1 응시자1이 제출한 뒤 자기 응시로 qz_record_leave: ' || pg_temp.t(p1, format('select public.qz_record_leave(%L)::text', a1)));
  r := pg_temp.t(p2, format('select public.qz_start_attempt(%L)::text', c)); a2 := substr(r, 4)::uuid;
  out := out || ('5-2 응시자1이 응시자2의 응시로 qz_record_leave: ' || pg_temp.t(p1, format('select public.qz_record_leave(%L)::text', a2)));
  out := out || ('5-3 응시자2 본인 qz_record_leave: ' || pg_temp.t(p2, format('select public.qz_record_leave(%L)::text', a2)));
  out := out || ('5-4 응시자2 직접 UPDATE leave_count = 0: ' || pg_temp.t(p2, format('update public.qz_attempts set leave_count = 0 where id = %L returning leave_count::text', a2)));
  out := out || ('5-5 응시자1 응시의 leave_count / 응시자2 응시의 leave_count: ' || (select string_agg(leave_count::text, ' / ' order by (id = a2)) from public.qz_attempts where id in (a1, a2)));
  r := pg_temp.t(p3, format('select public.qz_start_attempt(%L)::text', c)); a3 := substr(r, 4)::uuid;
  update public.qz_attempts set started_at = started_at - interval '400 seconds' where id = a3;
  out := out || ('5-6 응시자3, 시작 400초 뒤 미제출 상태에서 qz_record_leave: ' || pg_temp.t(p3, format('select public.qz_record_leave(%L)::text', a3)));
  out := out || ('5-7 응시자3 그 뒤 제출: ' || pg_temp.t(p3, format('select public.qz_submit_attempt(%L, %L)::text', a3, '[]')));

  raise exception E'RESULT(되돌림)\n%', array_to_string(out, E'\n');
end $$;

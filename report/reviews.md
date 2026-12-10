# 리뷰어 에이전트 지적과 처리(공고 3.3절 3번, PLAN 0장 6번)

지적을 받아들일지는 직접 실행한 결과로 정했다. 리뷰어는 코드만 읽었고, DB에 접속하지 않았다.

## S3 — security-reviewer (2026-12-10, 커밋 `53b99eb` 대상)

| # | 지적(리뷰어 판단 심각도) | 직접 확인 | 처리 |
|---|---|---|---|
| 1 | 배정 문항이 응시한 대회의 문항인지 DB가 묶지 않음(중간) | PGlite에서 재현: 시작 전 대회 문항이 응시자에게 보임 | **받아들임.** `003_attempt_question_integrity.sql`로 복합 FK 추가. 사례 3 |
| 2 | 채점용 계정 이메일이 시드 파일에 있음(낮음, 의심) | `grep -c haewoong150 "docs/기말 과제 공고 261126.md"` → `5` | **받지 않음.** 공고에 공개된 채점용 주소이고, 공고는 이미 저장소에 있다. 비밀번호는 파일에 없다 |
| 3 | 외부인에게 `qz_contests.setter_id`(uuid)가 보임(낮음) | 확인 안 함(조회 결과가 0행이라 볼 데이터 없음) | **받지 않음.** uuid는 비밀이 아니고 이름이나 이메일과 연결되지 않는다(`qz_profiles`는 외부인 권한 없음, S3 기록 3절 `HTTP 401`). 문항 정책이 `c.setter_id`를 참조하므로 `authenticated`의 열 권한도 필요하다 |
| 4 | TEST-PLAN 8.2절과 FK 동작이 다름(낮음, 문서) | `001_tables.sql`의 `qz_ai_calls.user_id … on delete cascade` 확인 | **받아들임.** 8.2절 문장을 고치고, 1번에 「지울 대회의 모든 응시」를 더함 |
| 5 | `is_late=true`이고 `score=NULL`, `submitted_at < started_at`이 허용됨(낮음) | PGlite에서 둘 다 「허용」으로 재현 | **받아들임.** 003에서 CHECK 고침. Supabase에서 ③ 거부 확인 |
| S4 | 새 함수 EXECUTE를 anon·authenticated에서도 회수, 출제자도 정답은 함수로만, 정리 삭제가 잠금 트리거에 걸리는지 | S4에서 실행해 확인할 것 | S4 완료 조건에 포함(PLAN S4 `routine_privileges` 확인, TEST-PLAN 8.2절 2번 주석) |

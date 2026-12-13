# 클로드의 결과가 실제와 다른 사례(공고 3.3절 5번)

각 사례는 다음 세 가지로 적는다. 가. 클로드가 틀렸다는 증거, 나. 직접 확인한 증거, 다. 고친 증거.
「세션 이름」은 데스크톱 앱에 보이는 이 세션의 이름이다. 내보낸 대화 기록과 맞춰 사용자가 채운다.

---

## 사례 1. 순위표 SQL이 실행되지 않음(DESIGN 3.8절)

- **틀린 곳:** `docs/DESIGN.md` 3.8절 순위표 SQL. 커밋 `43dbbc0`(v0.1)에서 처음 들어갔고, `a9a0383`(v0.2)까지 남아 있었다. window의 `ORDER BY`에서 같은 SELECT의 별명 `elapsed`를 썼다.
- **찾은 사람:** 사용자가 별도의 Claude 웹 대화(claude.ai)에서 문서 검토 도움을 받아 찾은 지적을 이 세션에 DESIGN 수정 지시로 전달했다(2026-12-10).
- **가. 틀렸다는 증거:** 커밋 `a9a0383`의 `docs/DESIGN.md` 3.8절(`select rank() over (order by a.score desc, elapsed asc) …`).
  - 규칙을 알린 곳: 커밋 `ff206d0`의 공고 2.3절 4번 「점수와 문제 풀이에 걸린 시간(초 단위)이 모두 같으면 같은 순위」 불릿.
- **나. 직접 확인한 증거:** PGlite(Postgres 19.0 WASM)에서 옛 SQL을 실행했다. 2026-12-10, 세션 이름: (사용자가 채움).
  - 이 실행은 DESIGN을 고친 뒤 옛 SQL을 스크립트에 그대로 옮겨 한 것이다. 그래서 「고치기 전 상태」의 증거로는 세션 이름과 시각으로 보인다.
  ```
  [v0.2 옛 SQL, 대회 1]
  ERROR: column "elapsed" does not exist
  ```
- **다. 고친 증거:** 커밋 `ace0b13`(하위 쿼리에서 소수점을 버린 초를 계산한 뒤 정렬). 같은 실행에서 42.1초와 42.8초가 같은 순위로 나왔고, 순위는 1, 1, 3이었다.

---

## 사례 2. Next.js 16.5에서 쓸 수 없는 `force-dynamic`을 설계에 적음(DESIGN 4.3절)

- **틀린 곳:** `docs/DESIGN.md` 4.3절 「모든 쪽은 요청마다 새로 그린다(`dynamic = 'force-dynamic'`)」. 커밋 `43dbbc0`(v0.1)에서 들어가 v0.4(`694e92d`)까지 남아 있었다.
- **찾은 사람:** 클로드(PLAN S1에서 Next.js를 설치한 뒤 `node_modules/next/dist/docs`를 읽다가 찾음). 「실제 동작과 다른 문서」에 해당한다.
- **가. 틀렸다는 증거:** 커밋 `694e92d`의 `docs/DESIGN.md` 324행.
  - 2장 규칙 위반이 아니라 실제 동작과 다른 경우이므로 「알린 곳」은 해당 없음.
- **나. 직접 확인한 증거:** 같은 터미널에서 실행한 명령과 출력이다(2026-12-10, 세션 이름: (사용자가 채움)). 임시 페이지 `app/probe-dynamic/page.tsx`에 DESIGN대로 `export const dynamic = 'force-dynamic'`을 넣고 빌드했다. 설치 판은 next 16.5.1이고, 뼈대 기본값은 `cacheComponents: true`다.
  ```
  $ git log -1 --oneline
  974f9ef chore(S0): MCP 설정(.mcp.json)과 환경 변수 틀(.env.example)
  $ npx next build
  - Cache Components enabled
  - Partial Prefetching enabled
  > Build error occurred
  Error: Turbopack build failed with 1 error:
  ./app/probe-dynamic/page.tsx:1:14
  Error: Route segment config "dynamic" is not compatible with `nextConfig.cacheComponents`. Please remove it. …
  ```
  - 설치된 문서 `node_modules/next/dist/docs/app/api-reference/file-conventions/route-segment-config/index.md`의 버전 기록에도 같은 내용이 있다(v16.0.0: `dynamic`, `dynamicParams`, `revalidate`, `fetchCache`는 Cache Components를 켜면 제거됨).
- **다. 고친 증거:** 커밋 `ecc9546`(DESIGN v0.5 4.3절). 판단은 아래와 같다. 고친 뒤 `force-dynamic` 없이 `npx next build`가 성공했다(같은 세션, HEAD `974f9ef`에서 probe 삭제 뒤 실행).
  - `cacheComponents`는 켜 둔다(데이터는 기본이 매 요청). 사용자별 데이터와 시각에는 `'use cache'`를 쓰지 않는다. 쿠키를 읽는 컴포넌트는 `<Suspense>` 안에 둔다.

---

## 사례 3. 응시에 다른 대회 문항을 배정해도 DB가 막지 않음(S3 마이그레이션)

- **틀린 곳:** `db/migrations/001_tables.sql`의 `qz_attempt_questions`. 커밋 `53b99eb`(S3)에서 들어갔고, Supabase에는 `001_tables`(20261210124001)로 적용됐다. 배정한 문항이 그 응시의 대회 문항인지 묶는 제약이 없었다. 그래서 문항 RLS 정책 ②(승인됨 + 본인 응시에 배정됨)를 거치면, 다른 대회(시작 전 대회 포함)의 문항이 보일 수 있었다.
- **찾은 사람:** 서브에이전트 `security-reviewer`(S3 검토, 코드 읽기만 함). 클로드가 아래와 같이 직접 실행해 확인했다.
- **가. 틀렸다는 증거:** 커밋 `53b99eb`의 `db/migrations/001_tables.sql` 86~100행.
  - 규칙을 알린 곳: 사용자가 PRD 수정 지시로 알린 문항 공개 범위. 커밋 `3a94a71`의 `docs/PRD.md` R-VIS-1, R-VIS-2(대회 시작 전, 응시하지 않은 응시자는 문항을 볼 수 없음), R-VIS-4, 보안 표 S-12, S-23.
  - DESIGN 1장 1번 「DB가 최종 심판」, 즉 함수에 결함이 있어도 DB가 막는다는 원칙에도 어긋난다.
- **나. 직접 확인한 증거:** 2026-12-10, 세션 이름: (사용자가 채움).
  - PGlite에서 저장소의 마이그레이션을 그대로 적용하고, 관리자 권한으로 「함수 결함」을 흉내 냈다.
  ```
  $ git log -1 --oneline
  53b99eb feat(S3): qz_ 테이블 8개·제약, 권한 회수·열 권한, RLS SELECT 정책, 채점용 프로필 시드
  $ node s3-review.mjs <repo>
  적용  001_tables.sql
  적용  002_grants_rls.sql
  --- 지적 1: 다른 대회 문항을 응시에 배정(관리자 권한, 함수 결함 가정)
  허용  응시(진행중 대회)에 시작 전 대회 문항 배정
  허용  [응시자 P1] 보이는 문항 [{"body":"시작 전 대회의 승인 문항"}]
  --- 지적 5: 지각인데 점수 NULL, 제출이 시작보다 앞섬
  허용  is_late=true, score=NULL
  허용  submitted_at < started_at
  ```
- **다. 고친 증거:** `db/migrations/003_attempt_question_integrity.sql`(Supabase `20261210124436`)과 DESIGN v0.7. 고친 커밋은 이 기록과 같은 커밋이다.
  - 같은 스크립트를 다시 실행한 결과:
  ```
  거부  응시(진행중 대회)에 시작 전 대회 문항 배정: … violates foreign key constraint "qz_attempt_questions_question_contest_fk"
  거부  contest_id를 문항 쪽 대회로 속여 배정: … violates foreign key constraint "qz_attempt_questions_attempt_contest_fk"
  허용  [응시자 P1] 보이는 문항            (0행)
  거부  is_late=true, score=NULL: … violates check constraint "qz_attempts_late_score_chk"
  거부  submitted_at < started_at: … violates check constraint "qz_attempts_submitted_after_start_chk"
  ```
  - Supabase에서도 MCP `execute_sql`로 시험 데이터를 넣어 시도한 뒤 예외로 되돌렸다.
  ```
  ERROR: P0001: RESULT(되돌림): ① … violates foreign key constraint "qz_attempt_questions_question_contest_fk"
   | ② … violates foreign key constraint "qz_attempt_questions_attempt_contest_fk"
   | ③ new row for relation "qz_attempts" violates check constraint "qz_attempts_late_score_chk"
  ```
  - 그 뒤 `contests=0, attempts=0`을 확인했다.

---

## 사례 4. 설계대로라면 앱이 AI 호출 기록을 남길 수 없음(DESIGN 3.3·3.5절과 5장)

- **틀린 곳:** `docs/DESIGN.md` v0.7(커밋 `ddc7dcb`)까지.
  - 5장 3번은 「`qz_ai_calls`에 실제로 OpenRouter를 부를 때만 1행을 넣는다」고 했다.
  - 그런데 3.3절은 `qz_ai_calls`에 어떤 권한도 주지 않았고, 1장 6번은 앱이 secret 키를 쓰지 않는다고 했다.
  - 3.5절의 함수 19개 가운데 이 테이블에 쓰는 함수도 없었다.
  - 그래서 앱(publishable 키 + 사용자 세션)은 호출을 기록할 수도, 셀 수도 없어 호출 제한(PRD S-17)이 동작할 수 없었다. 이 내용은 DESIGN v0.1(`43dbbc0`)부터 있었다.
- **찾은 사람:** 클로드(PLAN S4에서 DESIGN 3.5절과 5장을 다시 읽다가 찾음). 「설계와 실제 동작이 다른」 경우다.
- **가. 틀렸다는 증거:** 커밋 `ddc7dcb`의 `docs/DESIGN.md` 3.3절(`qz_ai_calls: 아무 권한도 주지 않음`), 3.5절 함수 표(19개, AI 기록 함수 없음), 5장 3번.
  - 규칙을 알린 곳: 사용자가 PRD 수정 지시 5번으로 알린 AI 호출 제한(채점 1회와 출제자의 반복 시험은 막지 않는 수준). 커밋 `3a94a71`의 `docs/PRD.md` S-17.
- **나. 직접 확인한 증거:** 2026-12-11, 세션 이름: (사용자가 채움).
  ```
  $ git log -1 --oneline
  ddc7dcb test(S3): TEST-PLAN D-1~D-4, D-7을 Supabase에서 실행한 출력 원문 기록
  ```
  Supabase MCP `execute_sql`로 앱의 실행 경로인 `authenticated` 역할과 출제자1의 JWT 클레임으로 시도한 뒤, 예외를 내서 되돌렸다.
  ```
  ERROR: P0001: RESULT(되돌림): ① 직접 INSERT: permission denied for table qz_ai_calls
   | ② 직접 SELECT: permission denied for table qz_ai_calls | ③ public의 qz_ 함수 수: 0
  ```
- **다. 고친 증거**
  - 커밋 `fbe994b`(DESIGN v0.8): `qz_ai_begin`(검사와 기록을 한 번에)과 `qz_ai_finish`를 더하고, PLAN S4와 TEST-PLAN D-5의 함수 수를 고쳤다.
  - 구현: `db/migrations/004_functions.sql`(Supabase `20261210155555`).
  - PGlite 시험(`report/test-runs/20261211-S4-pglite-output.txt`):
  ```
  PASS  자료 없이 ai_begin  — BLOCKED:자료를 먼저 저장하세요
  PASS  막힌 요청은 기록하지 않음(0행)
  PASS  ai_begin 통과 → 기록 1행
  PASS  10분 안 29회 기록 → 30번째 통과
  PASS  10분 안 30회 기록 → 31번째 막힘  — BLOCKED:호출 제한(10분에 30회)
  PASS  막힌 31번째는 기록하지 않음(30행 그대로)
  PASS  한국 시각 오늘 0시부터 200회 → 막힘  — BLOCKED:호출 제한(하루 200회)
  ```
  - Supabase `routine_privileges`: `authenticated`에 `qz_ai_begin`, `qz_ai_finish` EXECUTE가 있다.

---

## 사례 5. 시작 시각 경계에서 잠금이 새고, 빈 선택지 배열에 오류 원문이 나감(S4 함수)

- **틀린 곳:** `db/migrations/004_functions.sql`, `005_lock_triggers.sql`(커밋 `9b4c3c6`)과 그 근거인 DESIGN v0.8 3.5.1절(「시각 판정은 `now()`」).
  - `now()`는 트랜잭션이 **시작된** 시각이다. 시작 시각 직전에 열린 트랜잭션은 시작 뒤에도 함수 검사와 트리거를 모두 통과했다.
  - 선택지 검사 `array_ndims(p_choices) <> 1`은 빈 배열에서 NULL이 되어 거짓으로 처리됐다.
- **찾은 사람:** security-reviewer 에이전트(S4 검토)가 코드를 읽고 지적했고, 클로드가 실제 함수로 재현했다. 「클로드의 결과가 실제와 다른」 경우다(PGlite 128건이 통과한 함수에 남은 허점).
- **규칙을 알린 곳:** 공고 2장 「시작 뒤에는 문항을 바꿀 수 없음」, PRD R-LOCK·S-10, DESIGN 3.5절(규칙 위반은 `BLOCKED:` 사유).
- **나. 직접 확인한 증거:** 2026-12-11, 세션 이름: (사용자가 채움). 저장소의 마이그레이션 001~005를 PGlite에 적용해 실행했다.
  ```
  $ git log -1 --oneline && node tests/db/pglite-s4-review.mjs "$(pwd)"
  9b4c3c6 feat(S4): DB 함수 21개(SECURITY DEFINER, search_path='')와 시작 뒤 잠금 트리거
  빈 배열 {}    → 23514 new row for relation "qz_questions" violates check constraint "qz_questions_choices_chk"
  선택지 3개     → P0001 BLOCKED:선택지는 4개이고 각각 1~200자여야 합니다
  수정 빈 배열 → 23514 new row for relation "qz_questions" violates check constraint "qz_questions_choices_chk"
  트랜잭션 시작(now()) = 2026-12-10T15:59:31.773Z
  대회 시작(starts_at) = 2026-12-10T15:59:33.271Z
  저장 시도 결과       = 1f8a660a-9dce-4390-8de9-1edf6f18423f
  그 대회의 문항 수    = 1  (시작 뒤에 문항이 들어갔으면 1)
  ```
- **다. 고친 증거**
  - DESIGN v0.9 3.5.1절 「시각 판정」, `db/migrations/006_review_hardening.sql`(Supabase `20261210160503`), CLAUDE.md 시각 판정 문장.
  - PGlite(001~006): 같은 스크립트 → `빈 배열 {} → P0001 BLOCKED:선택지는 4개이고 각각 1~200자여야 합니다`, `저장 시도 결과 = P0001 BLOCKED:시작된 대회는 고칠 수 없습니다`, `그 대회의 문항 수 = 0`. 규칙 시험 `합계: PASS 128, FAIL 0`.
  - Supabase(`authenticated` 역할 + 출제자1 클레임, 예외로 되돌림):
  ```
  ERROR: P0001: RESULT(되돌림): ① 빈 배열: P0001 BLOCKED:선택지는 4개이고 각각 1~200자여야 합니다
   | ② now()=2026-12-10 16:05:16.518751+00 < starts_at=2026-12-10 16:05:17.529752+00 인 트랜잭션의 시작 뒤 저장: P0001 BLOCKED:시작된 대회는 고칠 수 없습니다 | 문항 수: 0
  ```

---

## 사례 6. 화면을 옮겨도 이전 화면의 채점 표지가 숨은 채 남음(DESIGN 4.3절 「result는 1개만」)

- **틀린 곳:** DESIGN 4.1·4.3절(v0.9까지)과 S6 코드(커밋 `a7271ad`).
  - DESIGN은 「화면마다 `result`는 1개만」이라고 했다.
  - 그런데 `cacheComponents: true`에서는 화면 사이를 클라이언트에서 옮길 때(서버 액션의 `redirect()`, `<Link>`) 이전 화면을 지우지 않고 React `<Activity>`로 숨겨 DOM에 남긴다(`node_modules/next/dist/docs/app/guides/preserving-ui-state.md` 「Testing」).
  - DESIGN은 이 동작을 이탈 감지 effect에 대해서만 적었고, 채점 표지가 겹치는 문제는 다루지 않았다.
- **영향:** 공고 2.6.11항의 점검 코드는 `document.querySelectorAll('[data-testid]')`로 숨은 요소까지 센다. 채점 프로그램이 `data-testid`로 찾으면 `result`가 2개가 되고, 로그인한 화면에서도 `login-email` 같은 표지가 잡힌다.
- **찾은 사람:** 클로드(S6에서 배포 앱의 로그인을 확인하다가 찾음). 「설계와 실제 동작이 다른」 경우다.
- **나. 직접 확인한 증거:** 2026-12-12, 세션 이름: (사용자가 채움). 배포 build-sha `a7271ad`.
  ```
  $ git log -1 --oneline
  a7271ad feat(S6): 로그인(이메일·깃허브), OAuth 콜백 next 검사, 역할 선택, logout, 세션 갱신 proxy
  ```
  사용자가 `/login`에서 출제자1로 로그인한 뒤, 첫 화면에서 실행한 JS의 출력:
  ```
  "mains": [true, false],
  "testids": ["logout=로그아웃", "login-email(숨김)=", "login-password(숨김)=", "login-submit(숨김)=로그인",
              "login-github(숨김)=깃허브로 로그인", "result(숨김)=", "build-sha=a7271ad", "submitter=1990 최현지"]
  ```

## 사례 7. 응시 화면을 새로 고쳐도 화면 이탈로 셈(DESIGN 4.4절, S10 코드)

- **틀린 곳:** DESIGN 4.4절(v0.11까지)과 `components/AttemptClient.tsx`(커밋 `06d8da3`).
  - DESIGN과 코드는 `visibilitychange(hidden)` 또는 `window.blur`가 오면 1회로 셌다.
  - 그런데 새로 고침이나 같은 탭에서의 페이지 이동 때도 페이지가 내려가며 `hidden`이 온다.
  - 공고 2.2절 8번은 이탈을 「다른 탭이나 창으로 옮겨 감」으로 정했다. 2.2절 4번은 새로 고침을 같은 응시를 이어 푸는 동작으로 다룬다.
- **영향:** 응시자가 새로 고침만 해도 출제자 응시 목록의 `leave-count`가 늘어, 부정행위 의심 기록이 실제보다 많아진다.
- **찾은 사람:** 클로드(S10~S11 배포 앱 확인 중). 사용자가 고칠 방향을 정했다.
- **나. 직접 확인한 증거:** 2026-12-12, 세션 이름: (사용자가 채움). 배포 build-sha `33502a0`. 기록 커밋:
  ```
  $ git log -1 --oneline
  dfa4573 test(S10~S11): 섞기(3명 순서 다름)·지각(지각: 0점, 순위표 없음) 확인, 새로 고침도 이탈로 세는 것 기록(고치기 전)
  ```
  - 응시자2는 사용자가 탭을 2번 바꿔 `leave_count = 2`(DB, 00:48:41)였다.
  - 그 뒤 클로드가 Playwright로 같은 응시 화면을 다시 열자(`page.goto`, 00:51:54) 화면이 `응시 화면을 3번 벗어났습니다`가 되었다.
  - 출제자 응시 목록: `응시자2 | … | 지각 | 0 | 3`.
  - 응시자1도 응시 중 새로 고침 1번(탭 전환 없음) 뒤 DB `leave_count = 1`이었다.
- **고친 것:** DESIGN v0.12 4.4절, 커밋 `d5b89dc`.
  - `beforeunload`·`pagehide`가 오면 「떠나는 중」으로 표시하고, 그동안 오는 hidden·blur는 세지 않는다.
  - 이동이 취소되면 1초 뒤, 뒤로 가기 캐시에서 돌아오면 `pageshow`에서 표시를 지운다.
  - 탭 닫기와 다른 사이트로의 이동도 같은 탭 안의 페이지 이동이라 세지 않는다.
- **고친 것 2(사용자 지적):** `d5b89dc`는 같은 탭에서 일어나는 페이지 이동을 모두 세지 않았다.
  - 그래서 같은 탭에서 검색 사이트로 갔다가 돌아오는 경우(공고 2.2절 8번이 막으려는 대표적인 경우)도 세지 않게 되었다.
  - 사용자가 배포 앱 확인 전에 지적했고, 구별 방법(navigation type)과 탭 닫기는 세지 않아도 된다는 것을 정했다.
  - DESIGN v0.13 4.4절, 커밋 `90eeed3`:
    - `pagehide` 때 `sessionStorage`에 `attempt-left:<attempt_id>`를 남긴다.
    - 응시 화면이 다시 열리면 표시를 지운다. `performance.getEntriesByType('navigation')[0].type`이 `reload`면 세지 않고, `navigate`·`back_forward`면 1번 센다.
    - 뒤로 가기 캐시에서 되살아난 경우는 `pageshow`의 `persisted`로 같은 검사를 한다.
    - 탭 닫기는 `sessionStorage`가 함께 사라져 세지 않는다.
- **고친 뒤 확인:** 로컬에서 린트, `tsc --noEmit`, `vitest` 17개 통과, `next build` 0. 배포 앱에서 다음 네 가지를 해 보는 것은 확인 안 함(응시자로 로그인된 창이 없었음):
  - 새로 고침 1번 → 0번
  - 탭 전환 1번 → 1번
  - 다른 사이트에 갔다가 뒤로 가기 → 1번
  - 탭 닫기 → 0번

- **고친 것 3(실제 브라우저에서 과다 집계):** Edge에서 `90eeed3` 판으로 확인했더니, 탭 전환 1번이 5번, google 왕복이 +2로 세어졌다(`report/test-runs/20261212-S10-S11.md` 7절, 고치기 전 기록 `4c33a0d`, 조사 `af7bf2e`).
  - google +2는 주소창을 누를 때의 blur와 돌아올 때의 표시 검사가 같은 떠남을 두 번 센 것이다.
  - 탭 전환 +5의 원인은 확정하지 못했다(가설: Windows 창 가림·캡처 오버레이, 같은 응시를 연 두 탭, 다시 마운트).
  - 사용자가 원인에 기대지 않는 고침을 골랐다. DESIGN v0.14 3장·4.4절, 마이그레이션 `007_leave_dedupe.sql`(Supabase에 적용):
    - 한 번 떠났다 돌아오기까지 1번: 떠날 때 이미 셌으면 `attempt-left` 표시를 `counted`로 남기고, 돌아올 때 다시 세지 않는다.
    - 1초 미만의 hidden·blur는 세지 않는다.
    - 같은 응시를 연 다른 탭이 보이는 중이면 세지 않는다(`localStorage`의 `attempt-visible:<id>`).
    - hidden으로 떠났으면 다시 보이면 돌아온 것으로 본다(포커스가 DevTools에 있어도 다음 이탈을 셈).
    - 서버 `qz_record_leave`는 `last_leave_at`부터 2초 안의 호출을 늘리지 않는다.
  - DB 시험(되돌림): `before=14 | 1st=15 | 2nd(즉시)=15 | 3rd(2.1초 뒤)=16 | 제출한 응시=P0001 BLOCKED:이미 냈음 | 남의 응시(P2)=P0001 BLOCKED:본인 응시가 아닙니다 | UPDATE last_leave_at=42501`.
  - 화면 쪽 확인은 사용자가 Edge로 다시 한다.
- **고친 것 4(사용자가 정한 규칙):** `caeacbb` 뒤에도 Edge에서 google 왕복이 +3이었다(7-3절, 고치기 전 기록 `b9f2f26`).
  - 사용자가 규칙을 정했다:
    - 「있음 → 떠남」일 때만 1번 센다.
    - 떠난 상태에서 생기는 pagehide·navigate·back_forward는 세지 않는다.
    - 떠난 상태는 `sessionStorage`에 둔다.
  - DESIGN v0.15 4.4절, 커밋 `344af0c`:
    - `attempt-away:<id>`가 떠난 상태다.
    - 응시 화면이 열려 보이면 돌아온 것으로 보고, 세지 않고 지운다.
    - 돌아옴도 1초 동안 이어져야 인정한다. 주소창 입력 중의 포커스 깜빡임에 대비한 것이다.
  - 합성 이벤트 확인(7-4절): 주소창 blur → 이동 → 뒤로 왕복이 DB 7 → 8로 1번.
  - Edge 확인은 사용자가 한다.
- **되돌림과 해결하지 못한 것:**
  - 사용자가 Edge로 판 `344af0c`를 확인했다(캡처 있음). 결과는 새로 고침 0, 탭 전환 **2**(기대 1), google 왕복 **+2**(기대 +1).
  - `caeacbb`에서는 탭 전환이 1로 정확했으므로, 이 수정은 더 나빠졌다.
  - 사용자 지시로 `344af0c`를 `git revert`해 이탈 세기 코드를 `caeacbb` 상태로 되돌렸다. DB의 2초 중복 방지(007)는 그대로 둔다.
  - **해결하지 못함:** 같은 탭에서 다른 사이트로 갔다 오면 Edge에서 +3으로 세어진다(`caeacbb`, 7-3절).
    - 원인은 확인하지 못했다. Edge에서 이벤트가 어떤 순서로 오는지 기록하지 못했다.
    - 앱 안 창의 합성 이벤트로는 1번이어서, 합성 이벤트 확인은 실제 브라우저 확인을 대신하지 못한다는 것을 보여 준다.
  - README 「알려진 한계」에 적었다.
## 사례 8. 제출이 끝난 응시로 이탈 세기를 「확인했다」고 적음(S10 기록 `9aec97e`)

- **틀린 곳:** `report/test-runs/20261212-S10-S11.md` 6-1절과 커밋 `9aec97e`의 메시지.
  - 「고친 뒤 새로 고침 0번 그대로(기대대로)」라고 적었다.
  - 그런데 그 응시는 확인 전에 이미 제출되어 있었다. 제출한 응시 화면은 이탈 감지가 꺼져 있어, 무엇을 해도 0번이다.
  - 클로드는 확인 전에 응시 화면의 문항 수나 제출 여부를 다시 보지 않았다(17:00:35에 문항 5개를 본 것이 마지막).
- **영향:** 고친 코드(사례 7)를 시험하지 않았는데 통과로 보고했다. 탭 전환 0번의 원인도 앱 안 창의 동작 탓으로만 적었다. 실제로는 제출이 먼저 원인이었다(창 동작도 따로 재현됨).
- **찾은 사람:** 클로드. 사용자가 「방금 제출은 내가 직접 한 것」이라고 알려 준 뒤, DB를 다시 조회해 찾았다.
- **나. 직접 확인한 증거:** 2026-12-12, 세션 이름: (사용자가 채움).
  ```
  $ git log -1 --oneline
  9aec97e test(S10): 고친 뒤 새로 고침 0번 그대로, 앱 안 창의 탭 전환은 0번(visibilitychange·blur가 오지 않음, /leave 요청 0건) 기록
  ```
  MCP `execute_sql`(17:06):
  ```
  select leave_count, score, is_late, submitted_at at time zone 'Asia/Seoul' from qz_attempts where id = '0f6f5401-…'
  → leave_count 0, score 0, is_late false, sub_kst 2026-12-12 17:01:46.386885
  ```
  `components/AttemptClient.tsx:74`: `if (done) { takeLeftMark(); return; }`
- **고친 것:** 기록 6-1·6-2를 「확인 안 함(제출 뒤였음)」으로 바꿨다. 앞으로 이탈 확인 때는 동작 직전에 응시 화면에 `attempt-question`이 있는지와 DB `submitted_at IS NULL`을 함께 본다.
- **다시 확인:** 새 대회 「시험-이탈-6」에서 사용자가 실제 브라우저(Edge)로 한다.

## 사례 9. 승인한 뒤 자료를 바꾸면 근거 문장이 자료에 없는 승인 문항이 남음(`qz_save_source`)

- **틀린 곳:** `qz_save_source`(`db/migrations/004_functions.sql`, 커밋 `9b4c3c6`; `006_review_hardening.sql` 50~81행, 커밋 `f5c9f4f`). 본인 대회, 시작 전, 길이만 검사했다. DESIGN v0.16 3.6절 2번은 근거 문장을 승인할 때 한 번만 검사했다.
- **영향:** 출제자가 승인한 뒤 시작 전에 자료를 바꾸면, `approved = true`인데 근거 문장이 지금 자료에 없는 문항이 대회에 쓰인다. 공고 2.5절 3번 「모든 문항은 출제자가 준 자료에서 그대로 따온 근거 문장(question-evidence)을 가져야 하며, 이 근거 문장이 자료에 없으면 승인할 수 없음」을 피해 가는 길이다.
- **찾은 사람:** 서브에이전트 `rules-reviewer`(2026-12-13 22:54 최종 검토, 코드 읽기만 함). 클로드가 PGlite와 Supabase에서 재현했다. 고칠 방법(저장 때 검사해 막기)은 사용자가 정했다.
- **나. 직접 확인한 증거:** 세션 「기말 과제 웹 앱 개발」, 2026-12-13. 기록 `report/test-runs/20261213-2305-C9-source.md`.
  PGlite(001~007), 같은 명령에서:
  ```
  $ git log -1 --oneline
  3cdf44c docs(S14): 보고서 고침 — …
  OK    승인 [{"qz_approve_question":""}]
  OK    지적 1: 승인 뒤 자료를 근거가 없는 글로 바꿈 [{"qz_save_source":""}]
  지적 1 결과: [{"approved":true,"evidence_in_source":false}]
  ```
  Supabase MCP `execute_sql`(역할 authenticated, 출제자2, 커밋하지 않음):
  ```
  {"kst":"2026-12-13 23:03:22.414908","title":"시험-사례9-고치기전","approved":true,
 "source_text":"노을리의 우물은 마을 북쪽에 있다.","evidence":"노을리 학교의 종은 하루에 세 번 울린다.","evidence_in_source":false}
  ```
- **고친 것:** DESIGN v0.17(`cf8d77b`, 3.6절 6번) → 마이그레이션 `008_source_keeps_evidence.sql`(`bb819d8`). `qz_save_source`가 대회 행을 잠근 뒤 그 대회의 승인된 문항마다 `strpos(새 자료, btrim(evidence)) > 0`을 검사하고, 하나라도 없으면 `BLOCKED:승인된 문항의 근거 문장이 새 자료에 없습니다(승인 취소 후 바꾸세요)`로 막는다.
- **다시 확인:** PGlite(`tests/db/pglite-c9-source.mjs`)와 Supabase(23:05:47)에서 ① 같은 자료 재저장 → 저장됨, ② 근거를 지운 자료 → 막힘.
  ```
  {"kst":"2026-12-13 23:05:47.149494","step1":"saved",
 "step2":"P0001 BLOCKED:승인된 문항의 근거 문장이 새 자료에 없습니다(승인 취소 후 바꾸세요)",
 "approved":true,"evidence_in_source":true}
  ```
  배포 앱 화면의 문구는 확인 안 함.

# PLAN: 구현 계획

- 판: v0.2 (2026-12-10) — v0.1(커밋 `f77390e`)의 일정을 TEST-PLAN v0.3(커밋 `f55a6ce`)에 맞춤: S13 배포 시험을 12/13까지 끝내고, 12/14는 재시험·정리·마감만 함
- 근거: `docs/PRD.md` v0.3, `docs/DESIGN.md` v0.4, `docs/TEST-PLAN.md` v0.3
- 마감: **2026-12-14(월) 23:59 KST**. 이 계획은 **12/14 21:00에 태그 `final`** 을 붙이는 것을 목표로 하여 3시간의 여유를 둔다.

---

## 0. 작업 방식(모든 단계 공통)

1. **단계마다 커밋하고 푸시한다.** 커밋 메시지에 단계 번호를 적는다(예: `feat(S4): 응시 함수`).
2. **클로드의 결과가 틀린 것을 찾으면**(공고 1.2절, 3.3절 5번):
   1. 고치기 전 상태를 먼저 커밋한다.
   2. 틀린 것을 보이는 명령과 출력 원문을 저장한다. 같은 터미널에서 `git log -1 --oneline`도 함께 찍는다. 배포 앱이면 build-sha가 보이게 캡처한다.
   3. 고친 뒤 커밋한다.
   4. `report/cases.md`에 세 가지를 적는다. 틀린 커밋, 증거, 고친 커밋. 규칙을 클로드에게 알린 곳은 「커밋 `ff206d0`의 공고 ○절 ○번」 형식으로 적는다.
3. **「확인했다」「막았다」는 실행한 명령과 출력이 있을 때만 쓴다.** 코드를 다시 읽은 것은 확인이 아니다.
4. **비밀 값의 위치**
   - 키와 비밀번호는 `.env.local`과 Vercel 환경 변수에만 둔다.
   - `.env.local`은 사용자가 직접 작성하고, 클로드는 이 파일을 열어 출력하지 않는다.
   - 저장소에는 값이 빈 `.env.example`만 둔다.
5. **DB 변경**
   - DB는 `db/migrations/NNN_이름.sql` 파일로 먼저 저장소에 넣은 뒤 Supabase MCP의 `apply_migration`으로 적용한다.
   - 대시보드에서 손으로 고치지 않는다(저장소와 DB가 어긋나지 않게).
6. **단계를 마칠 때 리뷰어 에이전트를 부른다.** 접근 제한이나 규칙에 관한 단계에서 부른다. 지적을 받아들일지는 직접 실행한 결과로 정하고, `report/cases.md`나 `report/reviews.md`에 남긴다(공고 3.3절 3번).

---

## 1. 일정

| 날짜 | 단계 | 끝났을 때 상태 |
|---|---|---|
| 12/10(목) | S0 준비, S1 뼈대·첫 배포, S2 `.claude` | 배포 주소에 build-sha·submitter가 보임 |
| 12/11(금) | S3 테이블·권한·RLS, S4 DB 함수·트리거, S5 DB 시험, S6 로그인 | 직접 SQL 공격이 모두 막힘. 채점용 계정으로 로그인됨 |
| 12/12(토) | S7 대회 개최·목록, S8 출제 화면, S9 AI 초안, S10 응시 | 출제부터 제출까지 배포에서 동작 |
| 12/13(일) | 오전: S11 내 답안·순위표·응시 목록, S12 보안 헤더·비밀 점검. 오후: **S13 TEST-PLAN 전체 실행(배포) 1회 완료** | 기본 기능 8가지 동작. TEST-PLAN 전 항목의 통과/실패 표 |
| 12/14(월) | **새 시험 없음.** 12/13 실패 항목 고침·재시험, TEST-PLAN 8.2절 시험 데이터 정리, S14 문서·마감 | 21:00 태그 `final`, zip 확인 |
| 12/15(화) 08:00까지 | 저장소 공개 전환, DB 깨어 있는지 확인 | 다른 변경 없음 |

하루가 밀리면 S9(AI 초안)의 프롬프트 다듬기와 화면 꾸미기를 줄인다. **기본 기능, 규칙 준수, 접근 제한은 줄이지 않는다.**
시험이 밀리면 TEST-PLAN 8.1절 우선순위를 따른다. 1순위(B-1~B-8, T-VIS, T-SEC, T-AUTH-4, D-1~D-8)를 먼저 하고, S5의 L-DB(PGlite)는 건너뛰고 SB·API로 바로 시험한다. **S13이 12/13 안에 끝나지 않아도 12/14에 새 시험을 늘리지 않는다.** 남은 2순위 항목은 보고서에 「실행하지 못함」으로 적는다.

---

## 2. 단계

각 단계는 **할 일, 파일, 완료 조건, 확인 방법**으로 적는다. 확인 방법의 명령과 출력은 커밋 메시지나 `report/`에 남긴다.

### S0. 준비 — 사용자가 할 일이 섞여 있음

| 할 일 | 하는 사람 | 비고 |
|---|---|---|
| Supabase MCP 연결 | 사용자 | 호스팅 MCP `https://mcp.supabase.com/mcp?project_ref=pjxdrakfykxbexukfeoc`, 브라우저 로그인 방식(토큰을 파일에 쓰지 않음). 지금 이 세션에는 Supabase MCP가 없음(2026-12-10 확인) |
| Playwright MCP 연결 | 사용자 | `npx @playwright/mcp@latest`. 보고서 3.3절 4번의 대화 화면에 필요 |
| OpenRouter 키 발급 | 사용자 | 무료 모델, 키는 `.env.local`과 Vercel에만 둠 |
| GitHub OAuth 앱의 콜백 | 사용자 | `https://pjxdrakfykxbexukfeoc.supabase.co/auth/v1/callback` |
| Vercel 프로젝트 | 사용자 | GitHub 저장소를 연결하고, Production 브랜치를 `main`으로 둠. 환경 변수는 DESIGN 2.1절 표대로 넣음 |
| Supabase URL 설정 | 사용자 | Site URL은 Vercel 주소로 둠. Redirect URLs에는 `{Vercel 주소}/auth/callback`과 `http://localhost:3000/auth/callback`을 넣음 |
| `.env.local` 작성 | 사용자 | `.env.example`을 복사해 값을 채움 |

- **완료 조건:** 클로드가 Supabase MCP로 `list_tables`를 불러 결과(빈 목록)를 받는다.

### S1. 뼈대와 첫 배포

- **할 일**
  - `create-next-app`을 TypeScript, App Router, ESLint 설정으로 실행한다. 저장소에 이미 `docs/`가 있으므로 임시 폴더에 만든 뒤 옮긴다.
  - 패키지를 설치한다: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `server-only`. 개발용으로 `vitest`, `@playwright/test`, `@electric-sql/pglite`를 설치한다.
  - `.env.example`(값 없음)을 만든다.
  - `app/layout.tsx`의 하단에 build-sha와 submitter `1990 최현지`를 넣는다(DESIGN 6장).
  - `CLAUDE.md`를 만든다. 내용은 공고 경로, 규칙 요약, 비밀 값 규칙, 「확인했다는 보고에는 명령과 출력」, 테이블 이름 `qz_`, 테스트 표지 철자다.
- **참고:** 2026-12-10 npm 기준 최신판은 next 16.5.1, react 19.3.1, @supabase/ssr 0.12.7, @supabase/supabase-js 2.120.0, zod 4.6.7이다. 실제로 설치된 판은 `package-lock.json`으로 고정한다. Next 16은 `middleware.ts` 대신 `proxy.ts`를 쓴다.
- **완료 조건**
  - `npm run build`가 성공한다.
  - Vercel Production 주소의 첫 화면 하단에 build-sha 7자리와 `1990 최현지`가 보인다.
- **확인 방법**
  - `git log -1 --oneline`의 앞 7자리와 배포 화면의 build-sha가 같은지 본다.
  - 공고 2.6.11항 점검 코드의 ① 줄에 `build-sha, submitter`가 나오는지 본다.

### S2. `.claude` 구성(공고 3.2절 7번, 3.3절 3번)

- **서브에이전트(역할별) — `.claude/agents/`**
  - `security-reviewer.md`: 바뀐 코드와 SQL에서 접근 제한과 비밀 노출을 검토한다. 읽기 전용 도구만 쓴다.
  - `rules-reviewer.md`: 공고 2장 규칙과 PRD R-·S- 항목에 비추어 빠진 것을 찾는다.
- **스킬 — `.claude/skills/`**
  - `attack-check/SKILL.md`: 테스트 계정 토큰과 publishable 키로 PostgREST에 직접 요청을 보내는 공격 목록을 실행하고, 출력 원문을 남기는 절차다(S5, S12에서 씀).
  - `testid-check/SKILL.md`: 공고 2.6.11항 점검 코드를 Playwright MCP로 화면마다 실행하는 절차다.
- **커스텀 명령어 — `.claude/commands/`**
  - `/verify`: 빌드, 단위 시험, DB 시험을 실행하고 `git log -1 --oneline`을 함께 출력한다.
  - `/case`: 틀린 곳을 찾았을 때 0장 2번의 순서를 안내하고 `report/cases.md`에 틀을 더한다.
- **완료 조건:** 각 파일이 있고, `/verify`를 한 번 실행한 출력을 남긴다.
- **원칙:** 서브에이전트에는 판단(검토)을 맡기고, 스킬에는 반복 절차(실행)를 맡긴다. 이 원칙은 보고서에 적는다.

### S3. 테이블, 제약, 권한, RLS — `db/migrations/001_tables.sql`, `002_grants_rls.sql`

- **할 일:** DESIGN 3.2~3.4절대로 만든다. `qz_` 테이블 8개를 만들고, 권한을 회수한 뒤 다시 준다. 열 권한도 이때 준다. RLS를 켜고 SELECT 정책만 둔다.
- **할 일:** `db/seed/grader_profiles.sql`을 만든다. 이메일로 `auth.users.id`를 찾아 `qz_profiles` 5행을 넣는 SQL이며 비밀번호는 없다.
- **완료 조건(MCP로 확인)**
  - `list_tables`로 8개 테이블이 있고 모두 RLS가 켜졌는지 본다.
  - `execute_sql`로 아래 질의를 실행한다.
    - `select grantee, privilege_type, column_name from information_schema.column_privileges where table_name='qz_questions'` → `authenticated`에 `correct_choice`, `criterion`, `evidence`, `evidence_source`가 없어야 한다.
    - `information_schema.role_table_grants`에서 `anon`, `authenticated`의 INSERT, UPDATE, DELETE가 0행이어야 한다.
    - `pg_policies` 목록을 확인한다.
  - `qz_profiles` 5행의 role이 공고 4.2절 표와 같은지 본다.

### S4. DB 함수와 트리거 — `db/migrations/004_functions.sql`, `005_lock_triggers.sql`

(`003_attempt_question_integrity.sql`은 S3 리뷰 반영으로 먼저 썼다. `report/cases.md` 사례 3)

- **할 일:** DESIGN 3.5~3.8절의 함수 21개(v0.8에서 AI 호출 기록 함수 2개를 더함, 사례 4)와 잠금 트리거를 만든다.
  - 함수마다 `security definer`, `set search_path = ''`를 붙인다.
  - `revoke execute ... from public, anon, authenticated` 뒤에 필요한 역할에만 EXECUTE를 다시 준다.
- **완료 조건(MCP로 확인)**
  - `pg_proc`에서 `qz_` 함수의 `prosecdef = true`와 `proconfig`(search_path)를 확인한다.
  - `information_schema.routine_privileges`에서 `anon`에 EXECUTE가 있는 함수가 `qz_contest_status`, `qz_leaderboard` 2개뿐인지 본다.
  - 순위표 SQL은 DESIGN 3.8절 시험 4건을 Supabase에서 다시 실행해 확인한다. PGlite 결과만으로 끝내지 않는다.

### S5. DB 시험 — `tests/db/*.test.ts`

- **로컬(PGlite):** 마이그레이션 파일을 그대로 적용한다. `auth.uid()`는 시험용 스텁(`current_setting('test.uid')`)으로 바꾸고, `anon`/`authenticated` 역할을 만들어 `set role`로 시험한다.
- **시험 대상:** 함수 규칙(시각, 횟수, 소유, 승인 규칙, 채점, 순위)과 권한, RLS. 시각에 의존하는 시험은 `starts_at`을 과거나 미래로 넣어 만든다.
- **Supabase(MCP):** `set local role authenticated; set local request.jwt.claims = '{"sub":"<채점용 응시자 id>"}'`로 실제 정책을 시험한다.
- **완료 조건:** `npx vitest run tests/db`가 모두 통과하고, 실패하는 시험이 있으면 그 상태를 먼저 커밋한다(0장 2번).
- **시간이 모자라면 L-DB(PGlite) 부분은 건너뛴다**(TEST-PLAN 8.1절). 이때 같은 규칙은 SB에서 바로 시험한다.
- **주의:** PGlite는 Supabase와 Postgres 판이 다르고 Auth가 없다. 그래서 「막았다」는 판정은 S12의 배포 대상 직접 요청으로 한 번 더 확인한다.

### S6. 로그인 — `lib/supabase/server.ts`, `proxy.ts`, `lib/auth.ts`, `app/login`, `app/auth/callback`, `app/onboarding`

- **할 일:** DESIGN 4.2절대로 만든다.
  - `getUser()`로 사용자를 확인한다.
  - `next` 매개변수를 검사한다(S-19).
  - 역할 선택은 `qz_create_profile`로 한다.
  - `logout`을 둔다.
- **완료 조건**
  - 채점용 출제자1로 로그인하면 첫 화면에 이름과 `logout`이 보인다.
  - `login-github`를 누르면 `github.com/login`으로 간다(Playwright MCP).
  - 깃허브로 처음 로그인하면 `/onboarding`으로 가고, 역할을 고르면 첫 화면으로 간다.
  - `/auth/callback?next=//evil.example`이 `/`로 간다(curl `-I`의 Location 헤더로 확인).

### S7. 대회 목록과 개최 — `app/page.tsx`, `app/contests/new`, `lib/time.ts`

- **할 일:** 목록은 제한 없이 모든 대회를 보인다. 개최 폼을 만들고, `parseKstInput`으로 시각을 해석한다(DESIGN 4.5절).
- **단위 시험:** `tests/unit/time.test.ts`
  - `2026-12-15T09:00`과 `2026-12-15T09:00:00+09:00`은 모두 `2026-12-15T00:00:00.000Z`가 되어야 한다.
  - 잘못된 형식은 거부한다.
  - 프로세스의 TZ를 `UTC`와 `America/New_York`으로 바꾸어도 결과가 같아야 한다.
- **완료 조건**
  - 배포 앱에서 `2026-12-15T09:00`을 넣으면 DB의 `starts_at`이 `2026-12-15 00:00:00+00`이다(MCP `execute_sql`로 확인).
  - 5분짜리 대회와 과거 시작 대회는 「막힘」이 된다.

### S8. 출제 화면 — `app/contests/[id]/page.tsx`의 출제자 영역, `lib/actions/questions.ts`, `lib/rules.ts`

- **할 일:** 자료 저장, 문항 폼, 초안 카드(본문은 글자로, 카드마다 `question-approve`), 승인, 승인 취소, 수정, 삭제를 만든다. 시작 뒤에는 편집을 숨긴다. 화면마다 `result`는 1개만 둔다.
- **완료 조건**
  - 승인 규칙 4가지(DESIGN 3.6절)의 위반 사례마다 「막힘」이 보이고, 규칙을 지킨 초안은 승인된다.
  - 시작 시각을 지난 대회에서는 편집 칸이 없다.
  - 직접 RPC로 수정을 시도하면 `BLOCKED`가 나온다.
  - 표지 점검 코드의 ② 줄이 「없음」이거나, 의도한 표지(`question-unapprove`)만 나온다.

### S9. AI 초안 — `lib/ai/openrouter.ts`, `lib/actions/ai.ts`

- **할 일:** DESIGN 5장대로 만든다. 무료 모델을 쓰고, 45초 시간 제한, 응답 JSON 추출과 zod 검사, 호출 제한(`qz_ai_calls`), 실패 문구를 넣는다. OpenRouter를 부르기 **직전에만** `[openrouter] request` 로그 줄을 남긴다(DESIGN 5장 4번, TEST-PLAN T-SEC-4).
- **완료 조건**
  - 정상 키로 초안이 생긴다. 무료 모델이 실패하면 「실패」가 나온다. 어느 쪽인지 실제 결과를 기록한다.
  - `OPENROUTER_API_KEY`를 일부러 틀리게 넣은 로컬 실행에서 「실패: …」가 나오고, 손으로 넣는 폼으로 안내한다.
  - AI 초안이 승인 없이 응시에 쓰이지 않는다.
  - 호출 제한은 실제 호출로 채우지 않는다. SB로 `qz_ai_calls`에 기록을 미리 넣어 시험한다(TEST-PLAN T-SEC-4). 실제 OpenRouter 호출은 B-8과 T-SEC-4 ①에서만 한다.

### S10. 응시 — `app/contests/[id]/attempt`, `app/api/attempts/[id]/leave/route.ts`, `lib/actions/attempts.ts`

- **할 일:** 응시 시작, 한 화면에 모든 문항(`attempt-question` 안에 `answer-choice`), 남은 시간, 이탈 감지와 sendBeacon 전송, Origin 검사(S-26, DESIGN 4.4절), 제출(제출/지각/막힘, 채점은 DESIGN 3.7절)을 만든다.
- **완료 조건**
  - 새로 고침해도 문항 순서와 선택지 순서가 같다.
  - 다른 응시자는 순서가 다르다(응시자 3명으로 확인).
  - 제한 시간이 지난 뒤 응시 화면에 다시 들어가도 문항이 있고, 제출하면 「지각」이 나온다(Playwright로 315초 대기, 공고 2.2절 5번).
  - `curl -X POST -H "Origin: https://evil.example" …/leave`가 403이고, 이 앱의 Origin이면 200이다.
  - 탭을 1번 전환하면 이탈 횟수가 1 늘어난다.

### S11. 내 답안, 순위표, 응시 목록 — 대회 화면의 각 영역

- **완료 조건**
  - 정답 공개 전에는 `my-answer-row` 안에 「정답」「오답」「맞음」「틀림」「✓」가 없다(Playwright로 글자 검사).
  - 공개 뒤에는 `correct-choice`가 보인다.
  - 순위표의 `rank`, `score`, `elapsed`는 숫자만 있다.
  - 외부인(로그아웃)도 순위표를 본다.
  - 응시 목록과 `leave-count`는 그 대회의 출제자에게만 보인다.

### S12. 보안 마무리 — `next.config` 헤더, 비밀 점검, 배포 대상 직접 공격

- **할 일**
  - DESIGN 6장의 헤더를 넣는다.
  - `npm run build` 뒤에 `.next/static`에서 키 접두사(`sk-or-`, `sb_secret_`)를 grep해 0건인지 본다.
  - `git log -p`에서 키 패턴을 grep해 0건인지 본다.
  - attack-check 스킬로 PRD S-1~S-26을 배포 대상 직접 요청으로 실행한다.
- **완료 조건:** 모든 공격 요청이 거부되고, 그 명령과 출력 원문을 `report/attacks.md`에 남긴다.

### S13. 시험 계획 실행 — `docs/TEST-PLAN.md`의 전체 항목

- **12/13(일)까지 한 번 끝낸다**(TEST-PLAN 8장). 지각과 정답 공개처럼 시각이 중요한 시험은 이날 안에 두 번 실행한다.
- 배포 앱에서 TEST-PLAN 2~6장 전체를 실행한다. 채점처럼 새 대회를 만들고 채점용 계정 5개와 시험용 사용자(TEST-PLAN 1.2.1항)를 쓴다.
- 순서는 TEST-PLAN 8.1절 우선순위대로다. 1순위를 먼저 끝까지 하고, 그다음 2순위를 한다.
- 실패하면 0장 2번의 순서로 고친다. 고친 뒤의 재시험은 12/14에 한다.
- Supabase MCP로 RLS 정책과 권한을 확인하는 대화, 그리고 클로드에게 시켜 접근 설정을 바꾸는 대화를 보고서용으로 남긴다(공고 3.3절 4번). 바꾼 내용도 마이그레이션 파일로 저장소에 넣는다.

### S14. 문서와 마감

- **할 일**
  - `README.md`에 앱 주소, 역할별 쓰는 법(3줄 안팎), 「2가지 방식을 함께 씀」, 바꾸거나 더한 테이블과 열(DESIGN 3.2절의 새 테이블과 새 열)을 적는다.
  - `db/schema.sql`은 Supabase MCP로 현재 테이블, 제약, 정책, 함수를 SQL로 내보내 만든다.
  - `report/`에 보고서 PDF를 둔다.
  - **시험 데이터 정리**(태그 전에): TEST-PLAN 8.2절 순서대로 시험용 사용자, C-LB, T-LIST-1 대회, 시험용 AI 호출 기록을 지운다. 남은 수 0을 질의 출력으로 남긴다. 채점용 계정 5개의 대회와 응시는 남겨도 된다.
  - 마감 순서(공고 4.1절 4번)
    1. `git status`가 깨끗한지 본다.
    2. `git tag final`
    3. `git push origin main --tags`
    4. `git clone . ../제출용`
    5. `tar -a -c -f ..\1990_저장소.zip -C ..\제출용 .`
    6. `tar -tf ..\1990_저장소.zip | Select-String '.git/HEAD'`가 1줄인지 본다.
  - zip 이름의 「학번」은 실제 학번 전체다. 위 `1990`은 자리 표시이므로 사용자가 바꾼다.
- **마감 뒤 하지 않을 것:** main 커밋, DB 변경, Vercel 설정 변경, 태그 이동(공고 3.2절 1번).
- **12/15 08:00 전:** 저장소를 공개로 바꾸고, Supabase 프로젝트가 Active인지 본다.

---

## 3. 위험과 대응

| 위험 | 대응 |
|---|---|
| Supabase MCP나 Playwright MCP가 연결되지 않음 | S0에서 먼저 확인한다. 안 되면 SQL은 대시보드 SQL 편집기에서 실행하고 출력을 저장한다. 보고서 3.3절 4번의 화면은 MCP가 필수이므로 S13 전까지 해결한다 |
| 무료 AI 모델이 계속 실패함 | 「실패」 처리로 기본 기능 ⑧을 만족한다. 다른 무료 모델로 `OPENROUTER_MODEL`만 바꾼다(코드 변경 없음, 마감 전까지만) |
| PGlite와 Supabase의 동작 차이 | 「막았다」 판정은 S12의 배포 대상 결과로만 한다 |
| 제한 시간 시험이 5분 이상 걸림 | Playwright 지각 시험은 S13(12/13)에서 한 번에 모아 실행한다 |
| OpenRouter 무료 모델의 하루 한도를 시험으로 다 씀 | 호출 제한은 기록 미리 넣기로 시험한다. 실제 호출은 B-8과 T-SEC-4 ①뿐이다(TEST-PLAN 0장 6번) |
| 12/15~16 DB 일시정지 | 12/14 마감 직전과 12/15 아침에 상태를 확인한다. 무료 프로젝트는 7일 동안 쓰지 않으면 정지되므로 채점 기간에는 문제가 없을 것으로 보지만, 확인은 한다 |
| 마감 직전 배포 실패 | 21:00 태그를 목표로 한다. 태그 전에 Production 배포의 build-sha가 마지막 커밋과 같은지 확인한다 |

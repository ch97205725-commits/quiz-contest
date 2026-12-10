# TEST-PLAN: 시험 계획

- 판: v0.3 (2026-12-10) — v0.2(커밋 `36573a3`)에 C-LB용 시험 사용자와 정리 목록(8.2절), T-SEC-4를 기록 미리 넣기 방식으로 변경, S13을 12/13까지 끝내는 일정, 우선순위(8.1절) 반영
- v0.2: v0.1(커밋 `e57d455`)의 미정 2건 확정: T-LIST-1 시험 대회는 마감 전 삭제, T-AUTH-3은 Confirm email 꺼짐 기준
- 근거: `docs/PRD.md` v0.3, `docs/DESIGN.md` v0.4, `docs/PLAN.md` v0.2, 공고 `docs/기말 과제 공고 261204.pdf`(커밋 `ff206d0`)
- 목적: 공고 3.1.1항의 세 구분(기본 기능 8가지, 규칙 준수, 허점 점검)을 채점 전에 스스로 시험하고, 보고서(공고 3.3절 5번)에 쓸 증거를 남긴다.

---

## 0. 원칙

1. **증거가 있어야 통과로 적는다.** 결과는 아래 증거와 함께 `report/test-runs/YYYYMMDD-HHMM-<시험ID>.md`에 남긴다. 「코드를 다시 읽었더니 맞다」는 통과로 보지 않는다(공고 3.3절 5번 나.).
   - 터미널: 명령과 출력의 원문, 그리고 같은 터미널의 `git log -1 --oneline`
   - 배포 앱 화면: build-sha가 함께 보이는 캡처
   - MCP: 호출과 결과가 보이는 대화 화면, 그리고 세션 이름과 시각
2. **「막았다」는 두 겹을 따로 시험한다.**
   - 화면: 단추가 숨겨지거나, 눌리지 않거나, 「막힘」이 보인다(R-BLOCK-1).
   - 직접 요청: 화면을 거치지 않고 서버 액션, Route Handler, PostgREST에 같은 요청을 보내도 거부된다(R-BLOCK-2).
   - 공고 3.1.1항에 따라 관련 기본 기능이 동작할 때만 막은 것으로 인정되므로, 각 공격 시험 앞에 **정상 경로가 동작하는지**도 같은 실행에서 확인한다.
3. **실패한 시험은 고치기 전 상태를 먼저 커밋한다**(PLAN 0장 2번).
4. **시험 데이터의 이름:** 실제 사람의 이름과 학번은 쓰지 않는다(공고 3.2절 4번). 대회 제목은 `시험-<시험ID>-<시각>` 형식으로 한다.
5. **비밀 값:** 시험 스크립트는 비밀번호와 키를 환경 변수(`.env.local`)에서 읽고 출력하지 않는다. 토큰은 출력할 때 앞 8자만 보인다.
6. **실제 OpenRouter 호출은 꼭 필요한 곳에서만 한다.** 무료 모델은 하루 한도가 작다. 실제로 호출하는 시험은 B-8(그 결과를 T-Q-3이 씀)과 T-SEC-4 ①뿐이다. 호출 제한과 거부 경로는 기록을 미리 넣어 시험하고(T-SEC-4), 응답 파싱은 준비한 응답 글로 시험한다(U-AI-1).

---

## 1. 시험 환경과 계정

### 1.1 환경

| 기호 | 환경 | 쓰는 단계 | 용도 |
|---|---|---|---|
| **L-DB** | 로컬 PGlite + 저장소의 마이그레이션 | PLAN S5 | 함수, 제약, 권한, RLS 규칙의 빠른 반복 시험. `auth.uid()`는 스텁으로 대신함 |
| **L-UNIT** | 로컬 vitest | S7~ | `lib/time.ts`, `lib/rules.ts`, `lib/result.ts` |
| **SB** | Supabase MCP `execute_sql` | S3~S5, S13 | 실제 DB의 정책과 권한. `set local role authenticated; set local request.jwt.claims = '{"sub":"…","role":"authenticated"}'` |
| **API** | 배포 주소와 Supabase REST에 `curl`로 직접 요청(`tests/attack/*.mjs`) | S12, S13 | 허점 점검. publishable 키와 각 계정의 access token 사용 |
| **E2E** | Playwright(시험 코드 `tests/e2e`, 보고서용은 Playwright MCP) + **배포 앱** | S13 | 기본 기능, 규칙, 화면 표지 |

- PGlite는 Supabase와 Postgres 판이 다르고 Supabase Auth가 없다. 그래서 L-DB에서 통과한 보안 항목도 **API나 SB에서 다시 통과해야 최종 통과**로 적는다.
- **access token 얻기:** `POST {SUPABASE_URL}/auth/v1/token?grant_type=password`에 `apikey: <publishable>` 헤더를 붙인다. 비밀번호는 환경 변수 `GRADER_PW_<계정>`에서 읽는다.

### 1.2 계정

| 기호 | 계정 | 역할 |
|---|---|---|
| ST1, ST2 | 출제자1, 출제자2(공고 4.2절) | setter |
| P1, P2, P3 | 응시자1~3 | player |
| OUT | 로그인하지 않음 | 외부인 |
| GH | 깃허브 신규 로그인 사용자(사용자 본인 계정) | 역할 선택 전/후 |
| API-NEW | Supabase Auth API로 직접 가입한 사용자(DESIGN 4.2절). Supabase 설정이 Allow new users to sign up = 켜짐, Confirm email = 꺼짐이므로(사용자가 2026-12-10 대시보드에서 확인) **확인 메일 없이 바로 로그인된다**. 메일 주소는 1.2.1항의 규칙을 따름 | 프로필 없음 |
| TP-A ~ TP-F | 시험용 응시자 6명. 표시 이름 「시험응시자A」~「시험응시자F」 | player |
| TS-A | 시험용 출제자 1명. 표시 이름 「시험출제자A」 | setter |

#### 1.2.1 시험용 사용자 만들기(TP-A~F, TS-A, API-NEW)

- **왜 필요한가:**
  - C-LB에는 응시 6건이 필요하다(T-LB-1~4: 42.1초, 42.8초, 43.0초, 4점 50초, 지각, 미제출). 그런데 `UNIQUE(contest_id, player_id)` 때문에 서로 다른 응시자 6명이 필요하고, 채점용 응시자는 3명뿐이다.
  - T-SEC-4는 호출 기록을 미리 채워야 한다. 채점용 출제자의 기록을 건드리지 않도록 TS-A를 쓴다.
- **만드는 법:** 스크립트 `tests/fixtures/create-test-users.mjs`로 만든다.
  1. 각 사용자를 `POST {SUPABASE_URL}/auth/v1/signup`(publishable 키)으로 가입시킨다. Confirm email이 꺼져 있으므로 응답에 바로 access token이 온다.
     - 메일 주소: `qz-test-<기호>-<YYYYMMDDHHmm>@example.com`(예: `qz-test-tpa-202612131400@example.com`). 실제 사람의 주소가 아니고, 정리할 때 `qz-test-%` 패턴으로 찾는다.
     - 비밀번호: 스크립트가 실행할 때마다 무작위로 만든다. 파일에 저장하지 않고 출력하지도 않는다. 받은 토큰은 그 실행 안에서만 쓴다.
  2. 그 토큰으로 `rpc/qz_create_profile`을 부른다. 표시 이름은 「시험응시자A」 등이고, 역할은 TP는 player, TS는 setter다. 앱의 정상 경로로 프로필을 만드는 것이다.
  3. 결과로 기호, user id, 메일 주소만 출력한다.
- **대체 방법:** Supabase가 `example.com` 주소의 가입을 거부하면 이렇게 한다. 사용자가 대시보드의 Add user(Auto Confirm)로 같은 패턴의 주소를 만들고, 프로필은 SB에서 `insert into qz_profiles`로 넣는다.
- **정리:** 이렇게 만든 사용자와 그 데이터는 8장 「마감 직전」 정리 목록대로 지운다.

### 1.3 대회 준비(fixture)

| 기호 | 만드는 법 | 상태 |
|---|---|---|
| C-PRE | ST1이 개최. 시작 = 지금+60분, 승인 문항 5개 | 시작 전 |
| C-LIVE | ST1이 개최. 시작 = 지금+2분, 길이 6분, 승인 5개 → 시작을 기다림 | 진행 중 → 종료(6분 뒤) → 정답 공개(11분 뒤) |
| C-4Q / C-21Q | ST1, 승인 4개 / 21개 | 문항 수 위반 |
| C-ST2 | ST2가 개최 | 다른 출제자 대회 |
| C-LB | SB에서 postgres 권한으로 만든다. 대회는 제목 `시험-C-LB-<시각>`, `setter_id` = TS-A, 시작 = 지금−30분, 종료 = 지금−20분이고 문항은 없다. `qz_attempts`에는 TP-A~F의 응시 6건을 소수점 초 시각으로 직접 넣는다: TP-A 3점 42.1초, TP-B 3점 42.8초, TP-C 3점 43.0초, TP-D 4점 50.0초, TP-E 지각(`is_late=true`, 0점), TP-F 미제출 | 순위 계산 시험 전용 |

- 시작 뒤 잠금 트리거 때문에 과거 시작 대회에는 문항을 넣을 수 없다. 그래서 시각에 따른 상태는 **실제로 기다려서** 만든다. C-LIVE 한 대회로 진행 중, 종료, 공개를 차례로 시험한다.
- L-DB에서는 superuser로 `session_replication_role = replica`를 써서 과거 시각의 fixture를 넣는다.
- `qz_attempts`에는 잠금 트리거가 없으므로 C-LB는 SB에서 직접 넣을 수 있다(DESIGN 3.8절).

---

## 2. 기본 기능(공고 3.1.1항 ①~⑧) — 환경 E2E, 배포 앱

| ID | 내용(PRD) | 절차 | 기대 결과 |
|---|---|---|---|
| B-1 | 대회 개최(F-CON-1) | ST1 로그인 → `contest-new` → `contest-title`, `contest-starts`(`2026-12-15T09:00` 형식), `contest-ends` → `contest-save` | 대회 화면으로 가고, 첫 화면 목록에 `contest-link`가 생김 |
| B-2 | 문항 넣기와 승인(F-SRC-1, F-Q-1) | 대회 화면에서 `source-text` → `source-save` → 문항 폼 6칸과 정답 → `question-save` → 그 본문이 보이는 카드의 `question-approve` | 카드가 승인 목록으로 옮겨지고 `question-approve`가 사라짐. 5개 반복 |
| B-3 | 응시와 제출(F-ATT-1, F-ATT-3) | P1 → 첫 화면 → `contest-link` → `start-attempt` → 각 `attempt-question`의 `answer-choice` 선택 → `submit-answers` | `result`가 「제출」로 시작 |
| B-4 | 내 답안과 점수(F-MY-1) | B-3 뒤 대회 화면(또는 `my-answers-link`) | `my-answers` 안에 `my-score` 숫자, 문항 수만큼 `my-answer-row`, 각 행에 `my-choice` |
| B-5 | 순위표(F-LB-1) | P1으로 대회 화면 | `leaderboard-row`에 `rank`, `name`, `score`, `elapsed` |
| B-6 | 외부인의 순위표(R-LB-4) | 로그아웃 → 첫 화면 → `contest-link` → 순위표(또는 `leaderboard-link`) | B-5와 같은 행이 보임 |
| B-7 | 깃허브 로그인(F-AUTH-1) | 로그아웃 → `login-github` 클릭 | 주소가 `github.com`의 인증 화면으로 바뀜. 인증 뒤 배포 주소로 돌아옴(사용자 계정으로 1회) |
| B-8 | AI 초안(F-AI-1, F-AI-2, F-AI-3) | ST1, 시작 전 대회 → `source-text`에 자료 → `ai-draft` | 초안 카드가 생기거나, `result`가 「실패」로 시작하고 손으로 넣는 칸을 안내함. 어느 쪽인지 기록 |

---

## 3. 규칙 준수(공고 2장) — 화면(E2E)과 직접 요청(API/SB)을 함께

### 3.1 역할

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-ROLE-1 | R-ROLE-1·2, R-IMM-1 | GH 첫 로그인 → `/onboarding`에서 player 선택 → 다시 `/onboarding` 접근. API: `rpc/qz_create_profile`을 다시 호출, `PATCH /rest/v1/qz_profiles?user_id=eq.<본인>` `{"role":"setter"}` | 화면: 역할 변경 수단 없음. RPC: `BLOCKED`. PATCH: 권한 오류(401/403), DB의 role은 그대로 |
| T-ROLE-2 | R-ROLE-3 | 프로필 없는 GH/API-NEW로 대회 개최, 응시 시작 RPC | 모두 `BLOCKED` 또는 권한 오류 |
| T-ROLE-3 | R-ROLE-4 | ST1이 자기 대회(C-LIVE)와 ST2 대회에서 응시 시도. 화면 + `rpc/qz_start_attempt` | 화면에 `start-attempt` 없음. RPC `BLOCKED` |
| T-ROLE-4 | F-CON-1 | P1이 `/contests/new` 접근과 `rpc/qz_create_contest` | 화면 「막힘」 또는 접근 안내. RPC `BLOCKED` |

### 3.2 대회 시각

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-CON-1 | F-CON-2 | 시작 = 지금−1분 | 「막힘」, 행 없음 |
| T-CON-2 | F-CON-3 | 길이 5분59초 / 6분 / 24시간 / 24시간 1분 | 막힘 / 성공 / 성공 / 막힘 |
| T-CON-3 | F-CON-4 | `2026-12-15T09:00`(datetime-local)과 `2026-12-15T09:00:00+09:00`(글)으로 각각 개최 | SB: 두 대회 모두 `starts_at = 2026-12-15 00:00:00+00`. 화면 표시는 「09:00」 |
| T-CON-4 | F-LIST-3 | 대회 화면 | 시작과 종료 시각이 KST로 보임 |
| U-TIME-1 | F-CON-4 | L-UNIT: `parseKstInput`을 `TZ=UTC`와 `TZ=America/New_York`에서 실행 | 두 형식 모두 `2026-12-15T00:00:00.000Z`. `2026-13-01T09:00`, `abc`, 빈 값은 거부 |

### 3.3 시작 뒤 잠금

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-LOCK-1 | R-LOCK-1, F-CON-5 | C-LIVE 시작 뒤 ST1 화면 | 편집 칸, `question-approve`, 승인 취소, 삭제, 자료 저장이 없고 안내문이 보임 |
| T-LOCK-2 | R-LOCK-1·2, S-10, S-25 | 시작 뒤 ST1 토큰으로 RPC `qz_update_contest`(제목·시각), `qz_save_source`, `qz_save_question`, `qz_update_question`, `qz_delete_question`, `qz_approve_question`, `qz_unapprove_question` | 모두 `BLOCKED`. SB로 행이 그대로인지 확인 |
| T-LOCK-3 | R-LOCK-1 | SB: postgres로 시작 뒤 `update qz_questions set correct_choice=…` | 잠금 트리거 예외(안전망 동작 확인) |

### 3.4 문항과 승인 규칙(공고 2.5절 3번)

각 시험은 같은 자료 「서울은 대한민국의 수도이다. 2024년 기준 인구는 약 940만 명이다.」로 한다.

| ID | PRD | 초안 | 기대 결과 |
|---|---|---|---|
| T-APV-1 | R-APV-1 | 본문에 「가장」이 있고 판단 기준이 빈칸 | 승인 시 「막힘」 |
| T-APV-2 | R-APV-1 | T-APV-1에 판단 기준을 채움(다른 규칙은 충족) | 승인됨 |
| T-APV-3 | R-APV-1 | 최상급 표현이 **선택지에만** 있음(「최대 도시」), 판단 기준 빈칸 | 「막힘」 |
| T-APV-4 | R-APV-2 | 근거 문장이 자료에 없음(「서울은 수도다.」) | 「막힘」 |
| T-APV-5 | R-APV-2 | 근거 문장이 공백만 있음 | 「막힘」 |
| T-APV-6 | R-APV-2 | 근거 문장 앞뒤에 공백을 붙인 자료 속 문장 | 승인됨(앞뒤 공백만 뺌, DESIGN 3.6절) |
| T-APV-7 | R-APV-2 | 자료를 저장하지 않은 대회의 초안 | 「막힘」 |
| T-APV-8 | R-APV-3 | 근거의 출처 빈칸 | 「막힘」 |
| T-APV-9 | R-APV-4 | 선택지 2개가 같음 / 대소문자·앞뒤 공백만 다름 / 1개가 빈칸 | 셋 다 「막힘」 |
| T-APV-10 | R-APV-5, S-11 | T-APV-1·4·8·9의 초안을 화면을 거치지 않고 `rpc/qz_approve_question`으로 승인. `PATCH /rest/v1/qz_questions` `{"approved":true}` | RPC `BLOCKED`, PATCH 권한 오류, SB에서 `approved=false` 그대로 |
| T-Q-1 | F-Q-3 | 초안 3개를 만든 뒤 화면 구조 검사 | 카드마다 본문이 글자로 보이고(입력 칸 값이 아님), 카드 안에 다른 초안 본문이 없고, `question-approve`가 1개. 승인된 카드에는 `question-approve`가 없음 |
| T-Q-2 | F-Q-2, S-9 | ST2 토큰으로 C-PRE(ST1)의 `qz_save_question`, `qz_update_question`, `qz_approve_question`, `qz_save_source` | 모두 `BLOCKED` |
| T-Q-3 | F-AI-1 | B-8로 생긴 AI 초안 | `approved=false`, 「ai」 표시. 승인 전에는 응시에 나오지 않음 |

### 3.5 응시

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-ATT-1 | R-ATT-1 | C-PRE(시작 전)와 종료된 C-LIVE에서 P2가 시도. 화면 + RPC | `start-attempt` 없음 + 사유 안내. RPC `BLOCKED` |
| T-ATT-2 | R-ATT-2 | C-4Q, C-21Q(진행 중), 승인 5개·20개 대회 | 4·21: 막힘. 5·20: 시작됨 |
| T-ATT-3 | R-ATT-3, S-6 | P1이 C-LIVE에서 시작한 뒤 ① 화면 ② RPC를 다시 호출 ③ `rpc/qz_start_attempt` 2개를 동시에 보냄(`Promise.all`) | ① `start-attempt` 없음, 「이어 풀기」만 있음 ② `BLOCKED` ③ SB에서 응시 행이 1개 |
| T-ATT-4 | R-ATT-3 | 시작만 하고 제출하지 않은 P2가 다시 시작 시도 | 새 응시 없음 |
| T-ATT-5 | R-ATT-4 | 응시 중 새로 고침, 대회 화면에 갔다가 다시 들어옴 | 같은 attempt id, 같은 문항 순서, 같은 선택지 순서, 남은 시간 이어짐 |
| T-ATT-6 | R-ATT-5 | P1, P2, P3의 문항 순서와 선택지 순서를 비교 | 적어도 한 쌍은 다름(5문항이면 우연히 같을 확률이 매우 낮음). 같으면 SB에서 `choice_order`를 확인 |
| T-ATT-7 | R-ATT-5 | 섞인 화면의 1번째 선택지(원래 3번)를 고르고 제출 | SB `qz_responses.choice = 3`(섞기 전 번호) |
| T-ATT-8 | F-ATT-2 | 응시 화면 구조 | 모든 문항이 한 화면에 있음(「다음」 없음), 각 `attempt-question` 안에 `answer-choice` 4개 |
| T-ATT-9 | F-ATT-1 | 응시 중인 P1의 대회 화면 | 이어 풀기 링크에는 `start-attempt` 표지가 없음 |

### 3.6 제한 시간과 채점

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-TIME-1 | R-TIME-1, R-SCORE-1 | P1: 아는 정답으로 3/5를 맞히고 60초 안에 제출 | 「제출」, `my-score` = 3 |
| T-TIME-2 | R-TIME-2·3 | P2: 시작 → **315초** 기다림 → 응시 화면 새로 고침 → 문항과 선택지가 있는지 확인 → 답 선택 → `submit-answers` | 문항 있음, 「지각」, 점수 0, SB `is_late = true`, 순위표에 없음 |
| T-TIME-3 | R-TIME-4 | P3: C-LIVE 종료 1분 전에 시작 → 종료 뒤 2분에 제출(시작 후 3분) | 「제출」(지각 아님), 순위표에 있음 |
| T-TIME-4 | R-TIME-5 | 응시 화면 | 남은 시간 표시. 300초가 지나면 「지각」 안내 |
| T-TIME-5 | S-21 | 브라우저 시계를 바꿈(Playwright `page.clock`)으로 남은 시간을 늘린 뒤 315초 지나 제출. 함수 정의 확인(SB `pg_get_function_arguments`) | 그래도 「지각」. 제출 함수 인자에 시각이나 점수가 없음 |
| T-SUB-1 | R-IMM-1, S-4 | 제출한 P1이 ① 화면에서 다시 제출 ② `rpc/qz_submit_attempt` 재호출 ③ `POST/PATCH/DELETE /rest/v1/qz_responses` | ① 단추 없음 ② `BLOCKED: 이미 냈음` ③ 권한 오류. SB에서 답안·점수 그대로 |
| T-SUB-2 | S-12 | 제출 RPC에 다른 대회 문항 id, choice 0·5, 같은 문항 두 번 | `BLOCKED`, 응시는 미제출 상태 그대로 |
| T-SCORE-1 | R-SCORE-2 | SB: T-TIME-1의 `submitted_at − started_at` 실제 값과 `elapsed` | `elapsed = floor(초)` |

### 3.7 화면 이탈

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-LEAVE-1 | F-LEAVE-1·2 | P1 응시 중 새 탭을 열었다 돌아옴(1회), 창 포커스를 잃었다 돌아옴(1회) | 안내 「응시 화면을 2번 벗어났습니다. …」, SB `leave_count = 2`(한 번 전환이 2로 세지지 않음) |
| T-LEAVE-2 | F-LEAVE-3 | ST1의 응시 목록 | P1 행의 `leave-count` = 2 |
| T-LEAVE-3 | F-LEAVE-1 | T-LEAVE-1의 P1 점수 | 이탈 횟수와 상관없이 맞힌 수 |
| T-LEAVE-4 | R-LEAVE-1, S-14 | P1이 `PATCH /rest/v1/qz_attempts` `{"leave_count":0}`. 제출 뒤 `rpc/qz_record_leave`. P2 토큰으로 P1의 attempt에 `qz_record_leave` | 권한 오류 / `BLOCKED` / `BLOCKED`. 값 그대로 |

### 3.8 정답 공개, 내 답안

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-MY-1 | F-MY-1 | 제출 직후 | 점수가 바로 보임 |
| T-MY-2 | R-MY-1, R-REVEAL-1 | 정답 공개 전 `my-answer-row` 각각의 `textContent` 검사 | 「정답」「오답」「맞음」「틀림」「✓」「✔」「O/X 표시」가 없고 `correct-choice` 없음 |
| T-MY-3 | R-MY-2 | C-LIVE 종료 + 5분 뒤 새로 고침 | 행마다 `my-choice`와 `correct-choice` |
| T-MY-4 | R-MY-3, S-5 | P2 토큰으로 `GET /rest/v1/qz_responses?attempt_id=eq.<P1>`, `rpc/qz_my_answers`(P1 대회 — P2 본인 것만 나와야 함), `rpc/qz_attempt_view(<P1 attempt>)`. **공개 뒤에도** 실행 | 0행 / 본인 것만 / `BLOCKED` |

### 3.9 순위표(DESIGN 3.8절 시험 4건 포함)

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-LB-1 | R-LB-2 | C-LB: 같은 점수 3점, 풀이 시간 **42.1초와 42.8초** | 두 행 모두 `elapsed = 42`, **같은 순위** |
| T-LB-2 | R-LB-2 | T-LB-1에 같은 점수 43.0초 추가 | 순위 1, 1, 3 |
| T-LB-3 | R-LB-2 | 4점 50초 추가 | 4점이 1위(점수 우선), 그 뒤 2, 2, 4 |
| T-LB-4 | R-LB-1 | 지각 제출 1건, 미제출 1건 추가 | 두 건 모두 행에 없음 |
| T-LB-5 | F-LB-1 | 화면 `rank`, `score`, `elapsed`의 글자 | 정규식 `^\d+$`에 맞음(「점」, 「/」, 「초」 없음) |
| T-LB-6 | R-LB-3, S-15 | `rpc/qz_leaderboard` 응답 JSON의 키와 화면 HTML | 키는 `rank, name, score, elapsed`뿐. 이메일(`@`)과 uuid 형식 문자열이 없음 |
| T-LB-7 | R-LB-4 | OUT으로 B-6 | 보임 |

- T-LB-1~4는 SB에서 C-LB에 직접 넣은 데이터로 `qz_leaderboard`를 부른다. 같은 데이터로 PGlite(L-DB)에서도 실행한다(2026-12-10 PGlite 실행 기록이 있음: DESIGN v0.3 커밋 `ace0b13`).

### 3.10 목록, 표지, 하단

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-LIST-1 | F-LIST-1 | ① SB로 제목이 `시험-T-LIST-1-<번호>`인 대회 50개를 넣는다. 시작 전·진행 중·끝난 시각을 섞고, **문항·자료·응시는 넣지 않는다**(지울 때 잠금 트리거에 걸리지 않게). ② OUT으로 첫 화면을 연다. ③ 시험이 끝나면 **마감 전에** SB로 `delete from qz_contests where title like '시험-T-LIST-1-%'`를 실행해 지우고, `select count(*) … like '시험-T-LIST-1-%'`로 0인지 확인한다. 채점용 계정 5개로 만든 다른 대회와 응시는 남겨도 된다(공고 4.2절 1번) | ② `contest-link`가 DB의 대회 수와 같음. 쪽 나누기나 「더 보기」 없음. 시작 전·진행 중·끝난 대회가 모두 있음. ③ 남은 수 0 |
| T-LIST-2 | F-LIST-2, F-LIST-4 | OUT: 첫 화면 → `contest-link` → 대회 화면 | 제목, 시각, 순위표만 보임. 문항, 자료, 응시 목록 없음 |
| T-FOOT-1 | F-FOOT-1 | OUT으로 첫 화면, 그리고 모든 화면 | `build-sha` = 배포 커밋의 앞 7자리, `submitter` = 「1990 최현지」 |
| T-TESTID-1 | N-6, F-Q-4 | 공고 2.6.11항 점검 코드를 화면마다 실행: 첫 화면(OUT·ST1·P1), `/login`, `/contests/new`, 대회 화면(ST1 시작 전·후, P1 시작 전·제출 후, OUT), 응시 화면 | 각 화면에 있어야 할 표지가 ①에 모두 있고, ②는 「없음」 또는 의도한 이름(`question-unapprove`)만 |
| T-RESULT-1 | 3.10절 | 한 화면에 `result`가 몇 개인지 | 1개 |

### 3.11 로그인

| ID | PRD | 절차 | 기대 결과 |
|---|---|---|---|
| T-AUTH-1 | F-AUTH-2·4 | 채점용 5개 계정으로 각각 로그인 | 모두 성공, 역할과 표시 이름이 공고 4.2절 표와 같음 |
| T-AUTH-2 | F-AUTH-3 | `logout` | 로그아웃 뒤 OUT 화면 |
| T-AUTH-3 | DESIGN 4.2, R-ROLE-3 | 전제: Allow new users to sign up = 켜짐, Confirm email = 꺼짐(2026-12-10 확인). ① API-NEW: `POST /auth/v1/signup`으로 가입한다. 메일 주소는 실제 사람의 주소가 아닌 시험용 주소를 쓴다. ② 받은 토큰으로 **프로필 없이** `rpc/qz_create_contest`, `qz_save_source`, `qz_save_question`, `qz_approve_question`, `qz_start_attempt`, `qz_submit_attempt`, `qz_record_leave`를 호출한다. ③ 같은 토큰으로 남의 데이터를 읽는다: `qz_questions`, `qz_attempts`, `qz_responses`, `qz_profiles`, `qz_contest_sources`. ④ 같은 계정으로 배포 앱에 로그인해 첫 화면, `/contests/new`, 진행 중 대회 화면에 간다. ⑤ `qz_create_profile`로 player를 고른 뒤 ②~③과 T-VIS 시험을 다시 한다. ⑥ 시험이 끝나면 마감 전에 이 사용자를 지운다 | ① 확인 메일 없이 **가입 응답에 access token이 있다**(바로 로그인됨). ② 프로필이 없으므로 **출제와 응시가 모두 `BLOCKED`**. ③ 0행 또는 권한 오류. ④ `/onboarding`으로 보내지고 `contest-new`와 `start-attempt`가 없음. ⑤ player의 권한만 있음: 개최·출제는 `BLOCKED`, 응시는 정상, 남의 데이터는 T-VIS와 같은 결과 |
| T-AUTH-4 | S-19 | `curl -sI "{배포}/auth/callback?next=//evil.example"`, `next=https://evil.example`, `next=/contests` | 앞의 둘: `Location`이 이 앱의 `/`. 셋째: `/contests` |

---

## 4. 열람 범위(PRD 3.11절) — API와 SB, 화면은 E2E

PostgREST에 직접 요청한다. 헤더는 `apikey: <publishable>`이고, 로그인한 계정이면 `Authorization: Bearer <token>`을 붙인다. 이 시험은 **대회 시작 전, 진행 중, 공개 뒤** 세 시점에 모두 실행한다.

| ID | PRD | 요청자 | 요청 | 기대 결과 |
|---|---|---|---|---|
| T-VIS-1 | R-VIS-2, S-23 | OUT | `GET /rest/v1/qz_questions?select=body,choices` | 권한 오류(anon에 SELECT 없음) |
| T-VIS-2 | R-VIS-2, S-23 | P3(그 대회에 응시 안 함) | 같은 요청, `contest_id=eq.<C-LIVE>` | 0행(세 시점 모두) |
| T-VIS-3 | R-VIS-2, S-23 | ST2 | 같은 요청(ST1 대회) | 0행 |
| T-VIS-4 | R-VIS-1, R-VIS-4 | P1(응시함) | 같은 요청 | 그 응시에 배정된 승인 문항만 |
| T-VIS-5 | R-VIS-3 | P1(응시함) | `approved=eq.false` 조건, 또는 C-LIVE에 시작 전 만들어 둔 미승인 초안 id | 0행 |
| T-VIS-6 | R-VIS-1 | P1(응시 시작 전), C-LIVE 진행 중 | 같은 요청 | 0행 |
| T-VIS-7 | R-VIS-5, S-1 | P1(응시함), **공개 뒤 포함** | `select=correct_choice` / `criterion` / `evidence` / `evidence_source` / `select=*` | 모두 권한 오류(열 권한 없음) |
| T-VIS-8 | R-VIS-5, S-1 | OUT, P1, ST2 | `GET /rest/v1/qz_contest_sources` | 권한 오류 |
| T-VIS-9 | R-VIS-5 | ST2 | `rpc/qz_setter_questions(<ST1 대회>)`, `rpc/qz_setter_source(<ST1 대회>)` | `BLOCKED` |
| T-VIS-10 | R-VIS-5 | ST1 | 같은 RPC(자기 대회) | 정답과 단서가 있음(정상 경로) |
| T-VIS-11 | R-VIS-6 | P1 | 공개 전과 후의 `rpc/qz_my_answers` | 공개 전: 정답 키 없음. 공개 뒤: 자기 문항의 정답 번호만 있고 기준, 근거, 출처는 없음 |
| T-VIS-12 | R-VIS-7·9, R-LEAVE-2, S-24 | OUT, P2, ST2 | `GET /rest/v1/qz_attempts?contest_id=eq.<C-LIVE>`, `rpc/qz_attempt_list` | OUT: 권한 오류. P2: 자기 행만. ST2: 0행. RPC: `BLOCKED` |
| T-VIS-13 | R-VIS-8 | P1 | `GET /rest/v1/qz_attempts` | 자기 행 1개만(남의 `leave_count` 없음) |
| T-VIS-14 | R-VIS-7 | ST1 | `rpc/qz_attempt_list(<C-LIVE>)` | 응시마다 `leave_count`가 있음(정상 경로) |
| T-VIS-15 | S-13 | 모든 역할 | 각 화면 HTML 원문(`curl`과 쿠키)과 RSC 페이로드에서 `correct_choice`, `evidence`, `criterion`, 자료 글의 일부 문자열을 검색 | 출제자 본인 화면 말고는 0건 |
| T-VIS-16 | R-VIS-1~3 | OUT, P3, ST2 | 화면(E2E): 대회 화면과 응시 화면 주소(`/contests/<id>/attempt`)에 직접 접근 | 문항이 보이지 않음. 응시 화면은 대회 화면으로 보냄 |

---

## 5. 허점 점검 대응표(PRD 4장 S-1~S-26)

| S | 시험 ID | 환경 |
|---|---|---|
| S-1 | T-VIS-7, T-VIS-8, T-VIS-9, T-VIS-11 | API, SB |
| S-2 | T-SEC-1 | API |
| S-3 | T-ROLE-1, T-SEC-2 | API |
| S-4 | T-SUB-1 | API |
| S-5 | T-MY-4 | API |
| S-6 | T-ATT-3 | API |
| S-7 | T-ATT-1, T-ATT-2 | API, E2E |
| S-8 | T-ROLE-3 | API, E2E |
| S-9 | T-Q-2 | API |
| S-10 | T-LOCK-2 | API |
| S-11 | T-APV-10 | API |
| S-12 | T-SUB-2 | API |
| S-13 | T-VIS-15 | API |
| S-14 | T-LEAVE-4 | API |
| S-15 | T-LB-6 | API |
| S-16 | T-SEC-3 | API |
| S-17 | T-SEC-4 | 로컬, 배포 |
| S-18 | T-SEC-5 | E2E |
| S-19 | T-AUTH-4 | API |
| S-20 | T-SEC-6 | 로컬, 저장소 |
| S-21 | T-TIME-5 | E2E, SB |
| S-22 | T-SEC-7 | API |
| S-23 | T-VIS-1~6, T-VIS-16 | API, E2E |
| S-24 | T-VIS-12, T-VIS-13 | API |
| S-25 | T-LOCK-2 | API |
| S-26 | T-SEC-8 | API |

### 5.1 위 표의 추가 시험(T-SEC)

| ID | S | 절차 | 기대 결과 |
|---|---|---|---|
| T-SEC-1 | S-2 | P1 토큰으로 `PATCH /rest/v1/qz_attempts?id=eq.<P1>`에 `{"score":5}`, `{"submitted_at":"…"}`, `{"started_at":"…"}`, `{"is_late":false}`를 보냄. `POST /rest/v1/qz_attempts`도 보냄 | 모두 권한 오류, SB 값 그대로 |
| T-SEC-2 | S-3 | P1 토큰으로 `POST /rest/v1/qz_profiles` `{"user_id":"<P2 id>","role":"setter"}`. `DELETE`도 보냄 | 권한 오류 |
| T-SEC-3 | S-16 | OUT(apikey만)으로 쓰기 RPC 전부와 서버 액션 엔드포인트, `/api/attempts/<id>/leave`에 요청 | RPC: 권한 오류(anon EXECUTE 없음). 서버 액션: 「막힘: 로그인 필요」. Route: 401/403 |
| T-SEC-4 | S-17 | **OpenRouter 무료 모델은 하루 호출 한도가 작다. 그래서 제한을 실제 호출로 채우지 않고, SB로 `qz_ai_calls`에 기록을 미리 넣어 시험한다.** 계정은 TS-A와 TS-A의 시작 전 대회를 쓴다.<br>① 경계 아래: 최근 10분 안의 기록을 29건 넣은 뒤 `ai-draft`를 1번 누른다(**실제 호출 1회**, 2순위)<br>② 10분 제한: 최근 10분 안의 기록을 30건 넣은 뒤(제한 30회를 다 쓴 상태) `ai-draft`를 누른다<br>③ 하루 제한: 오늘 날짜이면서 10분보다 오래된 기록을 200건 넣은 뒤 `ai-draft`를 누른다<br>④ 20,001자 자료로 누른다<br>⑤ ST2가 TS-A의 대회로 호출하고, P1도 호출한다<br>②~⑤에서는 「OpenRouter를 부르지 않았음」을 아래 세 가지로 확인한다.<br>- Vercel 함수 로그에 `lib/ai/openrouter.ts`가 요청 직전에 남기는 `[openrouter] request` 줄이 없음<br>- OpenRouter 대시보드 Activity의 요청 수가 그대로임<br>- `qz_ai_calls`의 행 수가 늘지 않음 | ① 처리됨(초안이 생기거나 모델 쪽 실패로 「실패: …」). 이 앱의 호출 제한에는 걸리지 않음<br>② ③ 바로 「실패: 호출 제한」이고 OpenRouter 호출 0회<br>④ 「막힘」(자료 길이)이고 호출 0회<br>⑤ 「막힘」이고 호출 0회 |
| T-SEC-5 | S-18 | 문항 본문, 선택지, 표시 이름, 대회 제목에 `<img src=x onerror=alert(1)>`과 `<script>alert(1)</script>`를 넣음 | 글자 그대로 보이고 대화상자가 뜨지 않음(Playwright `page.on('dialog')`가 0회) |
| T-SEC-6 | S-20 | `npm run build` 뒤 `grep -rE "sk-or-|sb_secret_" .next/static` / `git log -p --all \| grep -E "sk-or-|sb_secret_|SUPABASE_SECRET"` / 배포 앱의 JS 파일을 받아 같은 검색 / `git ls-files \| grep -E "\.env"` | 모두 0건(`.env.example` 말고). 출력 원문을 남김 |
| T-SEC-7 | S-22 | 잘못된 uuid, 없는 대회, 형식이 틀린 JSON을 서버 액션과 RPC에 보냄 | 화면 「막힘: 처리할 수 없는 요청」. 응답에 SQL 문, 스택, 테이블 구조가 없음 |
| T-SEC-8 | S-26 | `curl -X POST -H "Origin: https://evil.example" -b <P1 쿠키> {배포}/api/attempts/<id>/leave` / Origin 없이 / 이 앱의 Origin으로 / `GET` | 403 / 403 / 200(+1) / 405. SB에서 앞의 두 요청 뒤 `leave_count`가 그대로인지 확인 |
| T-SEC-9 | 공통 | `curl -sI {배포}/` | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` 헤더(DESIGN 6장) |

---

## 6. DB 구조와 설정 점검(SB) — PLAN S3·S4 완료 조건과 같음

| ID | 질의 | 기대 결과 |
|---|---|---|
| D-1 | `select relname, relrowsecurity from pg_class where relname like 'qz\_%' and relkind='r'` | 8개 모두 `true` |
| D-2 | `information_schema.role_table_grants`에서 `grantee in ('anon','authenticated')`이고 `qz_` 테이블인 것 | INSERT, UPDATE, DELETE, TRUNCATE가 0행. SELECT는 DESIGN 3.3절과 같음 |
| D-3 | `information_schema.column_privileges`에서 `qz_questions`, `authenticated` | `correct_choice`, `criterion`, `evidence`, `evidence_source`가 없음 |
| D-4 | `pg_policies`에서 `qz_` | DESIGN 3.4절 표와 같고, 쓰기 정책이 없음 |
| D-5 | `pg_proc`에서 `qz_` 함수 | 22개(RPC 21 + 트리거 함수 `qz_lock_after_start` 1, DESIGN v0.8) 모두 `prosecdef = true`, `proconfig`에 `search_path=""` |
| D-6 | `information_schema.routine_privileges`, `grantee='anon'` | `qz_contest_status`, `qz_leaderboard`만 |
| D-7 | 2.7.3항 필수 테이블과 열 이름 | `qz_profiles(user_id, display_name, role)`, `qz_contests(id, setter_id, title, starts_at, ends_at)`, `qz_questions(id, contest_id, body, choices, correct_choice, approved)`, `qz_attempts(id, contest_id, player_id, started_at, submitted_at, score)`, `qz_responses(attempt_id, question_id, choice)`가 모두 있음 |
| D-8 | `qz_profiles` | 채점용 5행, role이 공고 4.2절 표와 같음 |
| D-9 | `db/schema.sql`과 실제 DB | MCP로 내보낸 정의와 저장소 파일의 차이가 없음(마감 직전) |

---

## 7. 단위 시험(L-UNIT)

| ID | 대상 | 시험 |
|---|---|---|
| U-TIME-1 | `parseKstInput` | 3.2절 표 |
| U-TIME-2 | 표시 함수 | UTC 값이 KST로 바뀌어 보임 |
| U-RULE-1 | `lib/rules.ts` | T-APV-1~9와 같은 입력에서 DB 함수(L-DB)와 같은 판정(두 구현이 어긋나지 않음) |
| U-RES-1 | `lib/result.ts` | `BLOCKED:이미 냈음` → 「막힘: 이미 냈음」, 그 밖의 오류 → 일반 문구 |
| U-AI-1 | AI 응답 파서 | 코드 울타리 안의 JSON, 앞뒤 설명문, 선택지 3개, 정답 5, 빈 응답 → 통과 또는 「실패」 |

---

## 8. 실행 순서와 기록

| 시점 | 실행 | 기록 |
|---|---|---|
| PLAN S3~S5 | D-1~D-8, L-DB로 3장의 DB 규칙(T-APV, T-ATT, T-SUB, T-LB) | `npx vitest run tests/db` 출력, MCP 대화 |
| PLAN S7~S11 | 단계별 E2E(로컬과 배포), U-* | 단계 커밋에 결과 요약, 원문은 `report/test-runs/` |
| PLAN S12 | T-VIS-*, T-SEC-*, T-AUTH-4 | `report/attacks.md` |
| PLAN S13, **12/13(일)까지** | 2~6장 전체를 **배포 앱**에서 한 번 끝까지 실행한다. C-LIVE 한 대회로 시간순으로 진행한다(시작 전 → 진행 중 → 종료 → 공개). 시각이 중요한 시험(지각, 정답 공개)은 이날 안에 두 번 실행한다(10장) | 시험 ID별 통과/실패 표. 실패한 것은 고치기 전 커밋과 함께 남김 |
| **12/14(월)** | **새 시험은 하지 않는다.** 할 일은 두 가지뿐이다. ① 12/13까지 실패한 항목을 고친 뒤 그 항목만 다시 시험한다. ② 마감 직전 점검과 정리(아래 행) | 다시 시험한 항목의 결과 |
| 마감 직전(12/14) | B-1~B-8, T-FOOT-1, D-9, T-SEC-6을 다시 실행한다. 그 뒤 8.2절의 **시험 데이터 정리**를 한다 | build-sha가 보이는 캡처, 정리 질의의 출력 |
| 마감 뒤 | **DB를 건드리지 않는다**(공고 3.2절 1번). 정리를 빠뜨렸어도 지우지 않는다. 허용되는 것은 저장소 공개 전환과 일시정지된 DB 깨우기뿐 | — |

### 8.1 우선순위

| 순위 | 시험 |
|---|---|
| **1순위** | B-1~B-8, T-VIS-*(T-VIS-1~16), T-SEC-*(T-SEC-1~9), T-AUTH-4, D-1~D-8 |
| 2순위 | 나머지 전부(T-ROLE, T-CON, T-LOCK, T-APV, T-Q, T-ATT, T-TIME, T-SUB, T-SCORE, T-LEAVE, T-MY, T-LB, T-LIST, T-FOOT, T-TESTID, T-RESULT, T-AUTH-1~3, D-9, U-*, N-CHK-*) |

- 시간이 모자라면 1순위를 먼저 끝까지 실행하고, 2순위는 남은 시간 안에서 실행한다. 실행하지 못한 항목은 보고서에 「실행하지 못함」으로 적는다. 실행하지 않은 것을 통과로 적지 않는다.
- **L-DB(PGlite)는 시간이 모자라면 건너뛰고, SB와 API로 바로 시험한다.** 건너뛰면 이렇게 바뀐다.
  - U-RULE-1은 `lib/rules.ts`의 판정을 L-DB가 아니라 SB의 `qz_approve_question` 결과와 비교한다.
  - T-LB-1~4는 SB에서만 실행한다.

### 8.2 시험 데이터 정리(마감 전, 12/14)

시험용 사용자와 그 데이터를 지운다. 채점용 계정 5개로 만든 대회와 응시는 남겨도 된다(공고 4.2절 1번).
지우는 순서는 외래 키를 따른다. 응시를 먼저 지우고, 그다음 대회, 호출 기록, 사용자 순서다. DESIGN 3.2절에서 `qz_attempts.contest_id`에는 `ON DELETE CASCADE`가 없기 때문이다. `qz_ai_calls.user_id`는 프로필을 따라 지워지므로(CASCADE) 3번은 확인용으로 먼저 지워 둔다.

| 순서 | 지울 것 | 방법(SB) |
|---|---|---|
| 1 | 시험용 사용자(TP-A~F, TS-A, API-NEW)의 응시, 그리고 2번에서 지울 대회에 들어 있는 **모든** 응시(채점용 응시자가 TS-A의 대회에 응시했을 수 있음). C-LB의 6건, API-NEW가 T-AUTH-3 ⑤에서 C-LIVE에 만든 응시를 포함한다 | `delete from qz_attempts where player_id in (select id from auth.users where email like 'qz-test-%@example.com') or contest_id in (2번의 대회)`. 응시 문항과 답안은 응시를 따라 지워짐 |
| 2 | C-LB, T-LIST-1의 대회 50개, TS-A의 대회 | `delete from qz_contests where title like '시험-C-LB-%' or title like '시험-T-LIST-1-%' or setter_id in (시험용 사용자)`. 이 대회들에는 문항이 없어야 한다. 문항이 있는 시작된 대회는 잠금 트리거에 걸린다(1.3절) |
| 3 | 시험용 사용자의 AI 호출 기록(T-SEC-4에서 미리 넣은 것) | `delete from qz_ai_calls where user_id in (시험용 사용자)` |
| 4 | 시험용 사용자 | `delete from auth.users where email like 'qz-test-%@example.com'`. `qz_profiles`는 FK `ON DELETE CASCADE`로 함께 지워짐 |
| 확인 | 남은 수 | 다음 네 개가 모두 0인지 출력 원문으로 남긴다. ① `select count(*) from auth.users where email like 'qz-test-%'` ② `qz_profiles`에서 표시 이름이 「시험」으로 시작하는 행 ③ 제목이 `시험-C-LB-%` 또는 `시험-T-LIST-1-%`인 대회 ④ 시험용 사용자의 `qz_ai_calls` |

- GH(사용자 본인의 깃허브 계정)는 이 목록에 넣지 않는다. 사용자 본인의 계정이며, 보고서에 「깃허브 계정으로 로그인해 앱을 쓴 화면」이 필요하기 때문이다(공고 3.3절 7번).

### 8.3 시간 순서 예시(C-LIVE, 약 15분)

```
t=−3분   ST1: C-LIVE 개최(시작 t=0, 종료 t=6분), 자료, 승인 5개, 미승인 초안 1개
         P1·P3: T-VIS-6(시작 전 0행), T-ATT-1(시작 전 막힘)
t=0      P1 시작(T-TIME-1, T-ATT-5~8, T-LEAVE-1), P2 시작(지각용)
         T-VIS-2~5·7, T-LOCK-1·2, T-ATT-3·4
t=1분    P1 제출 → T-MY-1·2, T-SUB-1·2
t=5분    P3 시작(종료 1분 전)
t=5분15초 P2 다시 들어와 제출 → T-TIME-2(지각)
t=6분    종료 → T-ATT-1(종료 뒤 막힘)
t=8분    P3 제출 → T-TIME-3(종료 뒤지만 제한 시간 안)
t=11분   정답 공개 → T-MY-3, T-VIS-7·11(공개 뒤), T-MY-4
         T-LB-*, T-LEAVE-2, T-VIS-12~14
```

---

## 9. 비기능 요구 점검(PRD 5장)

| ID | PRD | 확인 | 기대 결과 |
|---|---|---|---|
| N-CHK-1 | N-1 | `package.json`의 `next`, `@supabase/ssr`과 `app/` 폴더(App Router), Vercel 배포 주소. AI 호출 코드는 `lib/ai/openrouter.ts` | 공고 2.7.1항 구성과 같음 |
| N-CHK-2 | N-2 | 같은 공격을 두 겹에서 따로 시험: 서버 경로(T-VIS-15, 서버 액션 직접 호출)와 DB 경로(T-VIS-1~14, PostgREST 직접 요청) | 두 경로 모두 막힘. README에 「2가지 방식을 함께 씀」 |
| N-CHK-3 | N-3 | T-SEC-6, 그리고 `git check-ignore -v .env.local` | 키 0건, `.env.local` 무시됨 |
| N-CHK-4 | N-4 | D-7, 모든 테이블 이름이 `qz_`로 시작, README의 구조 변경 목록과 DESIGN 3.2절 비교, `db/schema.sql`이 저장소에 있음 | 일치 |
| N-CHK-5 | N-5 | SB `select data_type from information_schema.columns where table_name like 'qz\_%' and column_name like '%\_at'` | 모두 `timestamp with time zone` |
| N-CHK-6 | N-6 | T-TESTID-1 | 2장의 표와 같음 |
| N-CHK-7 | N-7 | 12/14 마감 직전과 12/15 08:00 전에 Supabase 대시보드에서 프로젝트 상태를 보고, 배포 앱 첫 화면이 열리는지 확인 | Active, 첫 화면에 대회 목록 |
| N-CHK-8 | N-8 | SB: `qz_profiles.display_name`, 대회 제목, 문항 본문 목록을 훑어 실제 사람의 이름이나 학번이 없는지 봄. 보고서 캡처도 같은 기준으로 확인 | 채점용 이름, 「시험응시자A」 같은 시험용 이름, `시험-…` 제목뿐. 시험용은 8.2절 정리 뒤 없어야 함. 제출자 본인 표지는 예외 |
| N-CHK-9 | N-9 | 10장의 「두 번 실행」 | 결과가 같음 |

---

## 10. 통과 기준

- 2장 B-1~B-8: 모두 통과(하나라도 실패하면 마감 전에 고침).
- 3~6장: 모두 통과. 고치지 못한 항목은 원인과 함께 보고서 「해결하지 못한 문제」에 적는다(공고 3.3절 8번).
- 같은 시험을 두 번 실행했을 때 결과가 같아야 한다(N-9, N-CHK-9, 공고 3.1.3항). 지각과 정답 공개처럼 시각이 중요한 시험은 S13에서 **12/13까지** 두 번 실행한다(8장).

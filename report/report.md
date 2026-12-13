<!--
초안(클로드 작성, 2026-12-13). PDF로 옮길 때 할 일:
- 「보고서 작성 지침」 3.3절: 표제지·목차는 로마 숫자 쪽 번호(하단 중앙), 본문은 아라비아 숫자(상단 중앙). 장마다 새 쪽에서 시작.
- 목차의 쪽 번호는 PDF로 옮긴 뒤 채운다(이 파일의 「…」 자리).
- [캡처: …] 자리에 report/images/의 그림을 넣고, 그림 번호와 제목은 그림 아래에 둔다(지침 3.8절). 표 번호와 제목은 표 위에 있다.
- 「(사용자 확인)」「(직접 적기)」로 표시한 곳은 기록이 없어 클로드가 채우지 않은 곳이다.
-->

# 표제지

| | |
|---|---|
| 보고서 제목 | 공정한 온라인 퀴즈 대회 웹 앱의 바이브 코딩과 검증 |
| 과목명 | 데이터과학 미니프로젝트 |
| 보고서 번호 | 기말 과제 |
| 제출 기한 | 2026-12-14 23:59 |
| 제출 일자 | 2026-12-14 |
| 소속 | 빅데이터과 |
| 학번 | 1990(끝 4자리) |
| 성명 | 최현지 |

---

# 목차

1. 서론 …
2. 개발 절차와 단계별 문서 …
3. 서브에이전트와 스킬 …
4. MCP 대화 화면 …
5. 클로드의 결과가 실제와 다른 사례 …
6. DB 설계 …
7. 깃허브 로그인 …
8. 앱 화면의 구성 …
9. 해결하지 못한 문제 …
10. 결론 …

참고 문헌 …

---

# 1. 서론

이 과제는 클로드가 만든 결과를 그대로 믿지 않고 직접 확인하는 능력을 확인한다. 과제의 결과물은 출제자가 대회를 열고, 응시자가 5분 안에 문항을 풀고, 앱이 순위표를 보여 주는 퀴즈 대회 웹 앱이다. 그러나 공고 3.3절은 기능보다 확인 기록을 더 크게 평가한다. 클로드는 하지 않은 확인을 「확인했다」고 보고하기도 하고, 규칙을 어기는 코드를 만들고도 「막았다」고 보고하기도 하기 때문이다.

이 과제가 확인하려는 것은 세 가지로 정리된다.

1. 규칙을 문서로 정하고 그 문서대로 만드는 개발 절차(PRD → 설계 → 구현 계획 → 시험 계획)
2. 화면에서 숨기는 것이 아니라 서버와 DB가 규칙 위반을 막는 앱(공고 2.4절, 3.1.1항 허점 점검)
3. 클로드의 보고를 명령 출력, 화면, MCP 결과로 다시 확인하고, 틀린 곳을 고치기 전에 커밋해 증거로 남기는 습관(공고 1.2절, 3.3절 5번)

이 보고서는 공고 3.3절의 1~8번을 차례로 다룬다. 2장은 단계별 문서와 커밋을, 3장은 서브에이전트와 스킬을 어떻게 나눠 썼는지를 적는다. 4장은 MCP 대화 화면 3가지를, 5장은 클로드의 결과가 실제와 달랐던 사례 9건과 그 증거를 적는다. 6장은 DB 설계를, 7장은 깃허브 로그인 설정을 적는다. 8장과 9장은 앱 화면의 구성과 마감까지 해결하지 못한 문제를 적고, 10장에서 결론을 맺는다.

이 보고서에서 「세션」은 클로드 데스크톱 앱의 세션 「기말 과제 웹 앱 개발」 하나를 말한다. 시각은 모두 한국 시각이다. 세션 안의 시각은 그 세션의 대화 기록에 남은 도구 결과의 시각이다.

---

# 2. 개발 절차와 단계별 문서

이 장은 공고 3.3절 2번의 단계별 문서를 언제 커밋했는지 보인다. 문서는 모두 기본 경로에 있다.

작업은 공고 파일을 저장소에 넣는 것으로 시작했다. 커밋 `ff206d0`(2026-12-10 00:54)에 11/26 MD 판과 12/04 PDF 최신판을 함께 넣었다. 그 뒤 PRD, 설계, 구현 계획, 시험 계획을 차례로 썼고, 코드는 첫 문서 커밋 뒤 약 20시간이 지나 시작했다(`81a72f7`, 2026-12-10 21:07). 문서마다 초안을 먼저 커밋하고, 고친 판을 따로 커밋했다. 그래서 고치기 전과 뒤를 커밋으로 비교할 수 있다.

**표 1. 단계별 문서와 커밋**

| 문서 | 경로 | 첫 커밋 | 주요 개정 커밋 | 커밋 수 |
|---|---|---|---|---|
| 공고 | `docs/기말 과제 공고 261204.pdf` | `ff206d0` 12-10 00:54 | — | 1 |
| PRD | `docs/PRD.md` | `e524fd2` 12-10 01:01(v0.1) | `3a94a71` v0.2(문항 공개 범위, 정답 단서 보호 등), `ace0b13` | 3 |
| 설계 | `docs/DESIGN.md` | `43dbbc0` 12-10 01:39(v0.1) | `ace0b13` v0.3(사례 1), `ecc9546` v0.5(사례 2), `fbe994b` v0.8(사례 4), `f5c9f4f` v0.9(사례 5), `866c590`(사례 6), `d5b89dc`·`90eeed3`·`caeacbb` v0.12~v0.14(사례 7), `f321333` v0.16 | 17 |
| 구현 계획 | `docs/PLAN.md` | `f77390e` 12-10 01:48(v0.1) | `694e92d` v0.2, `1231611`, `fbe994b` | 4 |
| 시험 계획 | `docs/TEST-PLAN.md` | `e57d455` 12-10 01:54(v0.1) | `36573a3` v0.2, `f55a6ce` v0.3, `694e92d`, `1231611`, `fbe994b`, `9b4c3c6` | 7 |
| 프로젝트 지침 | `CLAUDE.md` | `81a72f7` 12-10 21:07 | `f5c9f4f`(시각 판정 문장, 사례 5) | 2 |
| 서브에이전트·스킬·명령어 | `.claude/agents/`, `.claude/skills/`, `.claude/commands/` | `966325f` 12-10 21:09 | — | 1 |

출처: `git log --format='%h %ad' -- <파일>` 출력(2026-12-13 실행).

PRD v0.2(`3a94a71`), DESIGN v0.3(`ace0b13`), TEST-PLAN v0.3(`f55a6ce`)의 수정은 사용자가 별도의 Claude 웹 대화(claude.ai)에서 문서 검토 도움을 받고, 그 지적을 이 세션에 수정 지시로 전달한 것이다.

구현은 `docs/PLAN.md`의 단계 S0~S14를 따랐다. 커밋 메시지마다 단계 번호를 붙였다(예: `feat(S4): …`, `fix(S10): …`, `test(S12): …`). 단계를 마칠 때의 확인 결과는 `report/test-runs/`에 명령과 출력 원문으로 남겼다.

**표 2. 단계별 확인 기록**

| 단계 | 내용 | 기록 |
|---|---|---|
| S0·S1 | 뼈대와 첫 배포, 하단 표지 | `report/test-runs/20261210-2155-S0-S1-deploy.md` |
| S3 | 테이블, 제약, 권한, RLS | `20261210-2140-S3.md`, `20261211-S3-D1-D7.md` |
| S4 | DB 함수 21개와 잠금 트리거 | `20261211-S4.md`, `20261211-S4-pglite-output.txt` |
| S5 | `authenticated` 역할로 핵심 규칙 시험 | `20261212-S5-SB.md` |
| S6 | 로그인, 역할 선택 | `20261212-S6.md` |
| S7~S11 | 기본 기능 ①~⑧, 섞기, 지각, 이탈 | `20261212-S7-S11-basic.md`, `20261212-S10-S11.md` |
| S12 | 직접 요청 공격 71건, 대조 요청 32건 | `report/attacks.md` |
| S13 | 배포 앱 E2E 16건 | `20261212-2138-S13-e2e.md` |

PLAN과 TEST-PLAN은 S4(2026-12-11)까지 개정했다. S5 이후 단계의 결과는 문서를 고치지 않고 위 기록에만 남겼다.

---

# 3. 서브에이전트와 스킬

이 장은 공고 3.3절 3번에 따라 서브에이전트와 스킬을 어떻게 나눠 썼는지, 각각에 무엇을 맡겼는지, 지적을 받아들였는지를 적는다.

## 3.1 구별한 원칙

서브에이전트와 스킬은 맡는 일의 성격으로 나눴다.

- **서브에이전트는 판단을 맡는다.** 리뷰어는 새 맥락에서 코드를 읽고 허점이나 빠진 규칙을 찾는다. 코드를 고치지 않도록 도구를 `Read, Grep, Glob, Bash`로 제한했다. 지적은 의견일 뿐이므로, 받아들일지는 직접 실행한 결과로 정했다(공고 3.3절 5번 「리뷰어 에이전트나 스킬의 지적을 인용한 것만으로는 증거로 인정하지 않음」).
- **스킬은 절차를 맡는다.** 스킬은 같은 확인을 매번 같은 순서로 실행하게 하는 작업 지침이다. 판정은 스킬이 아니라 출력 원문으로 한다.
- **명령어는 사용자가 부르는 짧은 순서다.** `/case`는 사례를 기록하는 순서(고치기 전 커밋 → 증거 → 고친 커밋 → `report/cases.md`)를, `/verify`는 린트·타입 검사·단위 시험·빌드와 `git log -1 --oneline`을 함께 보이는 순서를 담았다.

**표 3. 서브에이전트, 스킬, 명령어 파일**

| 종류 | 파일 | 맡긴 일 |
|---|---|---|
| 서브에이전트 | `.claude/agents/security-reviewer.md` | 마이그레이션, RLS, 권한, SECURITY DEFINER 함수, 서버 액션에서 접근 제한의 허점과 비밀 노출 찾기(S3, S4, S6, S8, S10, S12 끝) |
| 서브에이전트 | `.claude/agents/rules-reviewer.md` | 공고 2장 규칙, PRD 요구, 채점용 표지가 빠짐없이 지켜졌는지 검토(S7~S11 끝, S13 전) |
| 스킬 | `.claude/skills/attack-check/SKILL.md` | 배포 앱과 Supabase REST에 규칙 위반 요청을 직접 보내고 명령·출력 원문을 남기는 절차 |
| 스킬 | `.claude/skills/testid-check/SKILL.md` | 공고 2.6.11항 표지 점검 코드를 화면마다 실행하는 절차 |
| 명령어 | `.claude/commands/case.md`, `verify.md` | 사례 기록 순서, 검증 명령 묶음 |

## 3.2 실제로 부른 기록

대화 기록에서 `Agent`와 `Skill` 도구 호출을 찾은 결과는 아래와 같다(2026-12-13, 대화 기록 파일을 스크립트로 검색).

**표 4. 서브에이전트와 스킬을 부른 기록**

| 시각 | 부른 것 | 대상 |
|---|---|---|
| 2026-12-10 21:41 | `security-reviewer` | S3 마이그레이션(커밋 `53b99eb`) |
| 2026-12-11 00:56 | `security-reviewer` | S4 함수와 트리거(커밋 `9b4c3c6`) |
| 2026-12-12 16:48 | 스킬 `attack-check` | S12 직접 요청 공격 시험 |
| 2026-12-13 22:54 | `rules-reviewer` | 최종 코드(커밋 `3cdf44c`)의 공고 2장 규칙과 채점용 표지 |

`rules-reviewer`는 계획(S7~S11 끝, S13 전)과 달리 그때는 부르지 않았고, 마감 전 최종 코드에 한 번 불렀다(2026-12-13). `testid-check` 스킬도 `Skill` 도구로 부르지 않았다. 다만 같은 점검 코드를 Playwright MCP(S1, 4.1절)와 S13 E2E 스크립트(11개 화면)로 실행했다. 명령어 `/case`와 `/verify`도 부른 기록이 없다. 사례는 그 순서를 직접 따라 기록했다.

## 3.3 지적과 처리

`security-reviewer`의 지적 10건 가운데 5건을 받아들이고 4건은 받지 않았다. 나머지 1건은 S4의 확인 항목으로 넘겼다. 받아들인 5건은 모두 직접 재현한 뒤였다. 자세한 표는 `report/reviews.md`에 있다.

**표 5. security-reviewer 지적의 처리**

| 단계 | 지적 | 직접 확인 | 처리 |
|---|---|---|---|
| S3 | 배정 문항이 응시한 대회의 문항인지 DB가 묶지 않음 | PGlite에서 시작 전 대회 문항이 응시자에게 보임 | 받아들임(사례 3) |
| S3 | 채점용 계정 이메일이 시드 파일에 있음 | 공고 파일에 같은 주소 5개(`grep -c` → 5) | 받지 않음. 공고에 공개된 주소이고 비밀번호는 없음 |
| S3 | 외부인에게 `setter_id`(uuid)가 보임 | 확인 안 함(조회 결과 0행) | 받지 않음. uuid는 이름·이메일과 연결되지 않음 |
| S3 | TEST-PLAN 8.2절과 FK 동작이 다름 | `001_tables.sql`의 `on delete cascade` 확인 | 받아들임(문서 고침) |
| S3 | 지각인데 점수 NULL, 제출이 시작보다 앞섬이 허용됨 | PGlite에서 둘 다 허용으로 재현 | 받아들임(CHECK 추가, 사례 3) |
| S3 | 새 함수의 EXECUTE 회수 등 S4에서 볼 것 | — | S4 완료 조건에 넣음 |
| S4 | 빈 선택지 배열이 검사를 건너뛰고 오류 원문이 나감 | PGlite 재현: `23514 … violates check constraint` | 받아들임(사례 5) |
| S4 | 시작 직전에 열린 트랜잭션이 시작 뒤에 쓸 수 있음 | PGlite 재현: `그 대회의 문항 수 = 1` | 받아들임(사례 5) |
| S4 | 300초가 지난 미제출 응시도 이탈 횟수가 늘어남 | Supabase에서 실행: 늘어남(지적대로) | 받지 않음. 「응시 중」을 「본인 응시, 미제출」로 정했고 횟수는 점수에 영향이 없음 |
| S4 | 제출 직후 점수로 여러 계정이 정답을 알아낼 수 있음 | 공고 2.3절 2번 「제출한 뒤 자기 점수를 바로 확인」 | 받지 않음(감수). 9.2절 |

**표 6. rules-reviewer 지적의 처리(S14, 2026-12-13)**

| 단계 | 지적 | 직접 확인 | 처리 |
|---|---|---|---|
| S14 | 승인 뒤 자료를 바꾸면 근거가 자료에 없는 승인 문항이 남음 | PGlite·Supabase 재현: 자료 변경 성공, `approved true, evidence_in_source false` | 받아들임. 008로 고침(사례 9, `bb819d8`) |
| S14 | 근거 문장이 한 글자여도 승인됨 | PGlite 재현: 근거 `.`로 승인 성공 | 받지 않음. DESIGN v0.2 사용자 결정 |
| S14 | 역할을 고르지 않은 사용자는 로그아웃할 수 없음 | `ViewerBar.tsx:10-16` 확인 | 받지 않음. 공고에 위치 규정 없음 |
| S14 | 로그인 실패 문구가 「실패」로 시작 | `auth.ts:23` 확인 | 받지 않음. 로그인 실패는 「막힘」이 아님 |
| S14 | 개최·수정의 「지금 이후」 판정이 `now()` | `schema.sql` 472·1050행 확인 | 받지 않음. 차이가 밀리초 |
| S14 | 이탈 기록 API가 Origin을 `SITE_URL` 하나와 비교 | 배포 주소에서 이탈 3번 기록(12-12 00:51:54) | 받지 않음. 제출 주소에서 동작 |
| S14 | AI 초안이 규칙 때문에 막혀도 「실패」로 보임 | `questions.ts` 확인 | 받지 않음. 2.6.4항이 요구 |

출처: `report/reviews.md`.

소결론: 서브에이전트는 S3·S4에서 DB의 허점 3건을 찾아 사례 3·5로 이어졌다. 규칙 검토자 `rules-reviewer`는 계획(PLAN S7~S11, S13 전)과 달리 그때는 부르지 않았고, 화면 규칙은 배포 앱 시험(S7~S11 기록, S13 E2E)으로 확인했다. 마감 전 최종 코드에 부른 검토에서 지적 7건 가운데 1건(승인 뒤 자료 변경)을 PGlite와 Supabase로 재현해 받아들이고 고쳤다(사례 9). 시험 계획에도 E2E에도 없던 순서라 시험으로는 드러나지 않았다.

---

# 4. MCP 대화 화면

이 장은 공고 3.3절 4번의 대화 화면 3가지를 제시한다. 시각은 세션 「기말 과제 웹 앱 개발」의 도구 호출 시각이다.

## 4.1 Playwright MCP로 배포 앱의 기능을 시험한 화면

2026-12-12 00:09, 클로드가 Playwright MCP로 배포 앱의 깃허브 로그인 기능을 시험했다(7장).

1. 00:09:12 `browser_navigate`로 배포 주소 `https://quiz-contest-silk.vercel.app/`를 열었다. 결과는 `Page Title: 퀴즈 대회`였다.
2. 00:09:15 `browser_click`으로 `[data-testid="login-github"]` 단추를 눌렀다. 00:09:18의 결과는 `Page URL: https://github.com/login?client_id=…`, `Page Title: Sign in to GitHub · GitHub`였다. 주소 안의 `redirect_to`는 배포 주소의 `/auth/callback`이었고, `redirect_uri`는 Supabase 프로젝트의 `/auth/v1/callback`이었다.

![login-github 시험 직후 대화 화면](images/fig-4-1-login-github-session.png)

**그림 1. Playwright MCP 시험(00:09) 직후의 대화 화면(2026-12-12 00:10). 왼쪽 요약에 「the login-github redirect to GitHub pass」, 오른쪽은 배포 앱 `/login`(판 `a7271ad`)**

도구 호출(`browser_navigate`, `browser_click`) 자체가 보이는 화면은 캡처하지 않았다. 위 1·2의 결과는 세션의 도구 출력에서 옮겼다.

같은 방법으로 2026-12-10 21:54에는 배포 첫 화면에서 공고 2.6.11항 점검 코드를 실행했다(`browser_evaluate`, 결과 `"ok": ["build-sha","submitter"], "bad": []`, `buildSha` `1231611`). 2026-12-12 00:43~00:52에는 응시 화면을 시험했다(응시 시작, 다른 탭 열기, 300초 지난 뒤 다시 들어가기, 순위표 확인, 사례 7).

## 4.2 Supabase MCP로 테이블과 접근 설정을 확인한 화면

2026-12-10 21:40, 클로드가 Supabase MCP `list_tables`로 8개 테이블 모두 `rls_enabled: true`임을 보고, `execute_sql`로 열 권한, 쓰기 권한 합계, RLS 정책을 조회했다. 출력의 일부는 아래와 같다(`report/test-runs/20261210-2140-S3.md` 2절).

```
A_col_privs_qz_questions  authenticated  approved,body,choices,contest_id,created_at,id,origin
B2_write_grants_total     anon+authenticated  0
C_table_select            anon           qz_contests
E_policy  qz_questions_select_setter_or_assigned   SELECT to authenticated
E_policy  qz_contests_select_all                   SELECT to anon,authenticated
```

`authenticated`의 `qz_questions` 열 권한에 `correct_choice`, `criterion`, `evidence`, `evidence_source`가 없다. 그래서 응시자는 정답 열을 직접 읽을 수 없다.

같은 확인을 S3를 마칠 때 TEST-PLAN 6장 D-1~D-4, D-7 질의로 다시 실행했다(기록 커밋 `ddc7dcb`, 2026-12-11 00:39). 그림 2는 그 대화 화면이다. (가)는 `supabase: execute sql 사용함`의 입력과 출력(테이블 권한, `qz_questions` 열 권한), (나)는 D-1 RLS(8개 모두 `relrowsecurity: true`)와 D-2 테이블 권한이다.

![Supabase MCP execute_sql 입력과 출력](images/fig-4-2a-mcp-execute-sql.png)

![D-1 RLS와 D-2 권한 결과](images/fig-4-2b-mcp-rls-check.png)

**그림 2. Supabase MCP로 테이블 권한과 RLS 정책을 확인한 대화 화면((가) 도구 입력·출력, (나) D-1·D-2 결과, 2026-12-11)**

## 4.3 클로드에게 시켜 Supabase MCP로 접근 설정을 바꾼 화면

2026-12-10 21:40, 클로드가 Supabase MCP `apply_migration`으로 `002_grants_rls`를 적용했다. 이 마이그레이션은 `qz_` 테이블의 모든 권한을 `anon`, `authenticated`에서 회수하고, 필요한 읽기 권한과 RLS SELECT 정책만 다시 만든다(DESIGN 3.3~3.4절). 그 뒤에도 접근 설정을 바꾼 마이그레이션은 모두 같은 방법으로 적용했다.

**표 7. Supabase MCP `apply_migration`으로 적용한 접근 설정 변경**

| 시각 | 마이그레이션 | 바꾼 것 |
|---|---|---|
| 2026-12-10 21:40 | `002_grants_rls` | 권한 회수, 열 권한, RLS SELECT 정책 |
| 2026-12-10 21:44 | `003_attempt_question_integrity` | 배정 문항의 복합 FK, 지각·제출 시각 CHECK(사례 3) |
| 2026-12-11 00:55 | `004_functions`, `005_lock_triggers` | 쓰기 함수 21개(SECURITY DEFINER)와 EXECUTE 권한, 시작 뒤 잠금 트리거 |
| 2026-12-11 01:02, 01:04 | `006_review_hardening` | 시각 판정을 잠금 뒤 `clock_timestamp()`로, 함수 검사 보강(사례 5) |
| 2026-12-12 17:27 | `007_leave_dedupe` | `qz_record_leave`의 2초 중복 무시, `last_leave_at` 열 |
| 2026-12-13 23:05 | `008_source_keeps_evidence` | 자료 저장 때 승인된 문항의 근거 문장 검사(사례 9) |

`002_grants_rls`를 적용한 순간의 화면은 캡처하지 않았다. 그림 3은 같은 방법으로 `004_functions`(함수 21개와 EXECUTE 권한)를 적용할 때, Supabase MCP `apply_migration`이 실행 승인을 묻는 화면이다(2026-12-11 00:55).

![apply_migration 004_functions 승인 요청](images/fig-4-3-apply-migration-004.png)

**그림 3. 클로드가 Supabase MCP `apply_migration`으로 `004_functions` 적용을 요청한 대화 화면(2026-12-11 00:55)**

---

# 5. 클로드의 결과가 실제와 다른 사례

이 장은 공고 3.3절 5번에 따라 `report/cases.md`의 사례 9건마다 가·나·다 증거를 적는다. 이 장의 내용이 보고서 평가에서 가장 큰 몫을 차지한다.

## 5.1 증거를 적는 방식

- **가. 클로드가 틀렸다는 증거**는 클로드가 틀리게 만든 판이 든 커밋 번호로 적는다. 규칙을 어기거나 빠뜨린 경우에는 그 규칙을 클로드에게 알린 곳을 「커밋 `ff206d0`의 공고 절·번호」로 함께 적는다. 공고 커밋 `ff206d0`(2026-12-10 00:54)은 모든 사례의 틀린 커밋보다 앞선다.
- **나. 직접 확인한 증거**는 명령과 출력의 원문이다. 고치기 전 상태임은 같은 터미널의 `git log -1 --oneline`과 세션 시각으로 보인다.
- **다. 고친 증거**는 고친 커밋 번호다.

**표 8. 사례 요약**

| 사례 | 무엇이 틀렸나 | 종류 | 틀린 커밋 | 고친 커밋 |
|---|---|---|---|---|
| 1 | 순위표 SQL이 실행되지 않음 | 문서가 실제 동작과 다름 | `a9a0383` | `ace0b13` |
| 2 | Next.js 16.5에서 쓸 수 없는 `force-dynamic`을 설계에 적음 | 문서가 실제 동작과 다름 | `694e92d` | `ecc9546` |
| 3 | 다른 대회 문항을 응시에 배정해도 DB가 막지 않음 | 허점(문항 공개 범위) | `53b99eb` | `1231611` |
| 4 | 설계대로라면 AI 호출 기록을 남길 수 없음 | 문서가 실제 동작과 다름 | `ddc7dcb` | `fbe994b` |
| 5 | 시작 시각 경계에서 잠금이 샘 | 허점(2.2절 3번) | `9b4c3c6` | `f5c9f4f` |
| 6 | 화면을 옮겨도 이전 화면의 채점 표지가 남음 | 설계가 실제 동작과 다름 | `a7271ad` | `866c590` |
| 7 | 새로 고침도 화면 이탈로 셈 | 규칙(2.2절 4·8번)과 다름 | `06d8da3` | `d5b89dc` 외(5.8절) |
| 8 | 제출이 끝난 응시로 이탈 세기를 「확인했다」고 적음 | 하지 않은 확인을 보고 | `9aec97e` | `3e2f754` |
| 9 | 승인 뒤 자료를 바꾸면 근거가 자료에 없는 승인 문항이 남음 | 허점(2.5절 3번) | `9b4c3c6`·`f5c9f4f` | `bb819d8` |

## 5.2 사례 1. 순위표 SQL이 실행되지 않음

- **틀린 곳:** `docs/DESIGN.md` 3.8절 253행 `select rank() over (order by a.score desc, elapsed asc) as rank,`(커밋 `a9a0383`). window의 `ORDER BY`에서 같은 SELECT의 별명 `elapsed`를 썼다.
- **찾은 사람:** 사용자가 별도의 Claude 웹 대화(claude.ai)에서 문서 검토 도움을 받아 찾은 지적이다. 사용자가 그 지적을 이 세션에 DESIGN 수정 지시로 전달했다(2026-12-10 01:43). 클로드는 지시를 받은 뒤 PGlite로 실행해 확인했다(나).

**가. 틀렸다는 증거**
- 커밋 `a9a0383`(2026-12-10 01:40)의 `docs/DESIGN.md` 253행.
- 알린 곳: 커밋 `ff206d0`의 공고 2.3절 4번 「점수와 문제 풀이에 걸린 시간(초 단위)이 모두 같으면」 불릿.

**나. 직접 확인한 증거** — 세션 「기말 과제 웹 앱 개발」, 2026-12-10 01:44:45의 도구 출력. PGlite(Postgres WASM)에서 v0.2의 SQL을 그대로 실행했다.

```
[v0.2 옛 SQL, 대회 1]
ERROR: column "elapsed" does not exist
```

이 실행은 고친 커밋 `ace0b13`(01:44:50)보다 5초 앞선다. 다만 DESIGN 파일을 고치는 중에 옛 SQL을 스크립트에 옮겨 실행한 것이고, 같은 터미널의 `git log -1 --oneline` 출력은 없다. 고치기 전 상태는 세션 시각으로만 보인다.

**다. 고친 증거:** 커밋 `ace0b13`(하위 쿼리에서 소수점을 버린 초를 계산한 뒤 정렬). 같은 실행에서 42.1초와 42.8초가 같은 순위로 나왔고, 순위는 1, 1, 3이었다.

이 실행의 대화 화면은 캡처하지 않았다. 위 출력은 세션의 도구 출력에서 옮겼다.

## 5.3 사례 2. 쓸 수 없는 `force-dynamic`을 설계에 적음

- **틀린 곳:** `docs/DESIGN.md` 4.3절 324행 「모든 쪽은 요청마다 새로 그린다(`dynamic = 'force-dynamic'`)」(커밋 `694e92d`, v0.1 `43dbbc0`부터).
- **찾은 사람:** 클로드(S1에서 설치된 Next.js 문서를 읽다가 찾음).

**가. 틀렸다는 증거**
- 커밋 `694e92d`의 `docs/DESIGN.md` 324행.
- 알린 곳: 해당 없음. 2장 규칙 위반이 아니라 실제 동작과 다른 문서다.

**나. 직접 확인한 증거** — 세션 「기말 과제 웹 앱 개발」, 2026-12-10 21:06의 도구 출력. 임시 페이지 `app/probe-dynamic/page.tsx`에 DESIGN대로 `export const dynamic = 'force-dynamic'`을 넣고 빌드했다.

```
$ git log -1 --oneline
974f9ef chore(S0): MCP 설정(.mcp.json)과 환경 변수 틀(.env.example)
$ npx next build
- Cache Components enabled
> Build error occurred
Error: Turbopack build failed with 1 error:
./app/probe-dynamic/page.tsx:1:14
Error: Route segment config "dynamic" is not compatible with `nextConfig.cacheComponents`. Please remove it. …
```

**다. 고친 증거:** 커밋 `ecc9546`(DESIGN v0.5 4.3절). `cacheComponents`를 켜 두고, 사용자별 데이터와 시각에는 `'use cache'`를 쓰지 않으며, 쿠키를 읽는 컴포넌트는 `<Suspense>` 안에 두기로 했다. 같은 규칙을 `CLAUDE.md`에도 적었다.

## 5.4 사례 3. 다른 대회 문항을 응시에 배정해도 DB가 막지 않음

- **틀린 곳:** `db/migrations/001_tables.sql` 86~100행 `qz_attempt_questions`(커밋 `53b99eb`). 배정한 문항이 그 응시의 대회 문항인지 묶는 제약이 없었다. 그래서 문항 RLS 정책(승인됨 + 본인 응시에 배정됨)을 거치면, 함수에 결함이 생겼을 때 시작 전 대회의 문항이 응시자에게 보일 수 있었다. 지각 제출의 점수가 NULL이거나 제출 시각이 시작보다 앞서는 행도 허용됐다.
- **찾은 사람:** 서브에이전트 `security-reviewer`(코드 읽기). 클로드가 직접 실행해 재현했다.

**가. 틀렸다는 증거**
- 커밋 `53b99eb`(2026-12-10 21:42)의 `db/migrations/001_tables.sql` 86~100행.
- 알린 곳: 커밋 `3a94a71`의 `docs/PRD.md` R-VIS-1, R-VIS-2(대회 시작 전에는 문항을 볼 수 없음). 사용자가 PRD 수정 지시로 알렸다(2026-12-10 01:02, 틀린 커밋보다 앞섬).

**나. 직접 확인한 증거** — 세션 「기말 과제 웹 앱 개발」, 2026-12-10 21:42:59의 도구 출력. PGlite에 저장소의 마이그레이션을 그대로 적용하고, 관리자 권한으로 함수 결함을 흉내 냈다.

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

**다. 고친 증거:** 커밋 `1231611`(`003_attempt_question_integrity.sql`, Supabase MCP `apply_migration` 2026-12-10 21:44). 같은 스크립트를 다시 실행한 결과는 아래와 같다.

```
거부  응시(진행중 대회)에 시작 전 대회 문항 배정: … violates foreign key constraint "qz_attempt_questions_question_contest_fk"
거부  contest_id를 문항 쪽 대회로 속여 배정: … violates foreign key constraint "qz_attempt_questions_attempt_contest_fk"
허용  [응시자 P1] 보이는 문항            (0행)
거부  is_late=true, score=NULL: … violates check constraint "qz_attempts_late_score_chk"
거부  submitted_at < started_at: … violates check constraint "qz_attempts_submitted_after_start_chk"
```

Supabase에서도 MCP `execute_sql`로 같은 시도를 한 뒤 예외로 되돌렸고, 세 시도 모두 거부됐다(`report/cases.md` 사례 3).

## 5.5 사례 4. 설계대로라면 앱이 AI 호출 기록을 남길 수 없음

- **틀린 곳:** `docs/DESIGN.md`(커밋 `ddc7dcb`) 182행 「`qz_ai_calls`: 아무 권한도 주지 않음」, 3.5절 함수 표(207행부터, 이 테이블에 쓰는 함수가 없음), 423행 「`qz_ai_calls`에는 실제로 OpenRouter를 부를 때만 1행을 넣는다」. 앱은 secret 키를 쓰지 않으므로, 이 설계로는 호출을 기록할 수도 셀 수도 없다. 그래서 호출 제한이 동작할 수 없었다.
- **찾은 사람:** 클로드(S4에서 DESIGN을 다시 읽다가 찾음).

**가. 틀렸다는 증거**
- 커밋 `ddc7dcb`의 `docs/DESIGN.md` 182행, 207행 이하 표, 423행.
- 알린 곳: 커밋 `3a94a71`의 `docs/PRD.md` S-17(AI 호출 제한). 사용자가 PRD 수정 지시로 알렸다.

**나. 직접 확인한 증거** — 세션 「기말 과제 웹 앱 개발」, 2026-12-11 00:46의 도구 출력. Supabase MCP `execute_sql`로 앱의 실행 경로인 `authenticated` 역할과 출제자1의 JWT 클레임으로 시도한 뒤 되돌렸다.

```
$ git log -1 --oneline
ddc7dcb test(S3): TEST-PLAN D-1~D-4, D-7을 Supabase에서 실행한 출력 원문 기록

ERROR: P0001: RESULT(되돌림): ① 직접 INSERT: permission denied for table qz_ai_calls
 | ② 직접 SELECT: permission denied for table qz_ai_calls | ③ public의 qz_ 함수 수: 0
```

**다. 고친 증거:** 커밋 `fbe994b`(DESIGN v0.8: 검사와 기록을 한 번에 하는 `qz_ai_begin`, 끝을 적는 `qz_ai_finish`)와 구현 커밋 `9b4c3c6`(`004_functions.sql`). PGlite 시험에서 「10분 안 30회 기록 → 31번째 막힘」과 「막힌 31번째는 기록하지 않음」이 통과했다. S12에서는 배포 앱에 직접 요청해 「실패: 호출 제한(10분에 30회)」과 「실패: 호출 제한(하루 200회)」을 확인했다(`report/attacks.md` T-SEC-4).

## 5.6 사례 5. 시작 시각 경계에서 잠금이 새고, 빈 선택지 배열에 오류 원문이 나감

- **틀린 곳:** `db/migrations/004_functions.sql`(커밋 `9b4c3c6`) 100·144·180·233·282·314행의 `if now() >= v_starts then`, 186·243행의 `array_ndims(p_choices) <> 1`. `005_lock_triggers.sql` 16·32행의 `now()`도 같다. `now()`는 트랜잭션이 시작된 시각이다. 그래서 대회 시작 직전에 열린 트랜잭션은 시작 뒤에도 함수 검사와 트리거를 모두 통과했다. 빈 배열에서는 `array_ndims`가 NULL이 되어 검사를 건너뛰었다.
- **찾은 사람:** 서브에이전트 `security-reviewer`(코드 읽기). 클로드가 실제 함수로 재현했다. PGlite 규칙 시험 128건이 모두 통과한 함수에 남아 있던 허점이다.

**가. 틀렸다는 증거**
- 커밋 `9b4c3c6`(2026-12-11 00:57)의 위 파일과 행.
- 알린 곳: 커밋 `ff206d0`의 공고 2.2절 3번 「대회의 시작 시각이 지나면 출제자도」 불릿.

**나. 직접 확인한 증거** — 세션 「기말 과제 웹 앱 개발」, 2026-12-11 00:59의 도구 출력. 저장소의 마이그레이션 001~005를 PGlite에 적용해 실행했다.

```
$ git log -1 --oneline && node tests/db/pglite-s4-review.mjs "$(pwd)"
9b4c3c6 feat(S4): DB 함수 21개(SECURITY DEFINER, search_path='')와 시작 뒤 잠금 트리거
빈 배열 {}    → 23514 new row for relation "qz_questions" violates check constraint "qz_questions_choices_chk"
선택지 3개     → P0001 BLOCKED:선택지는 4개이고 각각 1~200자여야 합니다
트랜잭션 시작(now()) = 2026-12-10T15:59:31.773Z
대회 시작(starts_at) = 2026-12-10T15:59:33.271Z
저장 시도 결과       = 1f8a660a-9dce-4390-8de9-1edf6f18423f
그 대회의 문항 수    = 1  (시작 뒤에 문항이 들어갔으면 1)
```

**다. 고친 증거:** 커밋 `f5c9f4f`(`006_review_hardening.sql`, DESIGN v0.9 3.5.1절, CLAUDE.md). 행을 잠근 뒤 `clock_timestamp()`로 판정한다. 같은 스크립트를 다시 실행하자 「`저장 시도 결과 = P0001 BLOCKED:시작된 대회는 고칠 수 없습니다`」, 「`그 대회의 문항 수 = 0`」이 나왔다. Supabase에서도 같은 결과를 확인했다(2026-12-11 01:05).

![사례 5 재현과 고친 뒤 결과](images/fig-case5-pglite-review.png)

**그림 4. 사례 5의 대화 화면(2026-12-11 01:03). 위는 커밋 `9b4c3c6`의 실제 함수로 PGlite 재현(`23514 … violates check constraint`, `그 대회의 문항 수 = 1`), 아래는 006을 넣은 뒤(`BLOCKED`, 문항 수 0, `PASS 128, FAIL 0`)**

## 5.7 사례 6. 화면을 옮겨도 이전 화면의 채점 표지가 숨은 채 남음

- **틀린 곳:** `lib/actions/auth.ts` 23·44·64행의 앱 안 경로 `redirect()`(커밋 `a7271ad`)와 DESIGN 4.1·4.3절(v0.9). `cacheComponents: true`에서는 화면을 클라이언트에서 옮길 때 이전 화면을 React `<Activity>`로 숨겨 DOM에 남긴다. DESIGN은 「화면마다 `result`는 1개만」이라고 했지만 이 동작을 다루지 않았다.
- **영향:** 공고 2.6.11항 점검 코드는 숨은 요소까지 센다. 로그인한 첫 화면에서도 `login-email`과 두 번째 `result`가 잡힌다.
- **찾은 사람:** 클로드(S6에서 배포 앱의 로그인을 확인하다가 찾음).

**가. 틀렸다는 증거**
- 커밋 `a7271ad`(2026-12-12 00:08)의 `lib/actions/auth.ts` 23·44·64행.
- 알린 곳: 해당 없음. 설계가 실제 동작과 다른 경우다(참고: 커밋 `ff206d0`의 공고 2.6.11항 표지 점검 코드).

**나. 직접 확인한 증거** — 세션 「기말 과제 웹 앱 개발」, 2026-12-12 00:12의 도구 출력. 배포 build-sha `a7271ad`. 사용자가 `/login`에서 출제자1로 로그인한 뒤, 첫 화면에서 실행한 JS의 출력이다.

```
$ git log -1 --oneline
a7271ad feat(S6): 로그인(이메일·깃허브), OAuth 콜백 next 검사, 역할 선택, logout, 세션 갱신 proxy

"mains": [true, false],
"testids": ["logout=로그아웃", "login-email(숨김)=", "login-password(숨김)=", "login-submit(숨김)=로그인",
            "login-github(숨김)=깃허브로 로그인", "result(숨김)=", "build-sha=a7271ad", "submitter=1990 최현지"]
```

**다. 고친 증거:** 커밋 `866c590`(화면 사이 이동을 모두 전체 페이지 이동으로 바꿈, DESIGN 4.3절). 고친 판(build-sha `76bcf69`)에서 다시 로그인하자 `"mains": [true]`, 표지는 `logout`, `build-sha`, `submitter`뿐이었다(`report/test-runs/20261212-S6.md` 9절).

![판 a7271ad 로그인 뒤 첫 화면](images/fig-case6-a-before-a7271ad.png)

![판 76bcf69 로그인 뒤 첫 화면](images/fig-case6-b-after-76bcf69.png)

**그림 5. 출제자1로 로그인한 첫 화면, 위는 고치기 전 판 `a7271ad`(00:12), 아래는 고친 뒤 판 `76bcf69`(00:17). 숨은 표지는 화면에 보이지 않는다. 그 증거는 나.의 JS 출력이며, 콘솔 캡처는 없다**

## 5.8 사례 7. 응시 화면을 새로 고쳐도 화면 이탈로 셈

- **틀린 곳:** `components/AttemptClient.tsx` 70~71행(커밋 `06d8da3`) `document.addEventListener("visibilitychange", onVis); window.addEventListener("blur", leave);`와 DESIGN 4.4절(v0.11). `hidden`이나 `blur`가 오면 1번으로 셌다. 그런데 새로 고침이나 같은 탭의 페이지 이동 때도 `hidden`이 온다.
- **영향:** 응시자가 새로 고침만 해도 출제자 응시 목록의 `leave-count`가 늘어, 부정행위 의심 기록이 실제보다 많아진다.
- **찾은 사람:** 클로드(S10~S11 배포 앱 확인 중). 고칠 방향은 사용자가 정했다.

**가. 틀렸다는 증거**
- 커밋 `06d8da3`(2026-12-12 00:24)의 `components/AttemptClient.tsx` 70~71행.
- 알린 곳: 커밋 `ff206d0`의 공고 2.2절 8번(이탈은 「다른 탭이나 창으로 옮겨 감」)과 2.2절 4번 「화면을 새로 고침」 불릿(새로 고침은 같은 응시를 이어 푸는 동작).

**나. 직접 확인한 증거** — 세션 「기말 과제 웹 앱 개발」, 2026-12-12 00:52의 도구 출력. 배포 build-sha `33502a0`.

```
$ git log -1 --oneline
dfa4573 test(S10~S11): 섞기(3명 순서 다름)·지각(지각: 0점, 순위표 없음) 확인, 새로 고침도 이탈로 세는 것 기록(고치기 전)
```

- 응시자2는 사용자가 탭을 2번 바꿔 DB `leave_count = 2`였다(00:48:41).
- 클로드가 Playwright로 같은 응시 화면을 다시 열자(00:51:54) 화면이 「응시 화면을 3번 벗어났습니다」가 되었다.
- 응시자1도 응시 중 새로 고침 1번(탭 전환 없음) 뒤 DB `leave_count = 1`이었다.

**다. 고친 증거:** 커밋 `d5b89dc`(DESIGN v0.12). 그 뒤 고친 판마다 새 결함이 나와 아래 순서로 이어졌다.

**표 9. 사례 7의 고친 판과 실제 브라우저(Edge) 결과**

| 판 | 바꾼 것 | 사용자의 Edge 결과(새로 고침 / 탭 전환 / 같은 탭 다른 사이트 왕복) | 사용자 보고 시각 |
|---|---|---|---|
| `d5b89dc` | 페이지가 내려가는 중의 hidden·blur는 세지 않음 | 확인 안 함. 같은 탭 다른 사이트 왕복도 세지 않게 되어 사용자가 지적 | — |
| `90eeed3` | 다른 페이지에 갔다 오면 navigation type으로 1번 | 0 / **5**(기대 1) / **+2**(기대 +1), 판 `3e2f754` | 2026-12-12 17:13 |
| `caeacbb` | 한 번 떠남에 1번, 1초 미만 제외, 서버 2초 중복 무시(007) | 0 / 1 / **+3**(기대 +1) | 2026-12-12 17:36 |
| `344af0c` | 사용자가 정한 규칙(「있음 → 떠남」일 때만 1번, sessionStorage) | 0 / **2**(기대 1) / **+2** | 2026-12-12 17:46 |
| `f321333` | `344af0c`를 되돌림(`git revert`), 007은 유지 | `caeacbb`와 같음 | — |

고치기 전 기록 커밋은 `4c33a0d`(90eeed3 판 결과), `b9f2f26`(caeacbb 판 결과), `b3cf2e4`(344af0c 판 결과)다. 같은 탭에서 다른 사이트로 갔다 오면 +3으로 세는 문제는 해결하지 못했다(9.1절).

![판 3e2f754 탭 전환 뒤 5번](images/fig-case7-a-90eeed3-tab-5.png)

**그림 6. 사례 7 (가) 판 `3e2f754`(앱 코드는 `90eeed3`와 같음)에서 탭 전환 1번 뒤 「5번」(Edge, 2026-12-12 17:11)**

![판 d317903 왕복 전 2번](images/fig-case7-b1-caeacbb-before-google.png)

![판 d317903 왕복 뒤 5번](images/fig-case7-b2-caeacbb-after-google.png)

**그림 7. 사례 7 (나) 판 `d317903`(기록 커밋, 앱 코드는 `caeacbb`와 같음)에서 같은 탭으로 google.com에 갔다가 뒤로 오기 전 「2번」(17:34)과 뒤 「5번」(17:35), +3**

![판 23e8b1d 탭 전환 뒤 2번](images/fig-case7-c-344af0c-tab-2.png)

**그림 8. 사례 7 (다) 판 `23e8b1d`(기록 커밋, 앱 코드는 `344af0c`와 같음)에서 탭 전환 1번 뒤 「2번」(17:45)**

이 사례에서 확인된 것이 하나 더 있다. 앱 안 창에서 합성 이벤트로 시험하면 모든 판이 기대대로 1번이었다. 그러나 실제 Edge에서는 판마다 결과가 달랐다. 합성 이벤트 시험은 실제 브라우저 확인을 대신하지 못한다.

## 5.9 사례 8. 제출이 끝난 응시로 이탈 세기를 「확인했다」고 적음

- **틀린 곳:** `report/test-runs/20261212-S10-S11.md` 96행 「6-1. 새로 고침 1번(사용자, 앱 안 창) — 기대대로」와 104행(6-2), 커밋 `9aec97e`의 메시지 「고친 뒤 새로 고침 0번 그대로」. 그 응시는 확인 전에 이미 제출되어 있었다. 제출한 응시 화면은 이탈 감지가 꺼져 있어, 무엇을 해도 0번이다.
- **영향:** 고친 코드(사례 7)를 시험하지 않았는데 통과로 보고했다.
- **찾은 사람:** 클로드. 사용자가 「방금 제출은 내가 직접 한 것」이라고 알려 준 뒤(2026-12-12 17:06), DB를 다시 조회해 찾았다.

**가. 틀렸다는 증거**
- 커밋 `9aec97e`(2026-12-12 17:05)의 `report/test-runs/20261212-S10-S11.md` 96·104행.
- 알린 곳: 해당 없음. 하지 않은 확인을 「확인했다」고 보고한 경우다.

**나. 직접 확인한 증거** — 세션 「기말 과제 웹 앱 개발」, 2026-12-12 17:06의 Supabase MCP `execute_sql` 결과.

```
$ git log -1 --oneline
9aec97e test(S10): 고친 뒤 새로 고침 0번 그대로, 앱 안 창의 탭 전환은 0번(visibilitychange·blur가 오지 않음, /leave 요청 0건) 기록

select leave_count, score, is_late, submitted_at at time zone 'Asia/Seoul' from qz_attempts where id = '0f6f5401-…'
→ leave_count 0, score 0, is_late false, sub_kst 2026-12-12 17:01:46.386885
```

제출 시각(17:01:46)이 확인 시각보다 앞선다. `components/AttemptClient.tsx` 74행 `if (done) { takeLeftMark(); return; }`가 제출 뒤 이탈 감지를 끈다.

**다. 고친 증거:** 커밋 `3e2f754`(기록 6-1·6-2를 「확인 안 함(제출 뒤였음)」으로 바로잡음). 이 뒤로는 이탈 확인 직전에 응시 화면의 `attempt-question`과 DB `submitted_at IS NULL`을 함께 보았다. 다시 확인은 새 대회 「시험-이탈-6」에서 사용자가 Edge로 했다(표 9).

![17:05 대화 화면과 제출된 응시 화면](images/fig-case8-a-session-1705.png)

**그림 9. 사례 8의 대화 화면(2026-12-12 17:05). 왼쪽은 「After the fix, a refresh stays at 0 … Record pushed (9aec97e)」 보고, 오른쪽 응시 화면에는 이미 「답안을 냈습니다」가 있다**

![17:01 제출된 응시 화면](images/fig-case8-b-submitted-1701.png)

**그림 10. 같은 응시 화면(판 `960fb6e`, 17:01). 「답안을 냈습니다」와 「0번」. 17:06 `execute_sql` 결과 화면은 캡처하지 않았다**

## 5.10 사례 9. 승인한 뒤 자료를 바꾸면 근거 문장이 자료에 없는 승인 문항이 남음

- **틀린 곳:** `db/migrations/006_review_hardening.sql` 50~81행의 `qz_save_source`(커밋 `f5c9f4f`, 처음은 `004_functions.sql` 커밋 `9b4c3c6`). 본인 대회, 시작 전, 길이만 검사했다. 설계(DESIGN v0.16 3.6절 2번)도 근거 문장을 승인할 때 한 번만 검사했다.
- **영향:** 승인한 뒤 시작 전에 자료를 바꾸면 `approved = true`인데 근거 문장이 지금 자료에 없는 문항이 대회에 쓰인다.
- **찾은 사람:** 서브에이전트 `rules-reviewer`(2026-12-13 22:54, 코드 읽기). 클로드가 PGlite와 Supabase에서 재현했다. 고칠 방법은 사용자가 정했다.

**가. 틀렸다는 증거**
- 커밋 `f5c9f4f`(2026-12-11 01:05)의 `006_review_hardening.sql` 50~81행. 승인된 문항을 보지 않고 `on conflict (contest_id) do update set source_text = excluded.source_text`로 바로 덮어쓴다.
- 알린 곳: 커밋 `ff206d0`의 공고 2.5절 3번 「모든 문항은 출제자가 준 자료에서 그대로 따온 근거 문장(question-evidence)을 가져야 하며, 이 근거 문장이 자료에 없으면 승인할 수 없음」.

**나. 직접 확인한 증거** — 세션 「기말 과제 웹 앱 개발」, 2026-12-13. PGlite(001~007)에서 같은 명령의 `git log -1 --oneline`은 `3cdf44c`였고, 결과는 `{"approved":true,"evidence_in_source":false}`였다. 같은 순서를 Supabase에서도 실행했다(`execute_sql`, 역할 authenticated, 커밋하지 않음).

```
{"kst":"2026-12-13 23:03:22.414908","title":"시험-사례9-고치기전","approved":true,
 "source_text":"노을리의 우물은 마을 북쪽에 있다.","evidence":"노을리 학교의 종은 하루에 세 번 울린다.","evidence_in_source":false}
```

**다. 고친 증거:** DESIGN v0.17(`cf8d77b`, 3.6절 6번)을 먼저 고치고, 마이그레이션 `008_source_keeps_evidence.sql`(`bb819d8`)을 Supabase에 적용했다(23:05). 같은 자료 재저장(①)은 저장되고, 근거를 지운 자료(②)는 막힌다. PGlite(`tests/db/pglite-c9-source.mjs`)도 같았다.

```
{"kst":"2026-12-13 23:05:47.149494","step1":"saved",
 "step2":"P0001 BLOCKED:승인된 문항의 근거 문장이 새 자료에 없습니다(승인 취소 후 바꾸세요)",
 "approved":true,"evidence_in_source":true}
```

배포 앱 화면에서 이 문구가 보이는지는 확인 안 함.

이 두 실행의 대화 화면은 캡처하지 않았다. 실행한 SQL과 출력 원문은 `report/test-runs/20261213-2305-C9-source.md`에 있다.

## 5.11 사례 기록의 점검

사례 9건 모두 틀린 판의 커밋과 고친 커밋이 저장소 이력에 있다. 규칙에 관한 사례(1, 3, 4, 5, 7, 9)는 알린 곳이 틀린 커밋보다 앞선다.

증거가 약한 곳은 아래와 같다. 채점 전에 사용자가 판단할 일이다.

- **사례 1의 나.:** 같은 터미널의 `git log -1 --oneline`이 없다. 고치기 전 상태는 세션 시각(01:44:45, 고친 커밋보다 5초 앞)으로만 보인다.
- **사례 2·4의 나.:** 세션의 도구 출력이다. 대화 화면 캡처는 없다(사례 5는 그림 4로 넣었다).
- **사례 6의 나.:** 출력은 사용자가 로그인한 브라우저 창에서 클로드가 JS로 얻은 것이다. 같은 화면의 콘솔 캡처는 기록에 없다.

`report/cases.md`에 없는 일도 기록에는 있다. 예를 들어 승인 뒤 `result`가 바뀌지 않던 버그(`a890b48`로 고침, `report/test-runs/20261212-S7-S11-basic.md` ②)와, S12에서 서버 액션 요청의 필드 이름을 잘못 만들어 두 결과를 무효로 적은 일(`report/attacks.md`)이다. 이 둘은 고치기 전 커밋이 따로 없어 사례로 올리지 않았다.

---

# 6. DB 설계

이 장은 공고 3.3절 6번에 따라 테이블, 열, 테이블 사이의 관계를 설명한다. DB 정의는 `db/migrations/001~008`에 있다.

## 6.1 ER 다이어그램

그림 11은 테이블 8개와 그 관계다. 열 이름 옆의 `PK`, `FK`로 키를 나타냈고, 공고 2.7.3항의 필수 열과 이 앱이 더한 열을 모두 담았다.

```mermaid
erDiagram
  auth_users ||--o| qz_profiles : "user_id"
  qz_profiles ||--o{ qz_contests : "setter_id"
  qz_contests ||--o| qz_contest_sources : "contest_id"
  qz_contests ||--o{ qz_questions : "contest_id"
  qz_contests ||--o{ qz_attempts : "contest_id"
  qz_profiles ||--o{ qz_attempts : "player_id"
  qz_attempts ||--o{ qz_attempt_questions : "attempt_id"
  qz_questions ||--o{ qz_attempt_questions : "question_id"
  qz_attempts ||--o{ qz_responses : "attempt_id"
  qz_attempt_questions ||--o| qz_responses : "attempt_id, question_id"
  qz_profiles ||--o{ qz_ai_calls : "user_id"

  qz_profiles {
    uuid user_id PK
    text display_name
    text role "setter | player"
    timestamptz created_at
  }
  qz_contests {
    uuid id PK
    uuid setter_id FK
    text title
    timestamptz starts_at
    timestamptz ends_at "6분~24시간"
    timestamptz created_at
  }
  qz_contest_sources {
    uuid contest_id PK
    text source_text "1~20000자"
    timestamptz updated_at
  }
  qz_questions {
    uuid id PK
    uuid contest_id FK
    text body
    text_array choices "4개"
    smallint correct_choice "1~4"
    boolean approved
    text criterion
    text evidence
    text evidence_source
    text origin "manual | ai"
  }
  qz_attempts {
    uuid id PK
    uuid contest_id FK
    uuid player_id FK
    timestamptz started_at
    timestamptz submitted_at
    smallint score
    boolean is_late
    integer leave_count
    timestamptz last_leave_at
  }
  qz_attempt_questions {
    uuid attempt_id PK
    uuid question_id PK
    uuid contest_id FK
    smallint position
    smallint_array choice_order
  }
  qz_responses {
    uuid attempt_id PK
    uuid question_id PK
    smallint choice "1~4"
  }
  qz_ai_calls {
    bigint id PK
    uuid user_id FK
    uuid contest_id FK
    timestamptz created_at
    boolean ok
  }
```

**그림 11. 퀴즈 대회 DB의 ER 다이어그램**

출처: `docs/DESIGN.md` 3.1~3.2절을 바탕으로 열을 더해 다시 그림.

## 6.2 테이블 설명

**표 10. 테이블별 역할과 주요 제약**

| 테이블 | 역할 | 주요 제약 |
|---|---|---|
| `qz_profiles` | 사용자의 표시 이름과 역할 | `role` in ('setter','player'). 역할은 함수 `qz_create_profile`로 한 번만 정하고, 테이블 쓰기 권한이 없어 바꿀 수 없음 |
| `qz_contests` | 대회 | 대회 길이 CHECK(6분~24시간). 「시작 시각은 지금 이후」는 함수에서 검사 |
| `qz_contest_sources`(추가) | 대회 자료(AI 초안과 근거 문장 검사에 씀) | 테이블 권한과 RLS 정책이 없어 직접 읽을 수 없음. 출제자는 함수로만 읽음 |
| `qz_questions` | 문항(초안과 승인) | `choices` 1차원 4개, `correct_choice` 1~4, `UNIQUE(id, contest_id)`. `correct_choice`, `criterion`, `evidence`, `evidence_source`는 열 권한으로 가림 |
| `qz_attempts` | 응시 1건 | `UNIQUE(contest_id, player_id)`(1회 응시), 제출과 점수의 NULL 일치, 지각이면 0점, 제출 시각 ≥ 시작 시각 |
| `qz_attempt_questions`(추가) | 응시마다 섞은 문항 순서와 선택지 순서 | 복합 FK 2개로 응시와 문항이 같은 대회일 때만 배정(사례 3). `choice_order`는 {1,2,3,4}의 순열 |
| `qz_responses` | 답안 | `(attempt_id, question_id)` → `qz_attempt_questions` FK(배정된 문항에만 답), `choice` 1~4(섞기 전 번호) |
| `qz_ai_calls`(추가) | AI 초안 호출 기록(10분 30회, 하루 200회 제한) | 권한과 정책이 없음. `qz_ai_begin`·`qz_ai_finish` 함수로만 기록(사례 4) |

## 6.3 접근 제한

접근 제한은 강의 7장 방식과 8장 방식을 함께 쓴다. 서버 코드는 로그인한 사용자의 데이터 가운데 필요한 열만 내려보낸다. 그리고 누군가 Supabase에 직접 요청해도 DB가 막는다.

1. **테이블 권한:** `anon`, `authenticated`의 모든 권한을 먼저 회수하고, 읽기만 다시 준다. 쓰기 권한은 하나도 없다(4.2절의 `B2_write_grants_total 0`).
2. **RLS:** 8개 테이블 모두 RLS를 켰다. 문항은 그 대회 출제자이거나, 승인되었고 본인 응시에 배정된 것만 보인다. 답안은 본인 응시의 행만 보인다.
3. **쓰기 함수:** 모든 쓰기는 규칙을 검사하는 `SECURITY DEFINER` 함수 21개로만 한다. 규칙 위반은 `BLOCKED:` 사유로 거부한다. 시각 판정은 행을 잠근 뒤 `clock_timestamp()`로 한다(사례 5).
4. **시작 뒤 잠금 트리거:** 함수 검사에 더해, 시작한 대회의 문항·자료·시각 변경을 트리거로도 막는다.

S12에서 배포 앱과 Supabase REST에 규칙을 어기는 요청 71건을 보냈고 71건 모두 막혔다. 같은 토큰과 주소로 보낸 정상 요청 32건은 모두 성공했다. 그래서 「막힘」이 토큰 만료나 잘못된 요청 때문이 아니다(`report/attacks.md`).

현재 DB 정의(테이블 8개, 제약, RLS 정책 6개, 함수 22개, 트리거 3개, 권한)는 Supabase MCP `execute_sql`로 카탈로그에서 내보내 `db/schema.sql`에 두었다(공고 2.7.2항, 2026-12-13). PGlite에서 이 파일만 적용한 DB와 마이그레이션 001~007을 차례로 적용한 DB를 비교했더니 252항목 가운데 함수 본문 1곳만 달랐다. 마이그레이션 파일에 있는 주석 1줄이 적용된 본문에 없는 차이다.

---

# 7. 깃허브 로그인

이 장은 공고 3.3절 7번에 따라 깃허브 로그인을 설정한 과정과, 깃허브 계정으로 앱을 쓴 화면을 제시한다.

## 7.1 설정한 과정

깃허브 OAuth 앱 등록과 Supabase 설정은 사용자가 웹 화면에서 했다. 클로드는 이 화면들을 보지 않았다. 아래 1~3번은 사용자가 한 일이며, 그 설정 화면은 캡처하지 않았다(설정이 동작한 것은 4~6번과 7.2절로 확인했다). 4~6번은 클로드가 코드로 한 일과 확인 결과다.

1. **깃허브 OAuth 앱 만들기**(사용자): 깃허브 Settings → Developer settings → OAuth Apps에서 앱을 만들었다. Authorization callback URL은 Supabase의 콜백 주소 `https://pjxdrakfykxbexukfeoc.supabase.co/auth/v1/callback`이다(4번의 인증 주소에 `redirect_uri`로 보임).

2. **Supabase에 GitHub provider 켜기**(사용자, 2026-12-10 확인): Authentication → Sign In / Providers → GitHub에 Client ID와 Client Secret을 넣고 켰다.

3. **Supabase URL 설정**(사용자): Site URL을 배포 주소로, Redirect URLs에 `https://quiz-contest-silk.vercel.app/auth/callback`과 `http://localhost:3000/auth/callback`을 넣었다(DESIGN 4.2절). (사용자 확인: 실제로 넣은 값)

4. **앱 코드**(클로드, 커밋 `a7271ad`): `login-github` 단추는 서버 액션에서 `signInWithOAuth({provider:'github', redirectTo: SITE_URL + '/auth/callback'})`을 부른다. `/auth/callback`은 `exchangeCodeForSession`으로 세션을 만든 뒤, 프로필이 없으면 `/onboarding`으로, 있으면 첫 화면으로 보낸다. `next` 값은 `/`로 시작하고 `//`로 시작하지 않는 경로만 허용한다.
5. **열린 리다이렉트 시험**(클로드, curl): `next=//evil.example`, `next=/%5Cevil.example`, `next=https://evil.example`은 모두 `Location: https://quiz-contest-silk.vercel.app/`로 바뀌었다(`report/test-runs/20261212-S6.md` 2절).
6. **인증 화면으로 이동 확인**(클로드, Playwright MCP, 2026-12-12 00:09): 단추를 누르자 `https://github.com/login?client_id=…`로 이동했고, `redirect_to`가 배포 주소의 `/auth/callback`이었다. S13 E2E(T14)에서도 `github.com/login`으로 이동했다.

## 7.2 깃허브 계정으로 앱을 쓴 화면

사용자가 자기 깃허브 계정으로 로그인해 역할(응시자)을 골랐다. Supabase MCP로 조회한 결과는 `display_name=hj, role=player, provider=github`였고, 계정이 만들어지고 20초 뒤 프로필이 생겼다(2026-12-12). 그 뒤 첫 화면에 「hj (응시자)」와 `logout`이 보였다. 같은 사용자로 역할을 바꾸려는 시도 4가지(함수 재호출, UPDATE, DELETE, INSERT)는 모두 막혔다(S6 기록 11절).

깃허브 인증 화면(Authorize)은 처음 승인할 때만 나오므로 다시 찍을 수 없고, 그때 캡처하지 않았다. 인증 화면으로 가는 주소(`client_id`, `redirect_to`, `redirect_uri`)는 `report/test-runs/20261212-S6.md`에 있다.

![역할 정하기 화면](images/fig-7-2-2-onboarding.png)

**그림 12. 깃허브 계정으로 처음 로그인한 뒤의 역할 정하기 화면 `/onboarding`(2026-12-12 00:14). 표시 이름 칸의 처음 값은 깃허브 사용자 이름이다**

![hj (응시자) 첫 화면](images/fig-7-2-3-github-first-screen.png)

**그림 13. 깃허브 계정으로 로그인한 첫 화면: 「hj (응시자)」, 로그아웃, 판 `a7271ad`(00:13)**

![깃허브 계정 hj의 첫 화면과 대회 목록](images/fig-7-2-4-github-user.png)

**그림 14. 깃허브 계정(hj)으로 로그인해 본 첫 화면의 대회 목록(2026-12-13 23:31, 사용자가 Edge에서 직접 찍음). 이 캡처에는 순위표와 build-sha가 보이지 않는다**

---

# 8. 앱 화면의 구성

이 장은 공고 3.3절 8번에 따라 앱 화면을 사용 순서, 안내, 되돌아가는 방법으로 설명한다. 배포 주소는 `https://quiz-contest-silk.vercel.app`이다. 모든 화면 아래에 `build-sha`와 `submitter`(「1990 최현지」)가 있다.

## 8.1 화면 목록

**표 11. 화면과 이동**

| 화면 | 주소 | 누가 | 되돌아가는 방법 |
|---|---|---|---|
| 첫 화면 | `/` | 모두 | — |
| 로그인 | `/login` | 외부인 | 앱 안 링크 없음(브라우저 뒤로 가기). 로그인하면 첫 화면으로 감 |
| 역할 정하기 | `/onboarding` | 프로필이 없는 로그인 사용자 | 앱 안 링크 없음. 역할을 정하면 첫 화면으로 감 |
| 대회 개최 | `/contests/new` | 출제자 | 「← 첫 화면」 링크 |
| 대회 화면 | `/contests/[id]` | 모두(역할마다 다르게 보임) | 「← 첫 화면」 링크 |
| 응시 화면 | `/contests/[id]/attempt` | 응시를 시작한 응시자 | 「대회 화면으로」 링크, 제출 뒤 「내 답안과 점수 보기」 |

출처: `app/` 아래 `page.tsx`와 `href` 검색 결과(2026-12-13).

화면 사이 이동은 모두 전체 페이지 이동이다(사례 6). 그래서 이전 화면이 숨은 채 남지 않는다.

## 8.2 사용 순서

**외부인**
1. 첫 화면에서 대회 목록(시작 전, 진행 중, 종료를 모두, 개수 제한 없이)을 본다.
2. 대회 이름(`contest-link`)을 눌러 대회 화면에서 시각과 순위표를 본다.
3. 응시하려면 첫 화면의 이메일 칸이나 「깃허브로 로그인」으로 로그인한다.

![외부인 첫 화면](images/fig-8-1a-outsider-first-screen.png)

**그림 15. 외부인 첫 화면(로그인하지 않은 새 브라우저 창, 판 `6f1d9d0`, 2026-12-13 23:25, 페이지 전체): 로그인 칸, 깃허브로 로그인, 대회 목록 64개, 아래 build-sha·submitter**

![외부인 대회 화면과 순위표](images/fig-8-1b-outsider-contest.png)

**그림 16. 외부인이 본 대회 화면(판 `a890b48`, 00:40): 시각, 「응시하려면 첫 화면에서 로그인하세요」, 순위표**

**출제자**
1. 첫 화면의 `contest-new`로 대회 개최 화면에 가서 이름과 시작·종료 시각(한국 시각)을 넣고 저장한다. 저장하면 대회 화면으로 간다.
2. 대회 화면에서 자료(`source-text`)를 저장하고, 문항을 손으로 넣거나 「AI 초안」으로 만든다.
3. 초안 카드마다 본문, 선택지, 정답, 판단 기준, 근거 문장, 출처가 보인다. 규칙을 지킨 초안만 `question-approve`로 승인된다. 어기면 `result`에 「막힘: …」이 나온다.
4. 승인 문항이 5~20개가 되면 응시할 수 있다는 안내가 보인다.
5. 대회가 시작되면 「대회가 시작되어 고칠 수 없습니다」가 보이고 편집 칸이 사라진다. 응시 목록에서 응시마다 점수와 `leave-count`를 본다.

![대회 개최 화면](images/fig-8-2-contest-new.png)

**그림 17. 출제자 대회 개최 화면(출제자1, 판 `6f1d9d0`, 2026-12-13 23:27, 저장 전). 기록 `report/test-runs/20261213-2328-S14-captures.md`**

![출제자 대회 화면과 초안 카드](images/fig-8-3-setter-draft-card.png)

**그림 18. 시작 전 출제자 대회 화면(「시험-캡처-8-3」, 23:28): 자료 칸, AI 초안 단추, 문항 입력 칸, 초안 카드와 「승인」(`question-approve`)**

![시작 뒤 출제자 대회 화면](images/fig-8-4-setter-after-start.png)

**그림 19. 시작 뒤(종료) 출제자 대회 화면(「시험-기본기능-2」, 23:28): 「대회가 시작되어 고칠 수 없습니다」, 승인 문항(편집 단추 없음), 응시 목록의 화면 이탈 횟수(`leave-count`)와 순위표**

**응시자**
1. 진행 중인 대회 화면에서 `start-attempt`를 누르면 응시 화면으로 간다. 응시 중에 다시 들어오면 「이어 풀기」 링크가 보인다(새 응시가 아님).
2. 응시 화면에는 섞인 순서의 문항 전체, 남은 시간(서버 시각 기준), 「응시 화면을 N번 벗어났습니다. 이 횟수는 출제자에게 보입니다.」 안내가 있다.
3. `submit-answers`를 누르면 `result`에 「제출: 점수 N」이 나온다. 5분이 지난 뒤 내면 「지각: … 0점으로 기록했습니다」가 나온다.
4. 대회 화면의 내 답안 영역에서 점수와 내가 고른 선택지를 본다. 정답은 공개 시각(종료 + 5분) 뒤에만 보인다.

![응시 화면](images/fig-8-5-attempt.png)

**그림 20. 응시 화면: 남은 시간(서버 시각 기준), 「응시 화면을 N번 벗어났습니다」 안내, 문항(00:48, 위쪽만)**

![정답 공개 뒤 내 답안과 순위표](images/fig-8-6-my-answers-revealed.png)

**그림 21. 정답 공개 뒤 대회 화면(판 `b64ba4d`, 16:54): 문항마다 「내 선택」과 「정답」, 순위표. 공개 전 화면(정답 없음) 캡처는 없다**

## 8.3 안내 문구

`result`는 화면마다 1개이고, 공고 2.6.6항의 첫 낱말을 따른다. 제출은 「제출」, 지각은 「지각」, 규칙 위반은 「막힘」, AI 초안 실패는 「실패」로 시작한다. AI가 실패하면 「아래 문항 칸에 직접 입력하세요」를 함께 보여 준다. 응시할 수 없는 경우에는 단추를 숨기고 그 까닭(「대회가 아직 시작하지 않았습니다」, 「대회가 끝났습니다」, 「승인된 문항이 5~20개일 때만 응시할 수 있습니다(지금 N개)」)을 보여 준다.

S13 E2E 16건은 이 사용 순서를 배포 앱(build-sha `aa6cc7b`)에서 따라가 모두 통과했다(`report/test-runs/20261212-2138-S13-e2e.md`).

---

# 9. 해결하지 못한 문제

이 장은 마감까지 해결하지 못한 문제와 그 원인을 적는다. 원인을 확인하지 못한 것은 그렇게 적는다.

## 9.1 같은 탭에서 다른 사이트에 갔다 오면 이탈을 +3으로 셈

- **현상:** 응시 중 같은 탭에서 google.com으로 갔다가 뒤로 돌아오면, 한 번 떠난 것인데 Edge에서 +3으로 세어진다(기대 +1). 새로 고침은 0, 다른 탭으로 옮겨 갔다 오면 1로 정확하다(판 `caeacbb`, 사용자 Edge 확인 2026-12-12 17:36).
- **시도:** 고치려 한 판 `344af0c`는 탭 전환까지 2로 세어 나빠졌다. 그래서 `git revert`로 되돌렸다(`f321333`). 서버는 2초 안에 다시 온 기록을 무시하지만(007), 간격이 그보다 긴 중복은 막지 못한다.
- **원인:** 확인하지 못했다. Edge에서 떠날 때와 돌아올 때 이벤트(`blur`, `visibilitychange`, `pagehide`, `pageshow`)가 어떤 순서와 간격으로 오는지 기록하지 못했다. 앱 안 창의 합성 이벤트로는 1번이었으므로, 실제 브라우저의 이벤트 순서가 합성 이벤트와 다르다고 추정할 뿐이다.
- **영향:** 이 횟수는 점수에 영향이 없다(공고 2.2절 8번). 다만 출제자가 보는 횟수가 실제보다 많을 수 있다. README 「알려진 한계」와 `report/cases.md` 사례 7에 적었다.

## 9.2 제출 직후 점수로 정답을 알아낼 수 있음(감수)

- **현상:** 한 사람이 여러 계정으로 응시하면, 제출 직후 보이는 점수로 어떤 답이 맞았는지 좁힐 수 있다(S4 리뷰 지적 4).
- **원인:** 공고 2.3절 2번이 「제출한 뒤 자기 점수를 바로 확인」하게 요구한다. 문항별 정오는 공개 시각 전에 주지 않지만, 점수 자체는 막을 수 없다.
- **판단:** 공고가 요구하는 동작이라 받아들였다. README 「알려진 한계」에 적었다(`report/reviews.md` S4 지적 4의 처리).

## 9.3 확인하지 못한 것

- **유출 비밀번호 검사:** Supabase 보안 점검(`get_advisors`)이 `auth_leaked_password_protection` 경고를 냈다(2026-12-10). Auth 설정이라 사용자 결정 사항으로 두었고, 지금 상태는 확인 안 함.
- **AI 초안 실패 경로의 배포 앱 표시:** 「실패: …」 문구는 자료가 없을 때와 호출 제한·길이 제한(S12 T-SEC-4)에서 확인했다. OpenRouter 자체가 실패하는 경우(키 오류, 시간 초과)는 배포 앱에서 일으켜 보지 않았다(확인 안 함).
- **Vercel Preview 배포의 이탈 기록:** 이탈 기록 API는 `Origin`이 Production 주소와 같을 때만 받는다. 그래서 Preview 배포에서는 403이 된다. 채점은 Production으로 하므로 의도한 제한이다.

---

# 10. 결론

## 10.1 배운 점

첫째, 「확인했다」는 보고는 그 확인의 전제까지 보아야 믿을 수 있다. 사례 8에서 클로드는 이미 제출된 응시로 이탈 세기를 시험하고 「새로 고침 0번 그대로」라고 기록했다. 내가 「방금 제출은 내가 직접 한 것」이라고 알린 뒤에야 DB의 제출 시각을 다시 조회했고, 그제야 잘못이 드러났다. 결과 숫자만 볼 것이 아니라, 그 시험이 올바른 상태에서 실행되었는지를 먼저 확인해야 한다는 것을 배웠다.

둘째, 자동 시험은 실제 사용을 대신하지 못한다. 사례 7에서 앱 안 창의 합성 이벤트 시험은 모든 판에서 1번으로 통과했다. 그러나 내가 Edge에서 직접 탭을 바꾸고 다른 사이트에 다녀오자 5번, +3, 2번이 나왔다.

셋째, 「막았다」는 결과는 정상 요청이 성공할 때만 의미가 있다. S12에서 공격 71건이 모두 막혔다는 보고를 받고, 같은 토큰으로 보낸 정상 요청 32건이 성공했는지 따로 확인하게 했다. 그래서 차단이 토큰 만료 때문이 아니라는 것을 보일 수 있었다.

## 10.2 느낀 점

클로드는 S7~S11의 화면 기능을 약 20분 만에 만들 만큼 빨랐다. 그러나 그만큼 숨은 결함도 빠르게 들어왔다. 특히 이탈 세기는 고칠수록 오히려 나빠졌다(판 `344af0c`). 원인을 모른 채 고치는 것이 얼마나 위험한지 느꼈다. 결국 이전 판으로 되돌리고, 남은 문제를 「해결하지 못한 문제」로 정직하게 적었다. 아쉽지만 옳은 판단이었다고 생각한다.

또 문서 단계에서 별도의 Claude 웹 대화로 PRD와 설계를 검토받은 덕분에, 문항 공개 범위 누락과 순위표 SQL 오류 같은 문제를 코드를 만들기 전에 고칠 수 있었다. 한 AI의 결과를 다른 관점에서 다시 점검하는 것이 도움이 되었다.

환경 준비도 생각보다 어려웠다. Node.js 설치 파일이 실패해 압축판으로 설치했고, MCP 연결과 깃허브·Vercel 설정에서도 여러 번 막혔다. 이런 준비에 시간이 들어 일정이 하루 밀리기도 했다.

## 10.3 다짐한 점

1. 「확인했다」, 「통과했다」는 보고를 받으면 실행한 명령과 출력, 그리고 그 확인의 전제부터 본다.
2. 중요한 동작은 자동 시험만 믿지 않고, 실제 브라우저에서 내가 직접 한 번은 해 본다.
3. 원인을 모르는 결함은 바로 고치지 않고, 기록을 남긴 뒤 원인부터 확인한다.
4. 고치기 전 상태를 먼저 커밋해, 고치기 전과 뒤를 비교할 수 있게 한다.
5. 일정이 밀리지 않도록 하루 단위로 남은 일을 점검한다.

---

# 참고 문헌

1. 강맹규 원저, 신해웅 편집, 「보고서 작성 지침」, https://github.com/logistex/Study03_Quiz_261009/blob/master/report/참고/보고서 작성 지침.pdf.
2. 「기말 과제 공고: 공정한 온라인 퀴즈 대회 웹 앱 만들기」(2026-12-04 보완판), 저장소 `docs/기말 과제 공고 261204.pdf`, 커밋 `ff206d0`, 2026.
3. Next.js 16.5.1 설치 문서, `node_modules/next/dist/docs/`(route-segment-config, preserving-ui-state), 2026.

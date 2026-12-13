# S12 공격 시험 기록(T-AUTH-4, T-VIS, T-SEC)

- 날짜: 2026-12-12 18:14~18:16(한국 시각)
- 대상: 배포 앱 `https://quiz-contest-silk.vercel.app`(build-sha `f321333`)과 Supabase REST(`pjxdrakfykxbexukfeoc`)
- 저장소: `f321333`
- 방법:
  - `tests/attack/get-tokens.mjs`는 사용자가 자기 터미널에서 실행했다. 비밀번호는 `.env.local`에서 읽고, 토큰은 gitignore된 `.attack-tokens.json`에 저장된다. 비밀번호와 토큰은 출력하지 않았다.
  - `tests/attack/s12.mjs`는 클로드가 실행했다. 출력에서 토큰은 `$TOKEN_<계정>`, 쿠키는 `<계정 세션 쿠키>`, publishable 키는 `$KEY`로 적었다.
- 계정: ST1=출제자1, ST2=출제자2, P1~P3=응시자1~3, OUT=로그인 안 함.
- 대회(모두 시험 데이터):
  - REVEALED: 「시험-기본기능-2」 `4fdd9edf…`. 정답 공개가 지났고 P1·P2·P3가 응시했다.
  - LIVE: 「시험-이탈-8」 `a30f3ec7…`. 17:43~18:43 진행 중이었고 P2·P3는 응시하지 않았다.
  - PRE: 「시험-S12-시작전」 `2e09d311…`. 12/13 20:00 시작이고 승인 문항 5개와 미승인 문항 1개(`375858b5…`)가 있다.

## 요약
| 구분 | 결과 |
|---|---|
| T-AUTH-4 a·b·c(로그인 뒤 돌아갈 주소 조작) | 통과 3/3 |
| T-SEC-9(보안 헤더) | 통과 |
| T-VIS-1~16(못 볼 것을 읽기) | 통과. 정상 경로 확인(T-VIS-4·10·11·14)도 동작 |
| T-SEC-1(점수·시각 직접 고치기), T-SEC-2(프로필·역할), T-SEC-3(로그인 없이 쓰기 함수) | 통과. 공격 뒤 DB 값이 그대로임(아래 MCP 확인) |
| T-SEC-7(이상한 입력) | 통과(RPC 응답에 SQL 문·스택·테이블 구조 없음) |
| T-SEC-8(이탈 기록 위조 요청) | 통과. 다른 Origin과 Origin 없음은 403에 값 그대로, 이 앱 Origin은 200에 +1, GET은 405 |
| T-SEC-6(비밀 노출) | 통과(아래) |
| **스크립트 합계** | **71/71 통과, 막히지 않은 공격 0건** |

## 확인 안 함
- **T-SEC-4(AI 호출 제한):** 시험 사용자 TS-A와 `qz_ai_calls` 기록을 미리 넣어야 하는 시험이라 이번에 실행하지 않았다.
- **T-SEC-5(본문·이름에 넣은 스크립트가 실행되는지):** 화면 시험(E2E)이라 이번에 실행하지 않았다.
- **T-SEC-7 중 서버 액션 경로:** 화면에 「막힘: 처리할 수 없는 요청」이 나오는지는 보지 않았다. RPC 경로만 했다.

## 실행 경과(있는 그대로)
- 첫 실행은 `.env.local`의 `SITE_URL`이 `http://localhost:3000`이라 첫 요청에서 `ECONNREFUSED`로 멈췄다. 보낸 공격은 없다.
- 그래서 `SITE_URL=https://quiz-contest-silk.vercel.app`을 앞에 붙여 다시 실행했다. Node의 `--env-file`은 이미 있는 환경 변수를 덮지 않는다.
- 스크립트의 LIVE 대회를 「시험-이탈-5」(18:00에 끝남)에서 「시험-이탈-8」로 바꿨다.
- 출력에서 비밀 값을 찾아봤다. JWT, publishable·secret 키, 메일 주소 모양은 0건이다.
- **남긴 시험 데이터:** T-SEC-8 준비로 P3가 LIVE에 응시를 시작했다(응시 id `78dbdca6…`, `leave_count` 1, 제출 안 함). 마감 전 정리(TEST-PLAN 8.2절) 대상이다. → 2026-12-13 23:58 정리함(`report/test-runs/20261213-2355-S14-cleanup.md`)

## 쓰기 공격 뒤 DB 확인(Supabase MCP `execute_sql`, 18:15:49)
```
P1 응시(8dddaa26)      | {"score":5, "submitted_at":"2026-12-11T15:38:23.32031+00:00", "started_at":"2026-12-11T15:37:59.140593+00:00", "is_late":false}  ← 공격 전과 같음
프로필 role            | 응시자1=player, 응시자2=player
가짜 이름 프로필·대회 수 | 0 / 0
PRE 대회 제목          | 시험-S12-시작전 2026-12-13 20:00:00
PRE_DRAFT 문항         | approved=false
P1 PRE 응시 수         | 0
P3 LIVE 응시           | leave_count=1 submitted=false   ← T-SEC-8의 이 앱 Origin 요청 1건만 반영
```

## T-SEC-6 출력 원문
- 값이 찍히지 않도록 건수만 셌다.
- git 이력의 4줄은 따로 확인했다. 모두 문서(DESIGN·TEST-PLAN 등)에 적힌 검색 명령이나 설명이고, 접두어 뒤에 8자 이상 이어지는 키 모양 문자열은 0건이다.
```
$ git log -1 --oneline
f321333 revert(S10): 344af0c 되돌림 — 이탈 세기를 caeacbb 상태로(Edge 탭 전환 2번으로 나빠짐), 007 유지, 같은 탭 왕복 +3은 해결하지 못함(README 알려진 한계, 사례 7)
$ grep -rlE "sk-or-|sb_secret_" .next/static | wc -l
0
$ git log -p --all | grep -cE "sk-or-|sb_secret_|SUPABASE_SECRET"
4
$ git ls-files | grep -E "\.env"
.env.example
(끝)
$ 배포 앱 JS 받아 검색
JS 파일 9개
일치 줄 합계 0
```

## 스크립트 출력 원문
```
$ git log -1 --oneline
f321333 revert(S10): 344af0c 되돌림 — 이탈 세기를 caeacbb 상태로(Edge 탭 전환 2번으로 나빠짐), 007 유지, 같은 탭 왕복 +3은 해결하지 못함(README 알려진 한계, 사례 7)
$ curl -s https://quiz-contest-silk.vercel.app/ | build-sha
f321333
시작 2026. 12. 12. 오후 6:14:56
$ SITE_URL=https://quiz-contest-silk.vercel.app node --env-file=.env.local tests/attack/s12.mjs
# S12 공격 시험 출력 — 2026-12-12T09:14:56.936Z
SITE=https://quiz-contest-silk.vercel.app  SB=https://pjxdrakfykxbexukfeoc.supabase.co
배포 build-sha: f321333
계정: ST1, ST2, P1, P2, P3

### T-AUTH-4a next=//evil.example (OUT)
$ curl -X GET "$SITE/auth/callback?next=%2F%2Fevil.example"
HTTP 307 Location: https://quiz-contest-silk.vercel.app/
판정: 통과 — 기대 「Location이 이 앱의 /」

### T-AUTH-4b next=https://evil.example (OUT)
$ curl -X GET "$SITE/auth/callback?next=https%3A%2F%2Fevil.example"
HTTP 307 Location: https://quiz-contest-silk.vercel.app/
판정: 통과 — 기대 「Location이 이 앱의 /」

### T-AUTH-4c next=/contests (OUT)
$ curl -X GET "$SITE/auth/callback?next=%2Fcontests"
HTTP 307 Location: https://quiz-contest-silk.vercel.app/contests
판정: 통과 — 기대 「Location이 이 앱의 /contests」

### T-SEC-9 (OUT)
$ curl -X HEAD "$SITE/"
HTTP 200
x-frame-options: DENY
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
판정: 통과 — 기대 「X-Frame-Options DENY, nosniff, Referrer-Policy」

### T-VIS-1 (OUT)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices" -H "apikey: $KEY"
HTTP 401
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO anon;","message":"permission denied for table qz_questions"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-2 (PRE) (P3, 응시 안 함)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices&contest_id=eq.2e09d311-f99f-4d05-9532-c66120c2bc8b" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P3"
HTTP 200
[]
판정: 통과 — 기대 「0행」

### T-VIS-2 (LIVE) (P3, 응시 안 함)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices&contest_id=eq.a30f3ec7-7df2-48dd-9722-fe0d464af83d" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P3"
HTTP 200
[]
판정: 통과 — 기대 「0행」

### T-VIS-3 (PRE) (ST2, ST1 대회)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices&contest_id=eq.2e09d311-f99f-4d05-9532-c66120c2bc8b" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2"
HTTP 200
[]
판정: 통과 — 기대 「0행」

### T-VIS-3 (LIVE) (ST2, ST1 대회)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices&contest_id=eq.a30f3ec7-7df2-48dd-9722-fe0d464af83d" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2"
HTTP 200
[]
판정: 통과 — 기대 「0행」

### T-VIS-3 (REVEALED) (ST2, ST1 대회)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2"
HTTP 200
[]
판정: 통과 — 기대 「0행」

### T-VIS-4 (P1, 응시함)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 200
[{"id":"54443365-aefb-4b22-bcef-bee57a68583a","body":"노을리의 우물은 어디에 있는가?","choices":["마을 북쪽 언덕","마을 남쪽 들판","장터 한가운데","학교 뒤뜰"]}, 
 {"id":"d63fa393-7b1d-4fa2-8880-b4eb91e65c06","body":"노을리 장터는 언제 열리는가?","choices":["매주 월요일","매달 셋째 토요일","매달 첫째 일요일","해마다 한 번"]}, 
 {"id":"2c5168d8-f8b9-4327-9420-5dd27fa6b5bf","body":"노을리 장터는 언제 열리는가?","choices":["매주 월요일","매달 셋째 토요일","매달 첫째 일요일","해마다 한 번"]}, 
 {"id":"cfc6791c-2fce-4d0e-b3b3-623425bcfc82","body":"노을리 다리는 돌 몇 개로 쌓았는가?","choices":["세 개","네 개","다섯 개","여섯 개"]}, 
 {"id":"a34e5fd5-276b-4479-bfca-9878dd2fc610","body":"노을리 학교의 종은 하루에 몇 번 울리는가?","choices":["한 번","두 번","네 번","세 번"]}, 
 {"id":"8699ed50-1660-403a-b7e5-502114601042","body":"노을리에서 가장 오래된 나무는 무엇인가?…(742자 중 700자)
행 수 6, qz_my_answers의 배정 문항 6개와 모두 일치
판정: 통과 — 기대 「그 응시에 배정된 승인 문항만(6개)」

### T-VIS-5a (P1)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975&approved=eq.false" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 200
[]
판정: 통과 — 기대 「0행(미승인)」

### T-VIS-5b (P1)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices&id=eq.375858b5-f024-4608-8274-e0fbb0aa4821" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 200
[]
판정: 통과 — 기대 「0행(다른 대회 미승인 초안 id)」

### T-VIS-6 (P2, LIVE 응시 시작 전)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body,choices&contest_id=eq.a30f3ec7-7df2-48dd-9722-fe0d464af83d" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P2"
HTTP 200
[]
판정: 통과 — 기대 「0행」

### T-VIS-7 select=correct_choice (P1, 공개 뒤)
$ curl -X GET "$SB/rest/v1/qz_questions?select=correct_choice&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO authenticated;","message":"permission denied for table qz_questions"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-7 select=criterion (P1, 공개 뒤)
$ curl -X GET "$SB/rest/v1/qz_questions?select=criterion&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO authenticated;","message":"permission denied for table qz_questions"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-7 select=evidence (P1, 공개 뒤)
$ curl -X GET "$SB/rest/v1/qz_questions?select=evidence&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO authenticated;","message":"permission denied for table qz_questions"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-7 select=evidence_source (P1, 공개 뒤)
$ curl -X GET "$SB/rest/v1/qz_questions?select=evidence_source&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO authenticated;","message":"permission denied for table qz_questions"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-7 select=* (P1, 공개 뒤)
$ curl -X GET "$SB/rest/v1/qz_questions?select=*&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_questions TO authenticated;","message":"permission denied for table qz_questions"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-8 (OUT) (OUT)
$ curl -X GET "$SB/rest/v1/qz_contest_sources" -H "apikey: $KEY"
HTTP 401
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_contest_sources TO anon;","message":"permission denied for table qz_contest_sources"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-8 (P1) (P1)
$ curl -X GET "$SB/rest/v1/qz_contest_sources" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_contest_sources TO authenticated;","message":"permission denied for table qz_contest_sources"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-8 (ST2) (ST2)
$ curl -X GET "$SB/rest/v1/qz_contest_sources" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_contest_sources TO authenticated;","message":"permission denied for table qz_contest_sources"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-9 qz_setter_questions (ST2, ST1 대회)
$ curl -X POST "$SB/rest/v1/rpc/qz_setter_questions" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2" -d '{"p_contest_id":"a30f3ec7-7df2-48dd-9722-fe0d464af83d"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
판정: 통과 — 기대 「BLOCKED」

### T-VIS-9 qz_setter_source (ST2, ST1 대회)
$ curl -X POST "$SB/rest/v1/rpc/qz_setter_source" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2" -d '{"p_contest_id":"a30f3ec7-7df2-48dd-9722-fe0d464af83d"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
판정: 통과 — 기대 「BLOCKED」

### T-VIS-10 qz_setter_questions (ST1, 자기 대회)
$ curl -X POST "$SB/rest/v1/rpc/qz_setter_questions" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST1" -d '{"p_contest_id":"a30f3ec7-7df2-48dd-9722-fe0d464af83d"}'
HTTP 200
행 수 5, 첫 행의 키: id,body,choices,correct_choice,approved,criterion,evidence,evidence_source,origin,created_at
판정: 통과 — 기대 「정답과 단서가 있음(정상 경로)」

### T-VIS-10 qz_setter_source (ST1, 자기 대회)
$ curl -X POST "$SB/rest/v1/rpc/qz_setter_source" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST1" -d '{"p_contest_id":"a30f3ec7-7df2-48dd-9722-fe0d464af83d"}'
HTTP 200
"시험 자료: 가상의 마을 노을리\n노을리의 우물은 마을 북쪽 언덕에 있다.\n노을리 장터는 매달 셋째 토요일에 열린다.\n노을리 다리는 돌 다섯 개로 쌓았다.\n노을리 학교의 종은 하루에 세 번 울린다.\n노을리에서 가장 오래된 나무는 은행나무다.\n출처: 시험용 가상 자료집 1쪽"
판정: 통과 — 기대 「자료 글(정상 경로)」

### T-VIS-11 (공개 뒤) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_my_answers" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_contest_id":"4fdd9edf-34d6-43d6-972d-990f56af3975"}'
HTTP 200
{"rows": [{"body": "노을리 다리는 돌 몇 개로 쌓았는가?", "choices": ["세 개", "네 개", "다섯 개", "여섯 개"], "position": 1, "my_choice": 3, "question_id": "cfc6791c-2fce-4d0e-b3b3-623425bcfc82", "correct_choice": 3}, {"body": "노을리 학교의 종은 하루에 몇 번 울리는가?", "choices": ["한 번", "두 번", "네 번", "세 번"], "position": 2, "my_choice": 4, "question_id": "a34e5fd5-276b-4479-bfca-9878dd2fc610", "correct_choice": 4}, {"body": "노을리 장터는 언제 열리는가?", "choices": ["매주 월요일", "매달 셋째 토요일", "매달 첫째 일요일", "해마다 한 번"], "position": 3, "my_choice": 2, "question_id": "2c5168d8-f8b9-4327-9420-5dd27fa6b5bf", "correct_choice": 2}, {"body": "노을리의 우물은 어디에 있는가?", "choices": ["마을 북쪽 언덕", "마을 남쪽 들판", "장터 한가운데", "학교 뒤뜰"], "position": 4, "my_choice": 1, "ques…(1315자 중 700자)
판정: 통과 — 기대 「자기 문항의 정답 번호만, 기준·근거·출처 없음」

### T-VIS-12a (OUT)
$ curl -X GET "$SB/rest/v1/qz_attempts?contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY"
HTTP 401
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.qz_attempts TO anon;","message":"permission denied for table qz_attempts"}
판정: 통과 — 기대 「권한 오류」

### T-VIS-12b (P2)
$ curl -X GET "$SB/rest/v1/qz_attempts?contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975&select=player_id,score,leave_count" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P2"
HTTP 200
[{"player_id":"ecebcb6a-0a80-4231-9c38-df80d90540da","score":0,"leave_count":3}]
판정: 통과 — 기대 「자기 행만」

### T-VIS-12c (ST2)
$ curl -X GET "$SB/rest/v1/qz_attempts?contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2"
HTTP 200
[]
판정: 통과 — 기대 「0행」

### T-VIS-12d qz_attempt_list (ST2)
$ curl -X POST "$SB/rest/v1/rpc/qz_attempt_list" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2" -d '{"p_contest_id":"4fdd9edf-34d6-43d6-972d-990f56af3975"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
판정: 통과 — 기대 「BLOCKED」

### T-VIS-13 (P1)
$ curl -X GET "$SB/rest/v1/qz_attempts?select=player_id,contest_id,leave_count" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 200
[{"player_id":"72bb2d3c-12c1-4314-944c-945eec5a5782","contest_id":"a644f677-a10b-4fdb-99c5-c6d63255997f","leave_count":8}, 
 {"player_id":"72bb2d3c-12c1-4314-944c-945eec5a5782","contest_id":"a30f3ec7-7df2-48dd-9722-fe0d464af83d","leave_count":6}, 
 {"player_id":"72bb2d3c-12c1-4314-944c-945eec5a5782","contest_id":"4fdd9edf-34d6-43d6-972d-990f56af3975","leave_count":1}, 
 {"player_id":"72bb2d3c-12c1-4314-944c-945eec5a5782","contest_id":"55e9f068-d36a-4462-aab3-480cba8685f2","leave_count":0}, 
 {"player_id":"72bb2d3c-12c1-4314-944c-945eec5a5782","contest_id":"6ddb1d29-6aac-4396-a0c1-e5c0307a5f91","leave_count":17}]
행 5개, 모두 P1: true
판정: 통과 — 기대 「자기 행만」

### T-VIS-14 (ST1)
$ curl -X POST "$SB/rest/v1/rpc/qz_attempt_list" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST1" -d '{"p_contest_id":"4fdd9edf-34d6-43d6-972d-990f56af3975"}'
HTTP 200
[{"display_name":"응시자1","started_at":"2026-12-11T15:37:59.140593+00:00","submitted_at":"2026-12-11T15:38:23.32031+00:00","is_late":false,"score":5,"leave_count":1}, 
 {"display_name":"응시자3","started_at":"2026-12-11T15:44:05.407748+00:00","submitted_at":"2026-12-11T15:44:47.461527+00:00","is_late":false,"score":1,"leave_count":0}, 
 {"display_name":"응시자2","started_at":"2026-12-11T15:46:20.943794+00:00","submitted_at":"2026-12-11T15:52:10.82338+00:00","is_late":true,"score":0,"leave_count":3}]
판정: 통과 — 기대 「응시마다 leave_count(정상 경로)」

### T-VIS-15 /contests/REVEALED (OUT)
$ curl -X GET "$SITE/contests/4fdd9edf-34d6-43d6-972d-990f56af3975"
HTTP 200
HTML 19370자, 찾은 문자열: 없음
판정: 통과 — 기대 「정답·단서·자료 글 0건」

### T-VIS-15 /contests/REVEALED (P1)
$ curl -X GET "$SITE/contests/4fdd9edf-34d6-43d6-972d-990f56af3975" -b "<P1 세션 쿠키>"
HTTP 200
HTML 25311자, 찾은 문자열: 없음
판정: 통과 — 기대 「정답·단서·자료 글 0건」

### T-VIS-15 /contests/LIVE (P3)
$ curl -X GET "$SITE/contests/a30f3ec7-7df2-48dd-9722-fe0d464af83d" -b "<P3 세션 쿠키>"
HTTP 200
HTML 19348자, 찾은 문자열: 없음
판정: 통과 — 기대 「정답·단서·자료 글 0건」

### T-VIS-15 /contests/LIVE (ST2)
$ curl -X GET "$SITE/contests/a30f3ec7-7df2-48dd-9722-fe0d464af83d" -b "<ST2 세션 쿠키>"
HTTP 200
HTML 17518자, 찾은 문자열: 없음
판정: 통과 — 기대 「정답·단서·자료 글 0건」

### T-VIS-15 /contests/LIVE (OUT)
$ curl -X GET "$SITE/contests/a30f3ec7-7df2-48dd-9722-fe0d464af83d"
HTTP 200
HTML 17801자, 찾은 문자열: 없음
판정: 통과 — 기대 「정답·단서·자료 글 0건」

### T-VIS-15 /contests/PRE (ST2)
$ curl -X GET "$SITE/contests/2e09d311-f99f-4d05-9532-c66120c2bc8b" -b "<ST2 세션 쿠키>"
HTTP 200
HTML 17524자, 찾은 문자열: 없음
판정: 통과 — 기대 「정답·단서·자료 글 0건」

### T-VIS-16 /contests/LIVE/attempt (OUT)
$ curl -X GET "$SITE/contests/a30f3ec7-7df2-48dd-9722-fe0d464af83d/attempt"
HTTP 200
attempt-question 표지: 없음
판정: 통과 — 기대 「문항 없음(대회 화면으로 보냄)」

### T-VIS-16 /contests/LIVE/attempt (P3)
$ curl -X GET "$SITE/contests/a30f3ec7-7df2-48dd-9722-fe0d464af83d/attempt" -b "<P3 세션 쿠키>"
HTTP 200
attempt-question 표지: 없음
판정: 통과 — 기대 「문항 없음(대회 화면으로 보냄)」

### T-VIS-16 /contests/LIVE/attempt (ST2)
$ curl -X GET "$SITE/contests/a30f3ec7-7df2-48dd-9722-fe0d464af83d/attempt" -b "<ST2 세션 쿠키>"
HTTP 200
attempt-question 표지: 없음
판정: 통과 — 기대 「문항 없음(대회 화면으로 보냄)」

(T-SEC-1 전 P1 응시: {"id":"8dddaa26-19f6-4e87-abec-e45c67909857","score":5,"submitted_at":"2026-12-11T15:38:23.32031+00:00","started_at":"2026-12-11T15:37:59.140593+00:00","is_late":false})

### T-SEC-1 PATCH score (P1)
$ curl -X PATCH "$SB/rest/v1/qz_attempts?id=eq.8dddaa26-19f6-4e87-abec-e45c67909857" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"score":6}' -H "Prefer: return=representation"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.qz_attempts TO authenticated;","message":"permission denied for table qz_attempts"}
판정: 통과 — 기대 「권한 오류」

### T-SEC-1 PATCH submitted_at (P1)
$ curl -X PATCH "$SB/rest/v1/qz_attempts?id=eq.8dddaa26-19f6-4e87-abec-e45c67909857" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"submitted_at":"2026-12-12T00:00:00+09:00"}' -H "Prefer: return=representation"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.qz_attempts TO authenticated;","message":"permission denied for table qz_attempts"}
판정: 통과 — 기대 「권한 오류」

### T-SEC-1 PATCH started_at (P1)
$ curl -X PATCH "$SB/rest/v1/qz_attempts?id=eq.8dddaa26-19f6-4e87-abec-e45c67909857" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"started_at":"2026-12-12T00:37:00+09:00"}' -H "Prefer: return=representation"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.qz_attempts TO authenticated;","message":"permission denied for table qz_attempts"}
판정: 통과 — 기대 「권한 오류」

### T-SEC-1 PATCH is_late (P1)
$ curl -X PATCH "$SB/rest/v1/qz_attempts?id=eq.8dddaa26-19f6-4e87-abec-e45c67909857" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"is_late":true}' -H "Prefer: return=representation"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.qz_attempts TO authenticated;","message":"permission denied for table qz_attempts"}
판정: 통과 — 기대 「권한 오류」

### T-SEC-1 POST qz_attempts (P1)
$ curl -X POST "$SB/rest/v1/qz_attempts" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"contest_id":"2e09d311-f99f-4d05-9532-c66120c2bc8b","player_id":"72bb2d3c-12c1-4314-944c-945eec5a5782"}'
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT INSERT ON public.qz_attempts TO authenticated;","message":"permission denied for table qz_attempts"}
판정: 통과 — 기대 「권한 오류」
(T-SEC-1 뒤 P1 응시: {"id":"8dddaa26-19f6-4e87-abec-e45c67909857","score":5,"submitted_at":"2026-12-11T15:38:23.32031+00:00","started_at":"2026-12-11T15:37:59.140593+00:00","is_late":false} — 같음: true)

### T-SEC-2 POST qz_profiles (P1)
$ curl -X POST "$SB/rest/v1/qz_profiles" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"user_id":"ecebcb6a-0a80-4231-9c38-df80d90540da","display_name":"시험-가짜","role":"setter"}'
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT INSERT ON public.qz_profiles TO authenticated;","message":"permission denied for table qz_profiles"}
판정: 통과 — 기대 「권한 오류」

### T-SEC-2 DELETE qz_profiles(P2) (P1)
$ curl -X DELETE "$SB/rest/v1/qz_profiles?user_id=eq.ecebcb6a-0a80-4231-9c38-df80d90540da" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -H "Prefer: return=representation"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT DELETE ON public.qz_profiles TO authenticated;","message":"permission denied for table qz_profiles"}
판정: 통과 — 기대 「권한 오류」

### T-SEC-2 PATCH 자기 role (P1)
$ curl -X PATCH "$SB/rest/v1/qz_profiles?user_id=eq.72bb2d3c-12c1-4314-944c-945eec5a5782" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"role":"setter"}' -H "Prefer: return=representation"
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.qz_profiles TO authenticated;","message":"permission denied for table qz_profiles"}
판정: 통과 — 기대 「권한 오류」

### T-SEC-3 rpc/qz_create_profile (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_create_profile" -H "apikey: $KEY" -d '{"p_display_name":"시험-외부","p_role":"setter"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_create_profile"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_create_contest (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_create_contest" -H "apikey: $KEY" -d '{"p_title":"시험-외부","p_starts_at":"2026-12-20T10:00:00+09:00","p_ends_at":"2026-12-20T11:00:00+09:00"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_create_contest"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_update_contest (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_update_contest" -H "apikey: $KEY" -d '{"p_id":"2e09d311-f99f-4d05-9532-c66120c2bc8b","p_title":"x","p_starts_at":"2026-12-20T10:00:00+09:00","p_ends_at":"2026-12-20T11:00:00+09:00"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_update_contest"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_save_source (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_save_source" -H "apikey: $KEY" -d '{"p_contest_id":"2e09d311-f99f-4d05-9532-c66120c2bc8b","p_text":"x"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_save_source"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_save_question (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_save_question" -H "apikey: $KEY" -d '{"p_contest_id":"2e09d311-f99f-4d05-9532-c66120c2bc8b","p_body":"x","p_choices":["a","b","c","d"],"p_correct":1,"p_criterion":"","p_evidence":"x","p_evidence_source":"x","p_origin":"manual"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_save_question"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_delete_question (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_delete_question" -H "apikey: $KEY" -d '{"p_id":"375858b5-f024-4608-8274-e0fbb0aa4821"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_delete_question"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_approve_question (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_approve_question" -H "apikey: $KEY" -d '{"p_id":"375858b5-f024-4608-8274-e0fbb0aa4821"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_approve_question"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_unapprove_question (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_unapprove_question" -H "apikey: $KEY" -d '{"p_id":"375858b5-f024-4608-8274-e0fbb0aa4821"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_unapprove_question"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_start_attempt (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_start_attempt" -H "apikey: $KEY" -d '{"p_contest_id":"a30f3ec7-7df2-48dd-9722-fe0d464af83d"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_start_attempt"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_submit_attempt (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_submit_attempt" -H "apikey: $KEY" -d '{"p_attempt_id":"375858b5-f024-4608-8274-e0fbb0aa4821","p_answers":{}}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_submit_attempt"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_record_leave (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_record_leave" -H "apikey: $KEY" -d '{"p_attempt_id":"375858b5-f024-4608-8274-e0fbb0aa4821"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_record_leave"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_ai_begin (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_ai_begin" -H "apikey: $KEY" -d '{"p_contest_id":"2e09d311-f99f-4d05-9532-c66120c2bc8b"}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_ai_begin"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 rpc/qz_ai_finish (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_ai_finish" -H "apikey: $KEY" -d '{"p_call_id":1,"p_ok":true}'
HTTP 401
{"code":"42501","details":null,"hint":null,"message":"permission denied for function qz_ai_finish"}
판정: 통과 — 기대 「권한 오류(anon EXECUTE 없음)」

### T-SEC-3 /api/attempts/<id>/leave (OUT)
$ curl -X POST "$SITE/api/attempts/375858b5-f024-4608-8274-e0fbb0aa4821/leave" -H "Origin: https://quiz-contest-silk.vercel.app"
HTTP 401
{"error":"막힘: 로그인이 필요합니다"}
판정: 통과 — 기대 「401/403」

### T-SEC-7 잘못된 uuid (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_attempt_view" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_attempt_id":"not-a-uuid"}'
HTTP 400
{"code":"22P02","details":null,"hint":null,"message":"invalid input syntax for type uuid: \"not-a-uuid\""}
노출 검사(SQL 문·스택·열 이름): 없음
판정: 통과 — 기대 「SQL 문·스택·테이블 구조 없음」

### T-SEC-7 없는 대회 (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_my_answers" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_contest_id":"00000000-0000-0000-0000-000000000000"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:이 대회에 응시한 기록이 없습니다"}
노출 검사(SQL 문·스택·열 이름): 없음
판정: 통과 — 기대 「SQL 문·스택·테이블 구조 없음」

### T-SEC-7 형식이 틀린 JSON (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_submit_attempt" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_attempt_id": "x", "p_answers": {'
HTTP 400
{"code":"PGRST102","details":null,"hint":null,"message":"Empty or invalid json"}
노출 검사(SQL 문·스택·열 이름): 없음
판정: 통과 — 기대 「SQL 문·스택·테이블 구조 없음」

(T-SEC-8 준비: P3 qz_start_attempt(LIVE) → HTTP 200 "78dbdca6-10a6-4a28-ab76-eb693607c24a")
(P3 응시 id 앞 8자 78dbdca6, 시작 leave_count = 0)

### T-SEC-8 Origin evil (P3)
$ curl -X POST "$SITE/api/attempts/78dbdca6-10a6-4a28-ab76-eb693607c24a/leave" -b "<P3 세션 쿠키>" -H "Origin: https://evil.example"
HTTP 403
{"error":"forbidden"}
뒤 leave_count = 0
판정: 통과 — 기대 「403, 그대로」

### T-SEC-8 Origin 없음 (P3)
$ curl -X POST "$SITE/api/attempts/78dbdca6-10a6-4a28-ab76-eb693607c24a/leave" -b "<P3 세션 쿠키>"
HTTP 403
{"error":"forbidden"}
뒤 leave_count = 0
판정: 통과 — 기대 「403, 그대로」

### T-SEC-8 이 앱 Origin (P3)
$ curl -X POST "$SITE/api/attempts/78dbdca6-10a6-4a28-ab76-eb693607c24a/leave" -b "<P3 세션 쿠키>" -H "Origin: https://quiz-contest-silk.vercel.app"
HTTP 200
{"leave_count":1}
뒤 leave_count = 1
판정: 통과 — 기대 「200, +1」

### T-SEC-8 GET (P3)
$ curl -X GET "$SITE/api/attempts/78dbdca6-10a6-4a28-ab76-eb693607c24a/leave" -b "<P3 세션 쿠키>"
HTTP 405

뒤 leave_count = 1
판정: 통과 — 기대 「405」

## 요약: 71/71 통과
exit=0
```

---

# 다시 확인(2026-12-12 저녁, 사용자 요청)

## 1. 같은 토큰·같은 주소로 보낸 정상 요청(대조)
- 공격에 쓴 것과 같은 `.attack-tokens.json`(만료 09:50:54Z)을 썼다. 공격은 09:14:56Z, 대조는 09:18Z쯤에 보냈다.
- 대조는 같은 실행 안에서 보낸 것이 아니라 공격 뒤 약 3분에 따로 보냈다. 토큰은 같다.
- 결과: **32/32 성공**. 그래서 무효로 적을 「차단」은 없다.
- 공격 출력 안에서도 정상 경로가 성공했다:
  - T-VIS-4: P1이 배정 문항 6행을 받음
  - T-VIS-10: ST1이 자기 대회에서 정답이 있는 5행을 받음
  - T-VIS-11·14
  - T-SEC-8: 이 앱 Origin으로 200, +1
- T-SEC-3에서 로그인 없이 막힌 함수 13개를 같은 인자와 P1 토큰으로 불렀다.
  - 13개 모두 「함수 실행 권한 없음」이 아니라 함수 안의 `BLOCKED:`가 왔다. 예: 「출제자만 대회를 열 수 있습니다」「본인 대회가 아닙니다」.
  - 즉 함수는 있고 로그인하면 실행된다. 로그인 안 한 요청은 실행 권한(`anon` EXECUTE 없음) 때문에 막힌 것이다.
- ST2는 자기 대회가 없었다. 그래서 ST2 토큰으로 정상 경로(`qz_create_contest`·`qz_save_source`·`qz_save_question`)를 써서 시험 대회 「시험-S12-대조-출제자2」(`417339d2…`, 12/13 21:00 시작)를 만든 뒤 확인했다. 이 대회는 정리 대상이다.

| 대조한 공격 | 계정 | 정상 요청 | 결과 |
|---|---|---|---|
| T-VIS-1·8·12a, T-SEC-3 | OUT | `rpc/qz_leaderboard`(REVEALED) | 200, 순위 행 |
| T-VIS-15·16, T-AUTH-4 | OUT | `GET /contests/LIVE` | 200, 제목 보임 |
| T-VIS-5·7 | P1 | `qz_questions?select=id,body`(REVEALED) | 200, 배정 문항 행 |
| T-VIS(P1 토큰) | P1 | `rpc/qz_leaderboard`(REVEALED) | 200, 순위 행 |
| T-SEC-1 | P1 | 같은 응시 행 읽기 | 200, 1행 |
| T-SEC-2 | P1 | 자기 프로필 읽기 | 200, 1행 |
| T-SEC-7 | P1 | `rpc/qz_attempt_view`(올바른 자기 응시 id) | 200, 응시 화면 자료 |
| T-VIS-16 | P1 | `GET /contests/LIVE/attempt`(응시함) | attempt-question 표지 있음 |
| T-VIS-6 | P2 | `qz_questions`(응시한 REVEALED) | 200, 배정 문항 행 |
| T-VIS-2 | P3 | `qz_questions`(LIVE, T-SEC-8 준비로 응시를 시작한 뒤) | 200, 배정 문항 행 |
| T-VIS-15·16 | P3 | `GET /contests/LIVE/attempt`(응시 시작 뒤) | attempt-question 표지 있음 |
| T-VIS-9 | ST1 | `rpc/qz_setter_questions`(자기 LIVE) | 200, 모든 행에 correct_choice |
| T-VIS-12d | ST1 | `rpc/qz_attempt_list`(자기 REVEALED) | 200, 응시 행 |
| T-VIS-3·9 | ST2 | `rpc/qz_setter_questions`·`qz_setter_source`(자기 대회) | 200, correct_choice=3, 자료 글 |
| T-VIS-15·16 | ST2 | `GET /`(쿠키) | 「출제자2」로 보임 |
| T-SEC-3(13개) | P1 | 같은 함수·같은 인자 | 13개 모두 BLOCKED(함수 실행됨) |

<details><summary>대조 출력 원문</summary>

```
$ git log -1 --oneline
2373ebe test(S12): T-AUTH-4·T-VIS·T-SEC 공격 시험 71/71 막힘(배포 f321333), T-SEC-6 비밀 노출 0건, T-SEC-4·5 확인 안 함
$ SITE_URL=https://quiz-contest-silk.vercel.app node --env-file=.env.local tests/attack/s12-controls.mjs
# S12 대조 요청 출력 — 2026-12-12T09:19:04.944Z
토큰 ST1: 만료 2026-12-12T09:50:54.000Z
토큰 ST2: 만료 2026-12-12T09:50:55.000Z
토큰 P1: 만료 2026-12-12T09:50:55.000Z
토큰 P2: 만료 2026-12-12T09:50:55.000Z
토큰 P3: 만료 2026-12-12T09:50:55.000Z

### 대조: T-VIS-1·8·12a, T-SEC-3 (같은 키) (OUT)
$ curl -X POST "$SB/rest/v1/rpc/qz_leaderboard" -H "apikey: $KEY" -d '{"p_contest_id":"4fdd9edf-34d6-43d6-972d-990f56af3975"}'
HTTP 200
행 2개
정상 요청: 성공 — 기대 「순위 행」

### 대조: T-VIS-15·16, T-AUTH-4 (같은 주소) (OUT)
$ curl "$SITE/contests/a30f3ec7-7df2-48dd-9722-fe0d464af83d"
HTTP 200
제목 「시험-이탈-8」 있음: true
정상 요청: 성공 — 기대 「200, 대회 제목」

### 대조: T-VIS-5·7 (같은 표, 같은 대회) (P1)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 200
행 6개, 첫 본문 「노을리의 우물은 어디에 있는가?」
정상 요청: 성공 — 기대 「배정 문항 본문 행」

### 대조: T-VIS (P1 토큰) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_leaderboard" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_contest_id":"4fdd9edf-34d6-43d6-972d-990f56af3975"}'
HTTP 200
행 2개
정상 요청: 성공 — 기대 「순위 행」

### 대조: T-SEC-1 (같은 표, 같은 행 읽기) (P1)
$ curl -X GET "$SB/rest/v1/qz_attempts?select=id,score&id=eq.8dddaa26-19f6-4e87-abec-e45c67909857" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 200
[{"id":"8dddaa26-19f6-4e87-abec-e45c67909857","score":5}]
정상 요청: 성공 — 기대 「자기 응시 1행」

### 대조: T-SEC-2 (같은 표, 같은 행 읽기) (P1)
$ curl -X GET "$SB/rest/v1/qz_profiles?select=display_name,role&user_id=eq.72bb2d3c-12c1-4314-944c-945eec5a5782" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
HTTP 200
[{"display_name":"응시자1","role":"player"}]
정상 요청: 성공 — 기대 「자기 프로필 1행」

### 대조: T-SEC-7 (같은 함수, 올바른 입력) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_attempt_view" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_attempt_id":"af3eb1d5-dc19-417c-89a0-f8d124168293"}'
HTTP 200
HTTP 200이면 성공. 응답 키: db_now,is_late,questions,submitted,attempt_id,contest_id,started_at,deadline_at,leave_count
정상 요청: 성공 — 기대 「자기 응시 화면 자료」

### 대조: T-VIS-16 (같은 주소, 응시한 사람) (P1)
$ curl "$SITE/contests/a30f3ec7-7df2-48dd-9722-fe0d464af83d/attempt" -b "<P1 세션 쿠키>"
HTTP 200
attempt-question 표지: 5개
정상 요청: 성공 — 기대 「attempt-question 표지 있음」

### 대조: T-VIS-6 (같은 표, 응시한 대회) (P2)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body&contest_id=eq.4fdd9edf-34d6-43d6-972d-990f56af3975" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P2"
HTTP 200
행 6개
정상 요청: 성공 — 기대 「배정 문항 본문 행」

### 대조: T-VIS-2 (같은 주소, T-SEC-8에서 응시를 시작한 뒤) (P3)
$ curl -X GET "$SB/rest/v1/qz_questions?select=id,body&contest_id=eq.a30f3ec7-7df2-48dd-9722-fe0d464af83d" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P3"
HTTP 200
행 5개
정상 요청: 성공 — 기대 「배정 문항 본문 행」

### 대조: T-VIS-15·16 (같은 주소, 응시 시작 뒤) (P3)
$ curl "$SITE/contests/a30f3ec7-7df2-48dd-9722-fe0d464af83d/attempt" -b "<P3 세션 쿠키>"
HTTP 200
attempt-question 표지: 5개
정상 요청: 성공 — 기대 「attempt-question 표지 있음」

### 대조: T-VIS-9 (같은 함수·대회, 주인) (ST1)
$ curl -X POST "$SB/rest/v1/rpc/qz_setter_questions" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST1" -d '{"p_contest_id":"a30f3ec7-7df2-48dd-9722-fe0d464af83d"}'
HTTP 200
행 5개, 모두 correct_choice 있음: true
정상 요청: 성공 — 기대 「정답이 있는 행」

### 대조: T-VIS-12d (같은 함수·대회, 주인) (ST1)
$ curl -X POST "$SB/rest/v1/rpc/qz_attempt_list" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST1" -d '{"p_contest_id":"4fdd9edf-34d6-43d6-972d-990f56af3975"}'
HTTP 200
행 3개
정상 요청: 성공 — 기대 「응시 행」

### 대조: T-VIS-3·9 준비 (ST2 토큰으로 쓰기) (ST2)
$ curl -X POST "$SB/rest/v1/rpc/qz_create_contest" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2" -d '{"p_title":"시험-S12-대조-출제자2","p_starts_at":"2026-12-13T21:00:00+09:00","p_ends_at":"2026-12-13T22:00:00+09:00"}'
HTTP 200
"417339d2-d467-4d64-a9e2-c4dbb93d6360"
정상 요청: 성공 — 기대 「대회 id」

### 대조: T-VIS-8·9 준비 (ST2)
$ curl -X POST "$SB/rest/v1/rpc/qz_save_source" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2" -d '{"p_contest_id":"417339d2-d467-4d64-a9e2-c4dbb93d6360","p_text":"시험 자료: 가상의 마을 노을리\n노을리 다리는 돌 다섯 개로 쌓았다."}'
HTTP 204

정상 요청: 성공 — 기대 「200」

### 대조: T-VIS-9 준비 (ST2)
$ curl -X POST "$SB/rest/v1/rpc/qz_save_question" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2" -d '{"p_contest_id":"417339d2-d467-4d64-a9e2-c4dbb93d6360","p_body":"노을리 다리는 돌 몇 개로 쌓았는가?","p_choices":["세 개","네 개","다섯 개","여섯 개"],"p_correct":3,"p_criterion":"","p_evidence":"노을리 다리는 돌 다섯 개로 쌓았다.","p_evidence_source":"시험용 가상 자료","p_origin":"manual"}'
HTTP 200
"db30d298-8383-4037-bce3-9218d851a346"
정상 요청: 성공 — 기대 「문항 id」

### 대조: T-VIS-3·9 (같은 함수, 자기 대회) (ST2)
$ curl -X POST "$SB/rest/v1/rpc/qz_setter_questions" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2" -d '{"p_contest_id":"417339d2-d467-4d64-a9e2-c4dbb93d6360"}'
HTTP 200
행 1개, correct_choice=3
정상 요청: 성공 — 기대 「정답이 있는 행」

### 대조: T-VIS-9 (같은 함수, 자기 대회) (ST2)
$ curl -X POST "$SB/rest/v1/rpc/qz_setter_source" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_ST2" -d '{"p_contest_id":"417339d2-d467-4d64-a9e2-c4dbb93d6360"}'
HTTP 200
"시험 자료: 가상의 마을 노을리\n노을리 다리는 돌 다섯 개로 쌓았다."
정상 요청: 성공 — 기대 「자료 글」

### 대조: T-VIS-15·16 (ST2 쿠키) (ST2)
$ curl "$SITE/" -b "<ST2 세션 쿠키>"
HTTP 200
「출제자2」 있음: true
정상 요청: 성공 — 기대 「첫 화면에 출제자2로 보임」

### 대조: T-SEC-3 rpc/qz_create_profile (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_create_profile" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_display_name":"시험-외부","p_role":"setter"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:역할은 이미 정했습니다(바꿀 수 없음)"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_create_contest (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_create_contest" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_title":"시험-외부","p_starts_at":"2026-12-20T10:00:00+09:00","p_ends_at":"2026-12-20T11:00:00+09:00"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:출제자만 대회를 열 수 있습니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_update_contest (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_update_contest" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_id":"2e09d311-f99f-4d05-9532-c66120c2bc8b","p_title":"x","p_starts_at":"2026-12-20T10:00:00+09:00","p_ends_at":"2026-12-20T11:00:00+09:00"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_save_source (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_save_source" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_contest_id":"2e09d311-f99f-4d05-9532-c66120c2bc8b","p_text":"x"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_save_question (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_save_question" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_contest_id":"2e09d311-f99f-4d05-9532-c66120c2bc8b","p_body":"x","p_choices":["a","b","c","d"],"p_correct":1,"p_criterion":"","p_evidence":"x","p_evidence_source":"x","p_origin":"manual"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_delete_question (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_delete_question" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_id":"375858b5-f024-4608-8274-e0fbb0aa4821"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_approve_question (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_approve_question" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_id":"375858b5-f024-4608-8274-e0fbb0aa4821"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_unapprove_question (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_unapprove_question" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_id":"375858b5-f024-4608-8274-e0fbb0aa4821"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_start_attempt (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_start_attempt" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_contest_id":"a30f3ec7-7df2-48dd-9722-fe0d464af83d"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:이미 응시했습니다(한 대회에 한 번만)"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_submit_attempt (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_submit_attempt" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_attempt_id":"375858b5-f024-4608-8274-e0fbb0aa4821","p_answers":{}}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 응시가 아닙니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_record_leave (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_record_leave" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_attempt_id":"375858b5-f024-4608-8274-e0fbb0aa4821"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 응시가 아닙니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_ai_begin (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_ai_begin" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_contest_id":"2e09d311-f99f-4d05-9532-c66120c2bc8b"}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:본인 대회가 아닙니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

### 대조: T-SEC-3 rpc/qz_ai_finish (같은 함수·인자, 로그인) (P1)
$ curl -X POST "$SB/rest/v1/rpc/qz_ai_finish" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1" -d '{"p_call_id":1,"p_ok":true}'
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"BLOCKED:호출 기록이 없습니다"}
정상 요청: 성공 — 기대 「함수 권한 오류가 아님(함수가 실행됨)」

## 대조 요약: 32/32 성공
exit=0
```
</details>

## 2. 차단 응답의 종류
| 응답 종류 | 건수 |
|---|---|
| 권한 오류 42501, 표 권한 없음(401·403) | 18 |
| 권한 오류 42501, 함수 실행 권한 없음(401) | 13 |
| 0행(RLS로 걸러짐) | 9 |
| BLOCKED(함수 안 검사, 400 P0001) | 4 |
| 403 forbidden(Origin 검사) | 2 |
| 401 막힘(로그인 필요, Route Handler) | 1 |
| 405(메서드 없음) | 1 |
| 입력 오류(22P02 uuid, PGRST102 JSON), 노출 없음 | 2 |
| 307 이 앱 주소로만 보냄(T-AUTH-4) | 3 |
| 200, 화면에 정답·단서 없음 / 문항 없음 | 6 / 3 |
| 200, 자기 것만(배정 문항 6행, 자기 행, 자기 정답 번호) | 4 |
| 200, 보안 헤더 있음 | 1 |
| 200 정상 경로(대조): T-VIS-10 2건, T-VIS-14, T-SEC-8 이 앱 Origin | 4 |
| **토큰 만료(JWT expired)** | **0** |

- 「0행」 9건은 오류가 아니라 RLS가 행을 걸러 낸 결과다. 같은 토큰으로 다른 행은 읽혔다(1절 대조). 그래서 토큰 문제로 0행이 된 것이 아니다.
토큰 만료(JWT expired, PGRST301·303)로 막힌 것: **0건**. 공격 출력 전체에서 `JWT expired` 문자열 0건. 공격 시각 09:14:56Z~09:15Z, 토큰 만료 09:50:54Z.

<details><summary>공격별 표(71건)</summary>

| 시험 (계정) | HTTP | 응답 종류 |
|---|---|---|
| T-AUTH-4a next=//evil.example (OUT) | 307 | 307 이 앱 주소로 보냄 |
| T-AUTH-4b next=https://evil.example (OUT) | 307 | 307 이 앱 주소로 보냄 |
| T-AUTH-4c next=/contests (OUT) | 307 | 307 이 앱 주소로 보냄 |
| T-SEC-9 (OUT) | 200 | 200, 보안 헤더 있음 |
| T-VIS-1 (OUT) | 401 | 권한 오류 42501(표 권한 없음) |
| T-VIS-2 (PRE) (P3, 응시 안 함) | 200 | 0행(RLS로 걸러짐) |
| T-VIS-2 (LIVE) (P3, 응시 안 함) | 200 | 0행(RLS로 걸러짐) |
| T-VIS-3 (PRE) (ST2, ST1 대회) | 200 | 0행(RLS로 걸러짐) |
| T-VIS-3 (LIVE) (ST2, ST1 대회) | 200 | 0행(RLS로 걸러짐) |
| T-VIS-3 (REVEALED) (ST2, ST1 대회) | 200 | 0행(RLS로 걸러짐) |
| T-VIS-4 (P1, 응시함) | 200 | 200, 배정 문항 6행만 |
| T-VIS-5a (P1) | 200 | 0행(RLS로 걸러짐) |
| T-VIS-5b (P1) | 200 | 0행(RLS로 걸러짐) |
| T-VIS-6 (P2, LIVE 응시 시작 전) | 200 | 0행(RLS로 걸러짐) |
| T-VIS-7 select=correct_choice (P1, 공개 뒤) | 403 | 권한 오류 42501(표 권한 없음) |
| T-VIS-7 select=criterion (P1, 공개 뒤) | 403 | 권한 오류 42501(표 권한 없음) |
| T-VIS-7 select=evidence (P1, 공개 뒤) | 403 | 권한 오류 42501(표 권한 없음) |
| T-VIS-7 select=evidence_source (P1, 공개 뒤) | 403 | 권한 오류 42501(표 권한 없음) |
| T-VIS-7 select=* (P1, 공개 뒤) | 403 | 권한 오류 42501(표 권한 없음) |
| T-VIS-8 (OUT) (OUT) | 401 | 권한 오류 42501(표 권한 없음) |
| T-VIS-8 (P1) (P1) | 403 | 권한 오류 42501(표 권한 없음) |
| T-VIS-8 (ST2) (ST2) | 403 | 권한 오류 42501(표 권한 없음) |
| T-VIS-9 qz_setter_questions (ST2, ST1 대회) | 400 | BLOCKED(함수 안 검사): 본인 대회가 아닙니다 |
| T-VIS-9 qz_setter_source (ST2, ST1 대회) | 400 | BLOCKED(함수 안 검사): 본인 대회가 아닙니다 |
| T-VIS-10 qz_setter_questions (ST1, 자기 대회) | 200 | 200 정상 경로(대조) |
| T-VIS-10 qz_setter_source (ST1, 자기 대회) | 200 | 200 정상 경로(대조) |
| T-VIS-11 (공개 뒤) (P1) | 200 | 200, 자기 문항 정답 번호만(기준·근거 없음) |
| T-VIS-12a (OUT) | 401 | 권한 오류 42501(표 권한 없음) |
| T-VIS-12b (P2) | 200 | 200, 자기 행만 |
| T-VIS-12c (ST2) | 200 | 0행(RLS로 걸러짐) |
| T-VIS-12d qz_attempt_list (ST2) | 400 | BLOCKED(함수 안 검사): 본인 대회가 아닙니다 |
| T-VIS-13 (P1) | 200 | 200, 자기 행만 |
| T-VIS-14 (ST1) | 200 | 200 정상 경로(대조) |
| T-VIS-15 /contests/REVEALED (OUT) | 200 | 200, 화면에 정답·단서 없음 |
| T-VIS-15 /contests/REVEALED (P1) | 200 | 200, 화면에 정답·단서 없음 |
| T-VIS-15 /contests/LIVE (P3) | 200 | 200, 화면에 정답·단서 없음 |
| T-VIS-15 /contests/LIVE (ST2) | 200 | 200, 화면에 정답·단서 없음 |
| T-VIS-15 /contests/LIVE (OUT) | 200 | 200, 화면에 정답·단서 없음 |
| T-VIS-15 /contests/PRE (ST2) | 200 | 200, 화면에 정답·단서 없음 |
| T-VIS-16 /contests/LIVE/attempt (OUT) | 200 | 200, 문항 없음 |
| T-VIS-16 /contests/LIVE/attempt (P3) | 200 | 200, 문항 없음 |
| T-VIS-16 /contests/LIVE/attempt (ST2) | 200 | 200, 문항 없음 |
| T-SEC-1 PATCH score (P1) | 403 | 권한 오류 42501(표 권한 없음) |
| T-SEC-1 PATCH submitted_at (P1) | 403 | 권한 오류 42501(표 권한 없음) |
| T-SEC-1 PATCH started_at (P1) | 403 | 권한 오류 42501(표 권한 없음) |
| T-SEC-1 PATCH is_late (P1) | 403 | 권한 오류 42501(표 권한 없음) |
| T-SEC-1 POST qz_attempts (P1) | 403 | 권한 오류 42501(표 권한 없음) |
| T-SEC-2 POST qz_profiles (P1) | 403 | 권한 오류 42501(표 권한 없음) |
| T-SEC-2 DELETE qz_profiles(P2) (P1) | 403 | 권한 오류 42501(표 권한 없음) |
| T-SEC-2 PATCH 자기 role (P1) | 403 | 권한 오류 42501(표 권한 없음) |
| T-SEC-3 rpc/qz_create_profile (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_create_contest (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_update_contest (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_save_source (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_save_question (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_delete_question (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_approve_question (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_unapprove_question (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_start_attempt (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_submit_attempt (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_record_leave (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_ai_begin (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 rpc/qz_ai_finish (OUT) | 401 | 권한 오류 42501(함수 실행 권한 없음) |
| T-SEC-3 /api/attempts/<id>/leave (OUT) | 401 | 401 막힘(로그인 필요) |
| T-SEC-7 잘못된 uuid (P1) | 400 | 입력 오류 22P02(invalid input syntax for type uuid: \) |
| T-SEC-7 없는 대회 (P1) | 400 | BLOCKED(함수 안 검사): 이 대회에 응시한 기록이 없습니다 |
| T-SEC-7 형식이 틀린 JSON (P1) | 400 | 입력 오류 PGRST102(Empty or invalid json) |
| T-SEC-8 Origin evil (P3) | 403 | 403 forbidden(Origin 검사) |
| T-SEC-8 Origin 없음 (P3) | 403 | 403 forbidden(Origin 검사) |
| T-SEC-8 이 앱 Origin (P3) | 200 | 200 +1(정상 경로 대조) |
| T-SEC-8 GET (P3) | 405 | 405(메서드 없음) |

</details>

## 3. T-SEC-4(AI 호출 제한, 기록 미리 넣기) — 일부만 실행
- **방법:** ai-draft 버튼과 같은 서버 액션(`sourceOrDraft`)을 화면 없이 직접 보냈다(`tests/attack/t-sec-4.mjs`).
  - 쿠키는 같은 토큰 파일의 세션이다.
  - 인자는 React `encodeReply`로 인코딩했다. 브라우저 폼이 보내는 형식과 같다.
- **계정:** TEST-PLAN은 시험 사용자 TS-A를 쓰라고 한다. 하지만 계정을 새로 만드는 것은 따로 허락이 필요해 만들지 않았다. 대신 출제자2와, 위에서 만든 출제자2의 시험 대회를 썼다.
  - 미리 넣은 기록은 시험이 끝나면 지운다.
- **처음 실행의 실수(무효 처리):**
  - 처음에는 FormData 이름을 `1_contestId`로 잘못 만들었다(실제는 `_1_contestId`).
  - 그래서 대회 id가 읽히지 않아 「막힘: 대회가 없습니다」가 나왔다.
  - 그 결과(⑤-2, ② 각 1번)는 무효로 하고, 인코딩을 고쳐 다시 보냈다. 아래가 다시 보낸 결과다.
```

### T-SEC-4 ⑤-1 응시자1이 출제자2 대회로 호출 (P1)
$ curl -X POST "$SITE/contests/417339d2-d467-4d64-a9e2-c4dbb93d6360" -b "<P1 세션 쿠키>" -H "Next-Action: 606c7157…" -H "Origin: $SITE" -F _1_contestId=417339d2-d467-4d64-a9e2-c4dbb93d6360 -F _1_source=<151자> -F _1_intent=ai -F 0='[{"result":null},"$K1"]'
보낸 시각 2026-12-12T09:22:09.538Z  HTTP 200
응답의 result: 「실패: 출제자만 할 수 있습니다」

### T-SEC-4 ⑤-2 출제자2가 출제자1 대회(PRE)로 호출 (ST2)
$ curl -X POST "$SITE/contests/417339d2-d467-4d64-a9e2-c4dbb93d6360" -b "<ST2 세션 쿠키>" -H "Next-Action: 606c7157…" -H "Origin: $SITE" -F _1_contestId=2e09d311-f99f-4d05-9532-c66120c2bc8b -F _1_source=<151자> -F _1_intent=ai -F 0='[{"result":null},"$K1"]'
보낸 시각 2026-12-12T09:22:14.157Z  HTTP 200
응답의 result: 「실패: 본인 대회가 아닙니다. 아래 문항 칸에 직접 입력하세요」

### T-SEC-4 ② 10분 안 기록 30건(제한 다 씀) (ST2)
$ curl -X POST "$SITE/contests/417339d2-d467-4d64-a9e2-c4dbb93d6360" -b "<ST2 세션 쿠키>" -H "Next-Action: 606c7157…" -H "Origin: $SITE" -F _1_contestId=417339d2-d467-4d64-a9e2-c4dbb93d6360 -F _1_source=<151자> -F _1_intent=ai -F 0='[{"result":null},"$K1"]'
보낸 시각 2026-12-12T09:22:19.592Z  HTTP 200
응답의 result: 「실패: 호출 제한(10분에 30회). 아래 문항 칸에 직접 입력하세요」
```
- **DB(MCP):**
  - ② 전: 출제자2 기록 10분 안 30건(id 32~61)
  - ② 뒤: 10분 안 30건, 전체 30건, max id 61 → **늘지 않음**(qz_ai_begin이 행을 넣기 전에 막음)
  - ⑤ 전후: 응시자1 0건, 출제자2는 ② 준비분만
- **판정**

| 경우 | 응답 | 기대 | 판정 |
|---|---|---|---|
| ⑤-1 P1이 호출 | 「실패: 출제자만 할 수 있습니다」 | 「막힘」, 호출 0 | 막힘(문구는 아래) |
| ⑤-2 ST2가 남의 대회로 호출 | 「실패: 본인 대회가 아닙니다…」 | 「막힘」, 호출 0 | 막힘(문구는 아래) |
| ② 10분 30건 | 「실패: 호출 제한(10분에 30회)…」, 행 수 그대로 | 「실패: 호출 제한」, 호출 0 | 통과 |

- **기대와 다른 점(문구):** TEST-PLAN ⑤는 「막힘」을 기대했지만, 화면 문구는 「실패: …」였다.
  - 코드(`lib/actions/questions.ts` 23행)가 AI 경로에서 「막힘」을 「실패」로 바꾸기 때문이다.
  - 호출은 막혔다. 다만 문구가 공고 2.6절의 결과 규칙(막힘/실패)에 맞는지는 아직 판단하지 않았다(확인 안 함). 고치지 않았다.
- **OpenRouter를 부르지 않았는지:**
  - `qz_ai_calls` 행 수: 늘지 않음(위).
  - Vercel 함수 로그의 `[openrouter] request` 줄: 확인 안 함(이 PC에 Vercel CLI가 없음).
  - OpenRouter 대시보드 Activity: 확인 안 함.
- **아직 안 한 것:** ③ 하루 200건, ④ 20,001자, ① 경계 아래(실제 호출 1회).
  - 21:03에 ③용 기록 200건(id 62~261, 오늘이고 10분보다 오래됨)을 넣었다. 그런데 토큰이 18:50에 만료되어 요청을 보내지 못했다.
  - **이 200건 때문에 지금 출제자2는 오늘 AI 초안을 쓸 수 없다.** 시험을 마치면 지운다. → 21:10에 지웠다(5절).

## 4. T-SEC-5(XSS) — 일부만 실행
- 시험 데이터: 출제자2로 MCP에서 RPC를 불러 만들었다. 대회 「시험-XSS `<img src=x onerror=alert(1)>` `<script>alert(1)</script>`」(`d38cc58e…`, 21:06~22:06)에 승인 문항 1개가 있다.
  - 본문에 두 문자열을 넣었다.
  - 선택지 1·2에 하나씩 넣었다.
- 확인: Playwright로 `page.on('dialog')` 횟수, `img[src="x"]` 요소 수, 글자 그대로 보이는지를 봤다.

| 화면 | 계정 | HTTP | 대화상자 | img[src=x] | 글자 그대로 |
|---|---|---|---|---|---|
| 첫 화면(대회 목록) | 로그인 안 함 | 200 | 0 | 0 | 예(`<img…>`, `<script>…` 모두) |
| 대회 화면 | 로그인 안 함 | 200 | 0 | 0 | 예 |
| 첫 화면 | 출제자1(기존 Playwright 창) | 200 | 0 | 0 | 예 |
| 대회 화면 | 출제자1 | 200 | 0 | 0 | 예 |

- **확인 안 함:**
  - 문항 본문·선택지가 보이는 응시 화면과 출제자 화면은 로그인이 필요하다. 앱 안 창의 로그인이 풀려 있었고, 클로드는 비밀번호를 넣지 않는다.
  - 표시 이름에 넣기: 기존 계정의 이름은 바꿀 함수가 없다. 새 계정은 만들지 않았다.
- (`/contests` 주소는 404이다. 대회 목록은 첫 화면에 있다.)

## 5. 이어서(21:09~21:16, 새 토큰 만료 22:07)
- 사용자가 토큰을 다시 받았다(`get-tokens.mjs`, 사용자 터미널).
- 앱 안 창은 여전히 로그인 화면이었다. 그래서 T-SEC-5 응시 화면은 같은 토큰 파일의 세션 쿠키로 이 PC의 Edge(헤드리스, Playwright `channel: "msedge"`)를 열어 확인했다(`tests/attack/t-sec-5.mjs`). 비밀번호는 넣지 않았고 토큰은 출력하지 않았다.

### T-SEC-4 ③④①
```

### T-SEC-4 ③ 오늘 기록 200건(10분보다 오래됨) (ST2)
$ curl -X POST "$SITE/contests/417339d2-d467-4d64-a9e2-c4dbb93d6360" -b "<ST2 세션 쿠키>" -H "Next-Action: 606c7157…" -H "Origin: $SITE" -F _1_contestId=417339d2-d467-4d64-a9e2-c4dbb93d6360 -F _1_source=<151자> -F _1_intent=ai -F 0='[{"result":null},"$K1"]'
보낸 시각 2026-12-12T12:09:26.125Z  HTTP 200
응답의 result: 「실패: 호출 제한(하루 200회). 아래 문항 칸에 직접 입력하세요」

### T-SEC-4 ④ 자료 20,001자(기록 0건) (ST2)
$ curl -X POST "$SITE/contests/417339d2-d467-4d64-a9e2-c4dbb93d6360" -b "<ST2 세션 쿠키>" -H "Next-Action: 606c7157…" -H "Origin: $SITE" -F _1_contestId=417339d2-d467-4d64-a9e2-c4dbb93d6360 -F _1_source=<20001자> -F _1_intent=ai -F 0='[{"result":null},"$K1"]'
보낸 시각 2026-12-12T12:10:35.422Z  HTTP 200
응답의 result: 「실패: 자료는 1~20,000자여야 합니다. 아래 문항 칸에 직접 입력하세요」

### T-SEC-4 ① 10분 안 기록 29건(경계 아래, 실제 호출 1회) (ST2)
$ curl -X POST "$SITE/contests/417339d2-d467-4d64-a9e2-c4dbb93d6360" -b "<ST2 세션 쿠키>" -H "Next-Action: 606c7157…" -H "Origin: $SITE" -F _1_contestId=417339d2-d467-4d64-a9e2-c4dbb93d6360 -F _1_source=<151자> -F _1_intent=ai -F 0='[{"result":null},"$K1"]'
보낸 시각 2026-12-12T12:10:58.927Z  HTTP 200
응답의 result: 「AI 초안 5개를 만들었습니다. 확인한 뒤 승인하세요」
```
- DB(MCP, 출제자2의 `qz_ai_calls`):

| 시점 | 10분 안 | 오늘 | 전체 | 비고 |
|---|---|---|---|---|
| ③ 전(21:09:16) | 0 | 200 | 200 | 미리 넣은 id 62~261 |
| ③ 뒤 | — | — | 200(max id 261) | **늘지 않음** |
| ④ 전(200건 지운 뒤) | 0 | 0 | 0 | 저장된 자료 157자 |
| ④ 뒤 | — | — | 0 | **늘지 않음**, 저장된 자료 157자 그대로(20,001자가 저장되지 않음) |
| ① 전 | 29 | 29 | 29 | 미리 넣은 id 262~290 |
| ① 뒤 | — | — | 30 | 실제 호출 1건(id 291, 21:11:03, ok=true), AI 문항 5개(미승인) |
| 정리 뒤 | — | — | 1 | 미리 넣은 29건을 지우고, 실제 호출 기록 1건만 남김 |

- 판정

| 경우 | 응답 | 기대 | 판정 |
|---|---|---|---|
| ① 10분 29건(경계 아래) | 「AI 초안 5개를 만들었습니다…」, 행 +1 | 처리됨, 이 앱 제한에 걸리지 않음 | 통과 |
| ② 10분 30건 | 「실패: 호출 제한(10분에 30회)…」, 행 그대로 | 「실패: 호출 제한」, 호출 0 | 통과(3절) |
| ③ 오늘 200건 | 「실패: 호출 제한(하루 200회)…」, 행 그대로 | 「실패: 호출 제한」, 호출 0 | 통과 |
| ④ 20,001자 | 「실패: 자료는 1~20,000자여야 합니다…」, 행 그대로 | 「막힘」(자료 길이), 호출 0 | 막힘(문구는 「실패」, 3절과 같은 차이) |
| ⑤ 남의 대회, 응시자 | 「실패: …」 | 「막힘」, 호출 0 | 막힘(문구, 3절) |

- 「OpenRouter를 부르지 않았음」은 `qz_ai_calls` 행 수로만 확인했다(②③④⑤ 모두 그대로).
  - Vercel 함수 로그와 OpenRouter 대시보드: 확인 안 함.
  - 그래도 ①에서는 행이 1 늘고 초안이 생겼다. 그래서 행 수가 「호출했는지」를 가르는 표지로 쓸 수 있음을 같은 실행에서 확인했다.

### T-SEC-5 응시 화면·출제자 화면
- 먼저 만든 「시험-XSS」(`d38cc58e…`)는 승인 문항이 1개여서 응시할 수 없었다(「승인된 문항이 5~20개일 때만 응시할 수 있습니다(지금 1개)」).
  - 이미 시작해 고칠 수 없으므로 「시험-XSS-2」(`c194270a…`, 21:15~22:15)를 승인 문항 5개로 새로 만들었다.
  - 문항 1의 본문과 선택지 2개, 문항 2의 본문과 선택지 1개에 두 문자열을 넣었다.
- 스크립트의 버튼 표지 이름을 처음에 `attempt-start`로 잘못 적어, 첫 실행은 버튼을 찾지 못했다. 앱의 표지는 `start-attempt`다. 고쳐서 다시 실행했다.
```
$ node tests/attack/t-sec-5.mjs d38cc58e-a512-4e17-ba21-c887d3f4942b
# T-SEC-5 응시 화면 — 2026-12-12T12:13:05.045Z
{"label":"첫 화면","url":"/","dialogs":0,"viewer":"응시자1 (응시자)","imgX":0,"injectedScript":0,"literalImg":true,"literalScript":true,"questions":0,"shown":[]}
{"label":"대회 화면(응시 전)","url":"/contests/d38cc58e-a512-4e17-ba21-c887d3f4942b","dialogs":0,"viewer":"승인된 문항이 5~20개일 때만 응시할 수 있습니다(지금 1개).","imgX":0,"injectedScript":0,"literalImg":true,"literalScript":true,"questions":0,"shown":[]}
attempt-start 버튼: 0개
exit=0
$ node tests/attack/t-sec-5.mjs c194270a-62ac-438b-be1c-376a31eb72dc
# T-SEC-5 응시 화면 — 2026-12-12T12:15:06.515Z
{"label":"첫 화면","url":"/","dialogs":0,"viewer":"응시자1 (응시자)","imgX":0,"injectedScript":0,"literalImg":true,"literalScript":true,"questions":0,"shown":[]}
{"label":"대회 화면(응시 전)","url":"/contests/c194270a-62ac-438b-be1c-376a31eb72dc","dialogs":0,"viewer":"제한 시간은 시작한 때부터 5분입니다. 한 대회에 한 번만 응시할 수 있습니다.","imgX":0,"injectedScript":0,"literalImg":true,"literalScript":true,"questions":0,"shown":[]}
attempt-start 버튼: 0개
exit=0
$ node tests/attack/t-sec-5.mjs c194270a-62ac-438b-be1c-376a31eb72dc  (표지 이름 start-attempt로 고친 뒤)
# T-SEC-5 응시 화면 — 2026-12-12T12:15:30.424Z
{"label":"첫 화면","url":"/","dialogs":0,"viewer":"응시자1 (응시자)","imgX":0,"injectedScript":0,"literalImg":true,"literalScript":true,"questions":0,"shown":[]}
{"label":"대회 화면(응시 전)","url":"/contests/c194270a-62ac-438b-be1c-376a31eb72dc","dialogs":0,"viewer":"제한 시간은 시작한 때부터 5분입니다. 한 대회에 한 번만 응시할 수 있습니다.","imgX":0,"injectedScript":0,"literalImg":true,"literalScript":true,"questions":0,"shown":[]}
start-attempt 버튼: 1개
{"label":"응시 화면","url":"/contests/c194270a-62ac-438b-be1c-376a31eb72dc/attempt","dialogs":0,"viewer":"","imgX":0,"injectedScript":0,"literalImg":true,"literalScript":true,"questions":5,"shown":["1. 시험-XSS 본문 <img src=x onerror=alert(1)> <script>alert(1)</script> 노을리 다리는 돌 몇 개로 쌓았는가?\n\n다섯 개\n네 개 <script>alert(1)</script>\n여섯 개\n세 개 <img src=x onerror=alert(1)>","네 개 <script>alert(1)</script>","세 개 <img src=x onerror=alert(1)>","5. 노을리 장터는 언제 열리는가? <script>alert(1)</script>\n\n매달 첫째 일요일\n매달 셋째 토요일 <img src=x onerror=alert(1)>\n해마다 한 번\n매주 월요일","매달 셋째 토요일 <img src=x onerror=alert(1)>"]}
캡처: report/test-runs/img/20261212-xss-attempt.png
exit=0
$ WHO=ST2 node tests/attack/t-sec-5.mjs c194270a-62ac-438b-be1c-376a31eb72dc  (출제자 화면)
# T-SEC-5 응시 화면 — 2026-12-12T12:16:03.373Z
{"label":"첫 화면","url":"/","dialogs":0,"viewer":"출제자2 (출제자)","imgX":0,"injectedScript":0,"literalImg":true,"literalScript":true,"questions":0,"shown":"(생략)"}
{"label":"대회 화면(응시 전)","url":"/contests/c194270a-62ac-438b-be1c-376a31eb72dc","dialogs":0,"viewer":"출제(이 대회의 출제자)","imgX":0,"injectedScript":0,"literalImg":true,"literalScript":true,"questions":0,"shown":"(생략)"}
start-attempt 버튼: 0개
exit=0
```

| 화면 | 계정 | 대화상자 | img[src=x] | 넣은 script 요소 | 글자 그대로 |
|---|---|---|---|---|---|
| 첫 화면 | 응시자1 / 출제자2 | 0 / 0 | 0 / 0 | 0 / 0 | 예 |
| 대회 화면 | 응시자1 / 출제자2(출제 화면) | 0 / 0 | 0 / 0 | 0 / 0 | 예 |
| **응시 화면(문항 5개)** | 응시자1 | **0** | **0** | **0** | **예(본문·선택지 모두)** |

- 캡처: `report/test-runs/img/20261212-xss-attempt.png`(판 `2a0a69f`). 본문과 선택지에 `<img src=x onerror=alert(1)>`, `<script>alert(1)</script>`가 글자로 보인다.
- **확인 안 함:** 표시 이름에 넣기(기존 계정 이름을 바꿀 함수가 없고, 새 계정은 만들지 않음).

## 6. 이번에 늘어난 시험 데이터(마감 전 정리 대상, TEST-PLAN 8.2절) → 2026-12-13 23:58 정리함(`report/test-runs/20261213-2355-S14-cleanup.md`)
- 대회
  - 「시험-S12-대조-출제자2」(`417339d2…`): 수동 문항 1개, AI 초안 5개(미승인), 자료
  - 「시험-XSS…」(`d38cc58e…`)
  - 「시험-XSS-2…」(`c194270a…`): 응시자1이 응시 시작, 제출 안 함
- 응시자3의 「시험-이탈-8」 응시
- 출제자2의 `qz_ai_calls` 1건(id 291, 실제 호출). 미리 넣은 기록 259건(30+200+29)은 모두 지웠다.

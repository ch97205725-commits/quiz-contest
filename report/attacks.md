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
- **남긴 시험 데이터:** T-SEC-8 준비로 P3가 LIVE에 응시를 시작했다(응시 id `78dbdca6…`, `leave_count` 1, 제출 안 함). 마감 전 정리(TEST-PLAN 8.2절) 대상이다.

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

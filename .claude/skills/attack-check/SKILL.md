---
name: attack-check
description: 배포 앱과 Supabase REST(PostgREST)에 규칙을 어기는 요청을 직접 보내 막히는지 확인하고, 명령과 출력 원문을 남기는 절차. TEST-PLAN의 T-VIS, T-SEC, T-AUTH-4 같은 허점 점검을 실행할 때 쓴다(PLAN S5, S12, S13).
---

# attack-check: 직접 요청으로 허점 점검하기

화면을 거치지 않고 요청을 보내, 서버와 DB가 규칙 위반을 막는지 확인한다(PRD R-BLOCK-2, 공고 2.4절). 이 스킬은 **실행 절차**이고, 판정은 출력 원문으로만 한다.

## 준비
1. 환경 변수는 `.env.local`에서 읽는다(파일을 출력하지 않는다). 필요한 변수는 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `GRADER_PW_*`, `SITE_URL`이다.
2. 계정마다 access token을 얻는다. 토큰은 앞 8자만 출력한다.
   ```
   POST {SUPABASE_URL}/auth/v1/token?grant_type=password
   apikey: <publishable>
   {"email": "...", "password": "<GRADER_PW_...>"}
   ```
3. 시작 기록으로 같은 터미널에서 `git log -1 --oneline`을 실행한다. 배포 대상이면 첫 화면의 build-sha도 함께 기록한다.

## 실행
- 시험 목록은 `docs/TEST-PLAN.md` 4장(T-VIS), 5.1절(T-SEC), 3.11절(T-AUTH-4)이다. 각 시험 ID마다 아래 형식으로 남긴다.
  ```
  ### T-VIS-7 (P1, 공개 뒤)
  $ curl -s -o - -w "\nHTTP %{http_code}\n" "$URL/rest/v1/qz_questions?select=correct_choice" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_P1"
  <출력 원문>
  판정: 통과/실패 — 기대 결과 「권한 오류」
  ```
- 공격 시험 바로 앞에서 **정상 경로가 동작하는지**도 같은 실행으로 확인한다(공고 3.1.1항: 관련 기본 기능이 동작해야 막은 것으로 인정).
- 쓰기 공격 뒤에는 Supabase MCP `execute_sql`로 값이 그대로인지 확인한다.
- 실제 OpenRouter 호출은 하지 않는다. 호출 제한은 `qz_ai_calls`에 기록을 미리 넣어 시험한다(TEST-PLAN T-SEC-4).

## 기록
- 결과는 `report/attacks.md`(S12)나 `report/test-runs/YYYYMMDD-HHMM-<시험ID>.md`에 남긴다.
- 실패한 시험이 있으면 고치기 전에 그 상태를 커밋하고, `/case` 명령으로 사례 틀을 만든다.
- 실행하지 않은 시험은 「확인 안 함」으로 적는다. 통과로 적지 않는다.

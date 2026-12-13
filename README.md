# 공정한 온라인 퀴즈 대회

## 앱 주소

https://quiz-contest-silk.vercel.app

- 화면 하단의 `판`(build-sha)은 배포된 커밋의 앞 7자리다.
- 제출자: 1990 최현지

## 쓰는 법

(구현 중. 마감 전 S14에서 역할마다 3줄 안팎으로 채운다.)

## 접근 제한 방식

**2가지 방식을 함께 씀**(강의 7장 방식 + 강의 8장 방식).

- 서버 코드가 로그인한 사용자의 데이터만 골라 필요한 열만 내려보낸다(강의 7장).
- Supabase에 직접 요청해도 테이블 권한(GRANT)과 RLS가 막는다. 쓰기는 규칙을 검사하는 `SECURITY DEFINER` 함수로만 한다(강의 8장).
- 자세한 설계: `docs/DESIGN.md` 1장, 3.3~3.5절

## DB 구조(공고 2.7.3항 목록에서 바꾼 것)

DB 정의 파일은 `db/migrations/`에 번호 순으로 있다(마감 판은 `db/schema.sql`로 내보냄). 2.7.3항의 테이블과 열 이름은 그대로 두었고, 아래를 더했다.

| 테이블 | 더한 것 | 까닭 |
|---|---|---|
| `qz_profiles` | `created_at` | |
| `qz_contests` | `created_at` | |
| `qz_questions` | `criterion`, `evidence`, `evidence_source`(판단 기준·근거 문장·근거의 출처), `origin`(manual/ai), `created_at` | 승인 규칙(공고 2.5절). 이 열들과 `correct_choice`는 열 권한으로 가림 |
| `qz_attempts` | `is_late`, `leave_count` | 지각 제출, 화면 이탈 횟수 |
| `qz_contest_sources` (새 테이블) | `contest_id`, `source_text`, `updated_at` | 대회 자료를 비밀로 따로 둠(권한 없음, 출제자는 함수로만 읽음) |
| `qz_attempt_questions` (새 테이블) | `attempt_id`, `contest_id`, `question_id`, `position`, `choice_order` | 응시마다 섞은 문항·선택지 순서를 저장해 새로 고침에도 유지 |
| `qz_ai_calls` (새 테이블) | `id`, `user_id`, `contest_id`, `created_at`, `ok` | AI 초안 호출 횟수 제한 |

## 알려진 한계
- **이탈 횟수(해결하지 못함):** 같은 탭에서 다른 사이트(예: google.com)로 갔다가 뒤로 돌아오면, 한 번 떠난 것인데 Edge에서 +3으로 세어진다(기대 +1).
  - 새로 고침은 세지 않고(0), 다른 탭으로 옮겨 갔다 오면 1번으로 센다(Edge, 판 `caeacbb`).
  - 서버는 2초 안에 다시 온 기록을 무시한다(`qz_record_leave`, 마이그레이션 007). 하지만 그보다 간격이 긴 중복은 막지 못한다.
  - 원인은 확인하지 못했다. 고치려 한 판(`344af0c`)은 탭 전환까지 2번으로 세어 되돌렸다. 경과는 `report/cases.md` 사례 7에 있다.
- **제출 직후 점수(감수):** 한 사람이 여러 계정으로 응시하면, 제출 직후 보이는 점수로 어떤 답이 맞았는지 좁힐 수 있다.
  - 공고 2.3절 2번이 「제출한 뒤 자기 점수를 바로 확인」하게 요구하므로 점수는 감추지 않는다. 문항별 정답은 공개 시각(종료 5분 뒤) 전에 주지 않는다.
  - 검토 지적과 판단은 `report/reviews.md`(S4)와 `report/report.md` 9.2절에 있다.

## 단계별 문서

`docs/PRD.md`, `docs/DESIGN.md`, `docs/PLAN.md`, `docs/TEST-PLAN.md`(기본 경로)

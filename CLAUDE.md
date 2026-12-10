# CLAUDE.md — 공정한 온라인 퀴즈 대회(기말 과제)

@AGENTS.md

## 먼저 읽을 것
- 공고(최신판): `docs/기말 과제 공고 261204.pdf` (커밋 `ff206d0`). `docs/기말 과제 공고 261126.md`는 옛 판이다. 두 판이 다르면 PDF를 따른다.
- 단계 문서: `docs/PRD.md` → `docs/DESIGN.md` → `docs/PLAN.md` → `docs/TEST-PLAN.md`. 코드는 DESIGN을 따르고, 설계와 실제가 다르면 코드보다 먼저 DESIGN을 고친다.
- Next.js 16.5는 학습 데이터와 다르다. API를 쓰기 전에 `node_modules/next/dist/docs/`를 읽는다. 특히 이 프로젝트는 `cacheComponents: true`이므로 `export const dynamic` 같은 옛 route segment config를 쓰지 않는다. 사용자별 데이터와 시각에는 `'use cache'`를 쓰지 않고, 요청 데이터(쿠키 등)를 읽는 컴포넌트는 `<Suspense>` 안에 둔다. 미들웨어 파일은 `proxy.ts`다.

## 보고 규칙(가장 중요)
- 「확인했다」「통과했다」「막았다」는 **실제로 실행한 명령과 그 출력**을 함께 보일 때만 쓴다. 코드를 다시 읽은 것은 확인이 아니다. 실행하지 않은 것은 「확인 안 함」이라고 쓴다.
- 결과가 실제와 다른 것을 찾으면 PLAN 0장 2번 순서를 따른다: 고치기 전 상태 커밋 → 증거(명령·출력 원문과 같은 터미널의 `git log -1 --oneline`) → 고친 커밋 → `report/cases.md`에 기록.
- 꾸민 사례를 만들지 않는다. 일부러 틀리게 만든 뒤 고치는 것도 금지다(공고 3.2절 8번).

## 비밀 값
- 키·비밀번호는 `.env.local`과 Vercel 환경 변수에만 둔다. 코드·문서·커밋 메시지·채팅에 쓰지 않는다.
- `.env.local`을 읽어 출력하지 않는다. 필요한 칸이 있으면 빈 칸을 만들고 사용자에게 넣어 달라고 한다.
- 비밀 값은 `import "server-only"`가 붙은 모듈에서만 읽고, `NEXT_PUBLIC_`를 붙이지 않는다. Supabase secret 키는 앱에서 쓰지 않는다.

## DB
- 테이블은 모두 `qz_`로 시작한다. 공고 2.7.3항의 테이블·열 이름을 바꾸지 않는다. `qz_profiles.role`은 옮기지 않는다.
- DB 변경은 `db/migrations/NNN_이름.sql`을 먼저 만들고 Supabase MCP `apply_migration`으로 적용한다. 대시보드에서 손으로 고치지 않는다.
- 쓰기는 `SECURITY DEFINER` 함수로만 한다. `anon`/`authenticated`에 `qz_` 테이블 쓰기 권한을 주지 않는다(DESIGN 3.3~3.5절).
- 접근 제한은 서버 코드 필터링과 RLS를 **함께** 쓴다. 화면에서 숨긴 것만으로는 막은 것이 아니다.

## 화면
- 채점용 표지(`data-testid`)는 공고 2.6절의 철자 그대로 쓴다. 화면마다 `result`는 1개만 둔다.
- 하단 `build-sha`와 `submitter`(「1990 최현지」)는 `app/layout.tsx`에 있다.
- 시각 입력은 한국 시각으로 해석하고(`lib/time.ts`), 판정은 DB 시각으로 한다. 쓰기 판정은 행을 잠근 뒤 `clock_timestamp()`(DESIGN 3.5.1절).

## 이름과 개인정보
- 실제 사람의 이름·학번을 문항, 계정, 시험 데이터, 캡처에 쓰지 않는다(제출자 표지는 예외). 시험 데이터는 「시험응시자A」, `시험-…` 같은 이름을 쓴다.

## 명령
- 빌드: `npm run build` / 단위 시험: `npx vitest run` / 린트: `npm run lint`
- 커밋은 PLAN 단계 번호를 붙인다(예: `feat(S4): …`). 마감(12/14 23:59) 뒤에는 main, DB, Vercel을 바꾸지 않는다.

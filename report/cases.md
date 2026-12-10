# 클로드의 결과가 실제와 다른 사례(공고 3.3절 5번)

각 사례는 다음 세 가지로 적는다. 가. 클로드가 틀렸다는 증거, 나. 직접 확인한 증거, 다. 고친 증거.
「세션 이름」은 데스크톱 앱에 보이는 이 세션의 이름이다. 내보낸 대화 기록과 맞춰 사용자가 채운다.

---

## 사례 1. 순위표 SQL이 실행되지 않음(DESIGN 3.8절)

- **틀린 곳:** `docs/DESIGN.md` 3.8절 순위표 SQL. 커밋 `43dbbc0`(v0.1)에서 처음 들어갔고, `a9a0383`(v0.2)까지 남아 있었다. window의 `ORDER BY`에서 같은 SELECT의 별명 `elapsed`를 썼다.
- **찾은 사람:** 사용자(2026-12-10, 이 세션에서 지적).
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

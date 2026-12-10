---
name: testid-check
description: 공고 2.6.11항의 표지 점검 코드를 Playwright MCP로 화면마다 실행해, 채점용 data-testid가 빠지거나 철자가 틀린 곳을 찾는 절차. 화면을 만들거나 바꾼 뒤(PLAN S7~S11), 그리고 TEST-PLAN T-TESTID-1을 실행할 때 쓴다.
---

# testid-check: 화면별 채점용 표지 점검

## 대상 화면(TEST-PLAN T-TESTID-1)
- 첫 화면: 외부인, 출제자1, 응시자1
- `/login`
- `/contests/new`
- 대회 화면: 출제자1의 시작 전과 시작 뒤, 응시자1의 시작 전과 제출 뒤, 외부인
- 응시 화면

## 절차
1. Playwright MCP로 화면을 열고, 필요하면 채점용 계정으로 로그인한다. 비밀번호는 사용자가 넣거나 `.env.local`의 값을 쓰며, 대화에 출력하지 않는다.
2. `browser_evaluate`로 아래 코드를 실행한다(공고 2.6.11항 코드와 같은 목록). 콘솔 대신 값을 돌려받는다.
   ```js
   (() => {
     const ALL = ['login-email','login-password','login-submit','login-github','logout','contest-title','contest-starts','contest-ends','contest-save','contest-new','question-body','question-choice-1','question-choice-2','question-choice-3','question-choice-4','question-correct','question-save','source-text','source-save','ai-draft','question-criterion','question-evidence','question-evidence-source','question-approve','contest-link','start-attempt','attempt-question','answer-choice','leave-count','submit-answers','result','my-answers','my-score','my-answer-row','my-choice','correct-choice','my-answers-link','leaderboard-row','rank','name','score','elapsed','leaderboard-link','build-sha','submitter'];
     const here = [...new Set([...document.querySelectorAll('[data-testid]')].map(e => e.getAttribute('data-testid')))];
     return { ok: ALL.filter(t => here.includes(t)), bad: here.filter(t => !ALL.includes(t)), resultCount: document.querySelectorAll('[data-testid="result"]').length };
   })()
   ```
3. 화면마다 ①(`ok`)에 있어야 할 표지가 모두 있는지 공고 2.6.2~2.6.9항과 비교한다. ②(`bad`)는 「없음」이거나, 의도한 이름(`question-unapprove`)만 있어야 한다. `resultCount`는 1 이하여야 한다.
4. 화면 아래의 `build-sha`가 보이게 스크린숏을 찍는다.

## 기록
- 화면마다 `ok`, `bad`, `resultCount`의 원문과 스크린숏 파일 이름을 `report/test-runs/`에 남긴다.
- 빠진 표지를 찾으면 고치기 전 상태를 커밋한 뒤 고친다(PLAN 0장 2번).
- 이 점검은 표지만 본다. 통과해도 채점 통과를 뜻하지 않는다(공고 2.6.11항).

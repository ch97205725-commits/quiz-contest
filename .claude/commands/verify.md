---
description: 린트, 타입 검사, 단위 시험, 빌드를 실행하고 같은 터미널의 git log -1 --oneline과 함께 출력 원문을 보인다
---

아래 명령을 **저장소 폴더에서 차례로 실행**하고, 각 명령의 출력 원문(길면 끝부분, 줄인 곳 표시)과 종료 코드를 그대로 보여라. 파이프 뒤의 종료 코드가 아니라 **명령 자체의 종료 코드**를 적는다.

1. `git log -1 --oneline`
2. `git status --short`
3. `npm run lint`
4. `npx tsc --noEmit`
5. `npx vitest run --passWithNoTests`
6. `npm run build`

마지막에 표 하나로 요약하라: 명령 | 종료 코드 | 통과/실패.
실행하지 못한 명령은 「확인 안 함」과 그 까닭을 적는다. 실패가 있으면 고치지 말고 먼저 보고하라(고치기 전 상태를 커밋해야 하기 때문, PLAN 0장 2번).

$ARGUMENTS

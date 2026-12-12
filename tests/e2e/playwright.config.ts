// S13 배포 앱 전체 시험(TEST-PLAN 2장·3장 일부). 실행: 저장소 맨 위에서 `npx playwright test -c tests/e2e`
// - 채점용 계정의 메일·비밀번호는 .env.local의 GRADER_EMAIL_<계정>, GRADER_PW_<계정>에서 읽는다(출력하지 않음).
// - 비밀번호가 기록에 남지 않도록 trace·video·HTML 보고서를 끈다. 실패 화면 캡처만 tests/e2e/.out에 남는다(커밋하지 않음).
// - 브라우저는 이 PC에 설치된 Edge를 쓴다(Playwright 브라우저를 따로 받지 않음).
import { defineConfig } from "@playwright/test";

try {
  process.loadEnvFile(".env.local");
} catch {
  // .env.local이 없으면 시험 안에서 「계정 값 없음」으로 실패한다.
}

export default defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.ts$/,
  outputDir: ".out",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["./md-reporter.ts"]],
  use: {
    channel: "msedge",
    headless: true,
    trace: "off",
    video: "off",
    screenshot: "only-on-failure",
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  },
});

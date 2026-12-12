// S13 E2E 공용 도구. 비밀번호·메일·토큰을 출력하거나 기록에 넣지 않는다.
import fs from "node:fs";
import path from "node:path";
import { expect, type Browser, type Page, type TestInfo } from "@playwright/test";

export const BASE = (process.env.E2E_BASE_URL ?? "https://quiz-contest-silk.vercel.app").replace(/\/$/, "");
export const ACCOUNTS = { ST1: "SETTER1", ST2: "SETTER2", P1: "PLAYER1", P2: "PLAYER2", P3: "PLAYER3" } as const;
export type Who = keyof typeof ACCOUNTS;

const E2E_DIR = path.resolve("tests/e2e");
const STATE_FILE = path.join(E2E_DIR, ".state.json");
export const authFile = (w: Who) => path.join(E2E_DIR, ".auth", `${w}.json`);

// 시험 사이에 넘기는 값(대회 id 등). 한 시험이 실패해 작업자가 바뀌어도 이어지게 파일에 둔다.
export type State = {
  stamp?: string;
  buildSha?: string;
  live?: { id: string; title: string; startMs: number; endMs: number };
  pre?: { id: string; title: string };
  questions?: { body: string; correct: string }[];
  p2StartedAt?: number;
  p1Board?: string[];
};
export function readState(): State {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) as State; } catch { return {}; }
}
export function saveState(patch: State, fresh = false) {
  fs.mkdirSync(E2E_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify({ ...(fresh ? {} : readState()), ...patch }, null, 2));
}
export function need<K extends keyof State>(k: K): NonNullable<State[K]> {
  const v = readState()[k];
  if (v === undefined || v === null) throw new Error(`앞 시험이 만든 값(${String(k)})이 없어 이 시험을 할 수 없음`);
  return v as NonNullable<State[K]>;
}

// 기록 한 줄(보고서에 들어감). 비밀 값을 넣지 말 것.
export function note(info: TestInfo, text: string) {
  info.annotations.push({ type: "기록", description: text });
}

// datetime-local 값(한국 시각, 2026-12-15T09:00 형식)
export const kstInput = (ms: number) => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 16);
// 화면 표시(lib/time.ts formatKst)의 시:분:초 부분
export const kstClock = (ms: number) => new Date(ms + 9 * 3_600_000).toISOString().slice(11, 19);

// UI로 로그인하고 세션을 저장한다. 값은 Playwright의 fill 대신 evaluate로 넣어 단계 이름·오류에 남지 않게 한다.
export async function loginAndSave(browser: Browser, w: Who): Promise<string> {
  const email = process.env[`GRADER_EMAIL_${ACCOUNTS[w]}`];
  const pw = process.env[`GRADER_PW_${ACCOUNTS[w]}`];
  if (!email || !pw) throw new Error(`.env.local에 GRADER_EMAIL_${ACCOUNTS[w]} 또는 GRADER_PW_${ACCOUNTS[w]} 칸이 없음`);
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  await page.getByTestId("login-email").evaluate((el, v) => { (el as HTMLInputElement).value = v; }, email);
  await page.getByTestId("login-password").evaluate((el, v) => { (el as HTMLInputElement).value = v; }, pw);
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("logout"), `${w} 로그인 뒤 로그아웃 단추`).toBeVisible({ timeout: 30_000 });
  const viewer = (await page.locator("main section").first().innerText()).split("\n")[0];
  fs.mkdirSync(path.dirname(authFile(w)), { recursive: true });
  await ctx.storageState({ path: authFile(w) });
  await ctx.close();
  return viewer;
}

export async function pageAs(browser: Browser, w: Who | "OUT"): Promise<Page> {
  const ctx = await browser.newContext(w === "OUT" ? {} : { storageState: authFile(w) });
  return ctx.newPage();
}

// 공고 2.6.11항 표지 점검 코드와 같은 목록
const ALL = ["login-email", "login-password", "login-submit", "login-github", "logout", "contest-title", "contest-starts",
  "contest-ends", "contest-save", "contest-new", "question-body", "question-choice-1", "question-choice-2", "question-choice-3",
  "question-choice-4", "question-correct", "question-save", "source-text", "source-save", "ai-draft", "question-criterion",
  "question-evidence", "question-evidence-source", "question-approve", "contest-link", "start-attempt", "attempt-question",
  "answer-choice", "leave-count", "submit-answers", "result", "my-answers", "my-score", "my-answer-row", "my-choice",
  "correct-choice", "my-answers-link", "leaderboard-row", "rank", "name", "score", "elapsed", "leaderboard-link", "build-sha",
  "submitter"];

export async function testidCheck(page: Page, info: TestInfo, label: string, required: string[]) {
  await page.waitForLoadState("networkidle");
  const r = await page.evaluate((all) => {
    const here = [...new Set([...document.querySelectorAll("[data-testid]")].map((e) => e.getAttribute("data-testid") ?? ""))];
    return { ok: all.filter((t) => here.includes(t)), bad: here.filter((t) => !all.includes(t)), resultCount: document.querySelectorAll('[data-testid="result"]').length };
  }, ALL);
  const missing = required.filter((t) => !r.ok.includes(t));
  const extra = r.bad.filter((t) => t !== "question-unapprove");
  note(info, `표지 ${label}: ① ${r.ok.length}개 ${r.ok.join(", ") || "없음"} / ② ${r.bad.join(", ") || "없음"} / result ${r.resultCount}개${missing.length ? ` / **빠짐: ${missing.join(", ")}**` : ""}`);
  expect.soft(missing, `${label}: 있어야 할 표지`).toEqual([]);
  expect.soft(extra, `${label}: 공고에 없는 이름(question-unapprove 말고)`).toEqual([]);
  expect.soft(r.resultCount, `${label}: result 개수`).toBeLessThanOrEqual(1);
}

export const FOOT = ["build-sha", "submitter"];
export const SOURCE = [
  "시험 자료: 가상의 마을 노을리",
  "노을리의 우물은 마을 북쪽 언덕에 있다.",
  "노을리 장터는 매달 셋째 토요일에 열린다.",
  "노을리 다리는 돌 다섯 개로 쌓았다.",
  "노을리 학교의 종은 하루에 세 번 울린다.",
  "노을리에서 가장 오래된 나무는 은행나무다.",
  "출처: 시험용 가상 자료집 1쪽",
].join("\n");

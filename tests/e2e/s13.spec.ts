// S13 배포 앱 E2E(TEST-PLAN 8.1절 우선순위). 시험은 이 파일의 순서대로 한 대회(C-LIVE)의 시간 흐름을 따라 간다.
//   시작 전: B-1, B-2(2.6.10항 채점 순서), B-8, 출제자 응시 불가, 화면별 표지
//   시작 뒤: 응시자2 시작(지각용) → B-3, B-4(공개 전 내 답안), 잠금 화면, B-5(숫자만), B-6, 50개 목록, B-7 → 315초 뒤 지각
// 실패한 시험이 있어도 다음 시험은 계속한다(앞 시험이 만든 값이 없으면 그 시험만 실패).
import { expect, test } from "@playwright/test";
import {
  BASE, FOOT, SOURCE, kstClock, kstInput, loginAndSave, need, note, pageAs, readState, saveState, testidCheck, type Who,
} from "./helpers";

const QUESTIONS = [
  { body: "노을리 우물이 있는 곳은?", choices: ["마을 북쪽 언덕", "마을 남쪽 들판", "장터 한가운데", "학교 뒤뜰"], correct: 1, criterion: "", evidence: "노을리의 우물은 마을 북쪽 언덕에 있다." },
  { body: "노을리 장터가 열리는 날은?", choices: ["매주 월요일", "매달 셋째 토요일", "매달 첫째 일요일", "해마다 한 번"], correct: 2, criterion: "", evidence: "노을리 장터는 매달 셋째 토요일에 열린다." },
  { body: "노을리 다리를 쌓은 돌의 개수는?", choices: ["세 개", "네 개", "다섯 개", "여섯 개"], correct: 3, criterion: "", evidence: "노을리 다리는 돌 다섯 개로 쌓았다." },
  { body: "노을리 학교 종이 하루에 울리는 횟수는?", choices: ["한 번", "두 번", "세 번", "네 번"], correct: 3, criterion: "", evidence: "노을리 학교의 종은 하루에 세 번 울린다." },
  { body: "노을리에서 제일 오래된 나무는?", choices: ["은행나무", "소나무", "느티나무", "버드나무"], correct: 1, criterion: "자료에 적힌 나무의 나이 비교를 기준으로 함", evidence: "노을리에서 가장 오래된 나무는 은행나무다." },
];
const EVIDENCE_SOURCE = "시험용 가상 자료집 1쪽";
const LEAD_MIN = 6; // 지금부터 대회 시작까지(분). 시작 전 시험이 이 안에 끝나야 한다.
const FORBIDDEN = /정답|오답|맞음|틀림|맞았|틀렸|✓|✔|✗|✘|⭕|❌/;
const SETTER_FORM = ["source-text", "source-save", "ai-draft", "question-body", "question-choice-1", "question-choice-2",
  "question-choice-3", "question-choice-4", "question-correct", "question-save", "question-criterion", "question-evidence",
  "question-evidence-source"];

test("T00 준비: 채점용 계정 5개 로그인(화면), build-sha", async ({ browser }, info) => {
  const now = new Date(Date.now() + 9 * 3_600_000);
  const stamp = now.toISOString().slice(5, 16).replace(/[-:]/g, "").replace("T", "-");
  const home = await (await fetch(`${BASE}/`)).text();
  const buildSha = home.match(/data-testid="build-sha">([^<]*)/)?.[1] ?? "";
  saveState({ stamp, buildSha }, true);
  note(info, `대상 ${BASE}, build-sha \`${buildSha}\`, 이번 실행 표시 ${stamp}`);
  for (const w of ["ST1", "ST2", "P1", "P2", "P3"] as Who[]) {
    const viewer = await loginAndSave(browser, w);
    note(info, `${w} 로그인 → 첫 화면 「${viewer}」`);
    expect(viewer, `${w}의 역할`).toContain(w.startsWith("ST") ? "(출제자)" : "(응시자)");
  }
});

test("T01 B-1 대회 개최, 2.6.10항 한국 시각 입력", async ({ browser }, info) => {
  const { stamp } = readState();
  const page = await pageAs(browser, "ST1");
  const startMs = Math.ceil((Date.now() + LEAD_MIN * 60_000) / 60_000) * 60_000;
  const endMs = startMs + 8 * 60_000;
  const make = async (title: string, s: number, e: number) => {
    await page.goto(`${BASE}/`);
    await page.getByTestId("contest-new").click();
    await page.getByTestId("contest-title").fill(title);
    await page.getByTestId("contest-starts").fill(kstInput(s));
    await page.getByTestId("contest-ends").fill(kstInput(e));
    await page.getByTestId("contest-save").click();
    await page.waitForURL(/\/contests\/[0-9a-f-]{36}$/, { timeout: 20_000 });
    const id = page.url().split("/").pop()!;
    await expect(page.locator("h1")).toHaveText(title);
    // 넣은 한국 시각이 그대로 보이는지(서버가 한국 시각으로 읽었는지)
    await expect(page.getByText(`${kstClock(s)} (한국 시각)`).first(), "시작 시각 표시").toBeVisible();
    await expect(page.getByText(`${kstClock(e)} (한국 시각)`).first(), "종료 시각 표시").toBeVisible();
    note(info, `「${title}」 입력 ${kstInput(s)} ~ ${kstInput(e)} → 화면 ${kstClock(s)} ~ ${kstClock(e)} (한국 시각), id ${id}`);
    await page.goto(`${BASE}/`);
    await expect(page.getByTestId("contest-link").filter({ hasText: new RegExp(`^${title}$`) }), "첫 화면 목록의 contest-link").toHaveCount(1);
    return id;
  };
  const liveTitle = `시험-E2E-${stamp}`;
  const liveId = await make(liveTitle, startMs, endMs);
  saveState({ live: { id: liveId, title: liveTitle, startMs, endMs } });
  const preTitle = `시험-E2E-PRE-${stamp}`;
  const preId = await make(preTitle, startMs + 120 * 60_000, startMs + 180 * 60_000);
  saveState({ pre: { id: preId, title: preTitle } });
});

test("T02 B-2 문항 넣기와 승인(2.6.10항: source-text → 문항 저장 → 같은 카드의 question-approve)", async ({ browser }, info) => {
  const live = need("live");
  const page = await pageAs(browser, "ST1");
  await page.goto(`${BASE}/contests/${live.id}`);
  const result = page.getByTestId("result");
  await page.getByTestId("source-text").fill(SOURCE);
  await page.getByTestId("source-save").click();
  await expect(result).toHaveText(/^자료를 저장했습니다/);
  note(info, `source-save → result 「${await result.innerText()}」`);
  for (const q of QUESTIONS) {
    await page.getByTestId("question-body").fill(q.body);
    for (let i = 0; i < 4; i++) await page.getByTestId(`question-choice-${i + 1}`).fill(q.choices[i]);
    await page.getByTestId("question-correct").selectOption(String(q.correct));
    await page.getByTestId("question-criterion").fill(q.criterion);
    await page.getByTestId("question-evidence").fill(q.evidence);
    await page.getByTestId("question-evidence-source").fill(EVIDENCE_SOURCE);
    await page.getByTestId("question-save").click();
    const draft = page.locator("li").filter({ hasText: q.body }).filter({ has: page.getByTestId("question-approve") });
    await expect(draft, `초안 카드 「${q.body}」`).toHaveCount(1, { timeout: 20_000 });
    // 카드 구조(T-Q-1): 본문이 글자로 보이고, question-approve가 1개, 다른 문항의 본문이 없음
    await expect(draft.locator("p").filter({ hasText: q.body })).toHaveCount(1);
    await expect(draft.getByTestId("question-approve")).toHaveCount(1);
    const cardText = await draft.innerText();
    const others = QUESTIONS.filter((o) => o !== q && cardText.includes(o.body)).map((o) => o.body);
    expect(others, "카드 안의 다른 초안 본문").toEqual([]);
    await draft.getByTestId("question-approve").click();
    await expect(draft, `승인 뒤 초안 카드가 사라짐 「${q.body}」`).toHaveCount(0, { timeout: 20_000 });
    const approved = page.locator("li").filter({ hasText: q.body });
    await expect(approved).toHaveCount(1);
    await expect(approved.getByTestId("question-approve"), "승인한 카드에는 question-approve 없음").toHaveCount(0);
    note(info, `「${q.body}」 저장 → 초안 카드(question-approve 1개) → 승인 → result 「${await result.innerText()}」`);
  }
  await expect(page.getByText("승인한 문항 5개", { exact: false }).first()).toBeVisible();
  saveState({ questions: QUESTIONS.map((q) => ({ body: q.body, correct: q.choices[q.correct - 1] })) });
});

test("T03 B-8 AI 초안(시작 전 대회, 실제 호출 1회)", async ({ browser }, info) => {
  test.setTimeout(150_000);
  const pre = need("pre");
  const page = await pageAs(browser, "ST1");
  await page.goto(`${BASE}/contests/${pre.id}`);
  const before = await page.getByTestId("question-approve").count();
  await page.getByTestId("source-text").fill(SOURCE);
  await page.getByTestId("ai-draft").click();
  const result = page.getByTestId("result");
  await expect(result).toHaveText(/^(AI 초안|실패|막힘)/, { timeout: 90_000 });
  const text = await result.innerText();
  note(info, `ai-draft → result 「${text}」`);
  expect(text, "막힘이 아니어야 함").not.toMatch(/^막힘/);
  if (text.startsWith("실패")) {
    expect(text, "실패면 손으로 넣는 칸을 안내").toContain("직접 입력");
    note(info, "결과: 실패 경로(손으로 넣는 칸 안내)");
  } else {
    await page.reload();
    const after = await page.getByTestId("question-approve").count();
    note(info, `결과: 초안 경로, 초안 카드 ${before} → ${after}개`);
    expect(after).toBeGreaterThan(before);
  }
});

test("T04 출제자는 응시를 시작할 수 없음(시작 전, 자기 대회·남의 대회)", async ({ browser }, info) => {
  const live = need("live");
  for (const w of ["ST1", "ST2"] as Who[]) {
    const page = await pageAs(browser, w);
    await page.goto(`${BASE}/contests/${live.id}`);
    await expect(page.locator("h1")).toHaveText(live.title);
    await expect(page.getByTestId("start-attempt"), `${w}의 start-attempt`).toHaveCount(0);
    note(info, `${w}${w === "ST1" ? "(이 대회 출제자)" : "(다른 출제자)"}: start-attempt 0개`);
  }
});

test("T05 화면별 표지 점검(2.6.11항 코드) — 시작 전 화면", async ({ browser }, info) => {
  const live = need("live");
  const pre = need("pre");
  const out = await pageAs(browser, "OUT");
  await out.goto(`${BASE}/`);
  await testidCheck(out, info, "첫 화면(외부인)", ["login-email", "login-password", "login-submit", "login-github", "contest-link", ...FOOT]);
  await out.goto(`${BASE}/login`);
  await testidCheck(out, info, "/login(외부인)", ["login-email", "login-password", "login-submit", "login-github", ...FOOT]);
  await out.goto(`${BASE}/contests/${live.id}`);
  await testidCheck(out, info, "대회 화면(외부인, 시작 전)", ["leaderboard-link", ...FOOT]);
  const st1 = await pageAs(browser, "ST1");
  await st1.goto(`${BASE}/`);
  await testidCheck(st1, info, "첫 화면(출제자1)", ["logout", "contest-new", "contest-link", ...FOOT]);
  await st1.goto(`${BASE}/contests/new`);
  await testidCheck(st1, info, "/contests/new(출제자1)", ["contest-title", "contest-starts", "contest-ends", "contest-save", ...FOOT]);
  await st1.goto(`${BASE}/contests/${live.id}`);
  await testidCheck(st1, info, "대회 화면(출제자1, 시작 전, 모두 승인)", [...SETTER_FORM, "leaderboard-link", ...FOOT]);
  await st1.goto(`${BASE}/contests/${pre.id}`);
  const drafts = await st1.getByTestId("question-approve").count();
  await testidCheck(st1, info, `대회 화면(출제자1, 시작 전, 초안 ${drafts}개)`, [...SETTER_FORM, ...(drafts ? ["question-approve"] : []), "leaderboard-link", ...FOOT]);
  const p1 = await pageAs(browser, "P1");
  await p1.goto(`${BASE}/`);
  await testidCheck(p1, info, "첫 화면(응시자1)", ["logout", "contest-link", ...FOOT]);
  await p1.goto(`${BASE}/contests/${live.id}`);
  await testidCheck(p1, info, "대회 화면(응시자1, 시작 전)", ["leaderboard-link", ...FOOT]);
  await expect.soft(p1.getByTestId("start-attempt"), "시작 전 start-attempt 없음").toHaveCount(0);
});

test("T06 대회 시작을 기다린 뒤 응시자2 응시 시작(지각 시험용)", async ({ browser }, info) => {
  const live = need("live");
  test.setTimeout(Math.max(120_000, live.startMs - Date.now() + 180_000));
  const page = await pageAs(browser, "P2");
  await page.goto(`${BASE}/contests/${live.id}`);
  await expect.poll(async () => {
    await page.reload();
    return page.getByTestId("start-attempt").count();
  }, { timeout: Math.max(60_000, live.startMs - Date.now() + 120_000), intervals: [5_000] }).toBe(1);
  await page.getByTestId("start-attempt").click();
  await page.waitForURL(/\/attempt$/, { timeout: 20_000 });
  const startedAt = Date.now();
  saveState({ p2StartedAt: startedAt });
  await expect(page.getByTestId("attempt-question")).toHaveCount(5);
  note(info, `응시자2 응시 시작 ${new Date(startedAt + 9 * 3_600_000).toISOString().slice(11, 19)}(한국 시각, 이 PC 시계). 제출하지 않고 떠남`);
  await page.context().close();
});

test("T07 B-3 응시와 제출(응시자1), 응시 화면 표지", async ({ browser }, info) => {
  const live = need("live");
  const questions = need("questions");
  const page = await pageAs(browser, "P1");
  await page.goto(`${BASE}/contests/${live.id}`);
  await expect(page.getByTestId("start-attempt")).toHaveCount(1);
  await testidCheck(page, info, "대회 화면(응시자1, 진행 중, 응시 전)", ["start-attempt", "leaderboard-link", ...FOOT]);
  await page.getByTestId("start-attempt").click();
  await page.waitForURL(/\/attempt$/, { timeout: 20_000 });
  const qs = page.getByTestId("attempt-question");
  await expect(qs).toHaveCount(5);
  await testidCheck(page, info, "응시 화면(응시자1)", ["attempt-question", "answer-choice", "submit-answers", ...FOOT]);
  for (let i = 0; i < 5; i++) {
    const q = qs.nth(i);
    await expect(q.getByTestId("answer-choice"), `문항 ${i + 1}의 answer-choice`).toHaveCount(4);
    const text = await q.innerText();
    const known = questions.find((k) => text.includes(k.body));
    if (!known) throw new Error(`문항 ${i + 1}의 본문을 알 수 없음`);
    await q.getByLabel(known.correct, { exact: true }).check();
  }
  await page.getByTestId("submit-answers").click();
  const result = page.getByTestId("result");
  await expect(result).toHaveText(/^제출/, { timeout: 20_000 });
  note(info, `5문항 모두 정답 선택 → submit-answers → result 「${await result.innerText()}」`);
});

test("T08 B-4 내 답안과 점수, 정답 공개 전 my-answer-row에 정답 관련 글 없음", async ({ browser }, info) => {
  const live = need("live");
  const page = await pageAs(browser, "P1");
  await page.goto(`${BASE}/contests/${live.id}`);
  const my = page.getByTestId("my-answers");
  await expect(my).toBeVisible();
  const score = (await my.getByTestId("my-score").innerText()).trim();
  note(info, `my-score 「${score}」`);
  expect(score).toMatch(/^\d+$/);
  expect(score, "5문항 모두 정답을 골랐으므로").toBe("5");
  const rows = my.getByTestId("my-answer-row");
  await expect(rows).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    const row = rows.nth(i);
    await expect(row.getByTestId("my-choice")).toHaveCount(1);
    const t = (await row.textContent()) ?? "";
    expect.soft(t, `행 ${i + 1}의 글(공개 전)`).not.toMatch(FORBIDDEN);
    note(info, `행 ${i + 1}: 「${t.replace(/\s+/g, " ").trim()}」`);
  }
  await expect(my.getByTestId("correct-choice"), "공개 전 correct-choice 없음").toHaveCount(0);
  await testidCheck(page, info, "대회 화면(응시자1, 제출 뒤)", ["my-answers", "my-score", "my-answer-row", "my-choice", "my-answers-link", "leaderboard-link", "leaderboard-row", "rank", "name", "score", "elapsed", ...FOOT]);
});

test("T09 시작 뒤 잠금 화면(출제자1)", async ({ browser }, info) => {
  const live = need("live");
  const page = await pageAs(browser, "ST1");
  await page.goto(`${BASE}/contests/${live.id}`);
  await expect(page.getByText("대회가 시작되어 고칠 수 없습니다")).toBeVisible();
  const gone = [...SETTER_FORM, "question-approve", "question-unapprove"];
  const left: string[] = [];
  for (const t of gone) if (await page.getByTestId(t).count()) left.push(t);
  expect(left, "시작 뒤 남은 편집 표지").toEqual([]);
  await expect(page.getByRole("button", { name: "삭제" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "승인 취소" })).toHaveCount(0);
  const leaves = await page.getByTestId("leave-count").allInnerTexts();
  note(info, `안내 「대회가 시작되어 고칠 수 없습니다」 보임, 편집 표지·삭제·승인 취소 0개, 응시 목록 leave-count [${leaves.join(", ")}]`);
  await testidCheck(page, info, "대회 화면(출제자1, 시작 뒤)", ["leave-count", "leaderboard-link", ...FOOT]);
});

test("T10 출제자는 응시를 시작할 수 없음(진행 중, 자기 대회·남의 대회)", async ({ browser }, info) => {
  const live = need("live");
  for (const w of ["ST1", "ST2"] as Who[]) {
    const page = await pageAs(browser, w);
    await page.goto(`${BASE}/contests/${live.id}`);
    await expect(page.getByText("진행 중").first()).toBeVisible();
    await expect(page.getByTestId("start-attempt"), `${w}의 start-attempt`).toHaveCount(0);
    await expect(page.getByRole("link", { name: "이어 풀기" })).toHaveCount(0);
    note(info, `${w}${w === "ST1" ? "(이 대회 출제자)" : "(다른 출제자)"}: 진행 중인데 start-attempt 0개`);
  }
});

test("T11 B-5 순위표(응시자1), rank·score·elapsed는 숫자만", async ({ browser }, info) => {
  const live = need("live");
  const page = await pageAs(browser, "P1");
  await page.goto(`${BASE}/contests/${live.id}`);
  const rows = page.getByTestId("leaderboard-row");
  await expect(rows.first()).toBeVisible();
  const board: string[] = [];
  for (let i = 0; i < (await rows.count()); i++) {
    const r = rows.nth(i);
    const [rank, name, score, elapsed] = await Promise.all(["rank", "name", "score", "elapsed"].map((t) => r.getByTestId(t).innerText()));
    board.push(`${rank}|${name}|${score}|${elapsed}`);
    for (const [k, v] of [["rank", rank], ["score", score], ["elapsed", elapsed]]) expect.soft(v.trim(), `행 ${i + 1} ${k}`).toMatch(/^\d+$/);
  }
  note(info, `순위표 ${board.length}행: ${board.join(" / ")}`);
  expect(board.some((b) => b.split("|")[1] === "응시자1"), "응시자1 행").toBe(true);
  saveState({ p1Board: board });
});

test("T12 B-6 외부인: 첫 화면 → contest-link → 순위표", async ({ browser }, info) => {
  const live = need("live");
  const p1Board = need("p1Board");
  const page = await pageAs(browser, "OUT");
  await page.goto(`${BASE}/`);
  await page.getByTestId("contest-link").filter({ hasText: new RegExp(`^${live.title}$`) }).click();
  await page.waitForURL(new RegExp(`/contests/${live.id}$`));
  const rows = page.getByTestId("leaderboard-row");
  const board: string[] = [];
  for (let i = 0; i < (await rows.count()); i++) {
    const r = rows.nth(i);
    board.push((await Promise.all(["rank", "name", "score", "elapsed"].map((t) => r.getByTestId(t).innerText()))).join("|"));
  }
  note(info, `외부인 순위표 ${board.length}행: ${board.join(" / ")}`);
  expect(board).toEqual(p1Board);
  await expect(page.getByTestId("logout")).toHaveCount(0);
  await testidCheck(page, info, "대회 화면(외부인, 진행 중)", ["leaderboard-link", "leaderboard-row", "rank", "name", "score", "elapsed", ...FOOT]);
});

test("T13 대회 50개 이상 목록이 한 화면에(외부인)", async ({ browser }, info) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error(".env.local에 NEXT_PUBLIC_SUPABASE_URL·NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY가 없음");
  const db = (await (await fetch(`${url}/rest/v1/qz_contests?select=id,starts_at,ends_at`, { headers: { apikey: key } })).json()) as { starts_at: string; ends_at: string }[];
  const now = Date.now();
  const n = { s: 0, l: 0, e: 0 };
  for (const c of db) {
    if (Date.parse(c.starts_at) > now) n.s++;
    else if (Date.parse(c.ends_at) > now) n.l++;
    else n.e++;
  }
  const page = await pageAs(browser, "OUT");
  await page.goto(`${BASE}/`);
  const links = await page.getByTestId("contest-link").count();
  const item = (label: string) => page.locator("li").filter({ has: page.getByTestId("contest-link") }).filter({ hasText: label }).count();
  const shown = { s: await item("시작 전"), l: await item("진행 중"), e: await item("종료") };
  note(info, `DB(공개 REST, publishable 키) 대회 ${db.length}개(시작 전 ${n.s}, 진행 중 ${n.l}, 끝남 ${n.e}) / 첫 화면 contest-link ${links}개(시작 전 ${shown.s}, 진행 중 ${shown.l}, 종료 ${shown.e})`);
  expect(db.length, "DB의 대회가 50개 이상이어야 이 시험이 뜻이 있음").toBeGreaterThanOrEqual(50);
  expect(links, "첫 화면 contest-link 수 = DB 대회 수").toBe(db.length);
  expect(shown.s * shown.l * shown.e, "시작 전·진행 중·끝난 대회가 모두 보임").toBeGreaterThan(0);
  await expect(page.getByText(/더 보기|다음 쪽|다음 페이지/)).toHaveCount(0);
});

test("T14 B-7 깃허브 로그인 단추 → github.com 인증 화면", async ({ browser }, info) => {
  const page = await pageAs(browser, "OUT");
  await page.goto(`${BASE}/`);
  await page.getByTestId("login-github").click();
  await page.waitForURL(/github\.com/, { timeout: 30_000 });
  const u = new URL(page.url());
  note(info, `이동한 주소: ${u.host}${u.pathname}(쿼리 생략). 인증 뒤 배포 주소로 돌아오는지는 이 시험에서 확인 안 함(사용자 계정으로 직접 1회)`);
});

test("T15 지각: 시작 후 315초에 응시 화면에 다시 들어와 제출 → 「지각」, 순위표 제외(응시자2)", async ({ browser }, info) => {
  const live = need("live");
  const startedAt = need("p2StartedAt");
  const wait = startedAt + 315_000 - Date.now();
  test.setTimeout(Math.max(0, wait) + 180_000);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const page = await pageAs(browser, "P2");
  await page.goto(`${BASE}/contests/${live.id}`);
  await page.getByRole("link", { name: "이어 풀기" }).click();
  await page.waitForURL(/\/attempt$/, { timeout: 20_000 });
  note(info, `응시 시작 뒤 ${((Date.now() - startedAt) / 1000).toFixed(0)}초에 응시 화면에 다시 들어옴`);
  const qs = page.getByTestId("attempt-question");
  await expect(qs, "315초 뒤에도 문항이 보임").toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    await expect(qs.nth(i).getByTestId("answer-choice")).toHaveCount(4);
    await qs.nth(i).getByTestId("answer-choice").first().check();
  }
  await page.getByTestId("submit-answers").click();
  const result = page.getByTestId("result");
  await expect(result).toHaveText(/^지각/, { timeout: 20_000 });
  note(info, `시작 뒤 ${((Date.now() - startedAt) / 1000).toFixed(0)}초에 제출 → result 「${await result.innerText()}」`);
  await page.goto(`${BASE}/contests/${live.id}`);
  const names = await page.getByTestId("name").allInnerTexts();
  note(info, `제출 뒤 순위표 이름: [${names.join(", ")}], my-score 「${await page.getByTestId("my-score").innerText()}」`);
  expect(names, "지각 응시는 순위표에 없음").not.toContain("응시자2");
  await expect(page.getByTestId("my-score")).toHaveText("0");
});

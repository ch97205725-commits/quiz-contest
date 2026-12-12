// T-SEC-5: 문항 본문·선택지에 넣은 <img onerror>·<script>가 응시 화면에서 실행되지 않는지 본다.
// 응시자1 세션 쿠키(.attack-tokens.json, 사용자가 만든 토큰)를 브라우저에 넣어 연다. 토큰은 출력하지 않는다.
// 실행: [WHO=ST2] node tests/attack/t-sec-5.mjs <대회 id>  (기본 P1)
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
const T = JSON.parse(readFileSync(".attack-tokens.json", "utf8"));
const SITE = "https://quiz-contest-silk.vercel.app", HOST = "quiz-contest-silk.vercel.app", C = process.argv[2];
const v = "base64-" + Buffer.from(JSON.stringify(T[process.env.WHO ?? "P1"].session)).toString("base64url");
const name = "sb-pjxdrakfykxbexukfeoc-auth-token";
const cookies = v.length <= 3180 ? [{ name, value: v }] : Array.from({ length: Math.ceil(v.length / 3180) }, (_, i) => ({ name: `${name}.${i}`, value: v.slice(i * 3180, (i + 1) * 3180) }));
const browser = await chromium.launch({ channel: "msedge" }); // 이 PC에 설치된 Edge(헤드리스)
const ctx = await browser.newContext();
await ctx.addCookies(cookies.map((c) => ({ ...c, domain: HOST, path: "/", secure: true, sameSite: "Lax" })));
const p = await ctx.newPage();
let dialogs = 0; p.on("dialog", (d) => { dialogs++; d.dismiss().catch(() => {}); });
const probe = async (label) => {
  await p.waitForTimeout(1500);
  const info = await p.evaluate(() => ({
    viewer: document.querySelector("main section")?.innerText.split("\n")[0] ?? "",
    imgX: document.querySelectorAll('img[src="x"]').length,
    injectedScript: [...document.scripts].filter((s) => s.textContent.trim() === "alert(1)").length,
    literalImg: document.body.innerText.includes("<img src=x onerror=alert(1)>"),
    literalScript: document.body.innerText.includes("<script>alert(1)</script>"),
    questions: document.querySelectorAll('[data-testid="attempt-question"]').length,
    shown: [...document.querySelectorAll('[data-testid="attempt-question"], label')].map((e) => e.innerText.trim()).filter((t) => /XSS|<img|<script/.test(t)),
  }));
  console.log(JSON.stringify({ label, url: p.url().replace(SITE, ""), dialogs, ...info }));
};
console.log(`# T-SEC-5 응시 화면 — ${new Date().toISOString()}`);
await p.goto(`${SITE}/`, { waitUntil: "networkidle" }); await probe("첫 화면");
await p.goto(`${SITE}/contests/${C}`, { waitUntil: "networkidle" }); await probe("대회 화면(응시 전)");
const start = p.locator('[data-testid="start-attempt"]');
console.log(`start-attempt 버튼: ${await start.count()}개`);
if (await start.count()) {
  await start.click();
  await p.waitForURL(/\/attempt/, { timeout: 15000 }).catch(() => {});
  await p.waitForLoadState("networkidle");
  await probe("응시 화면");
  await p.screenshot({ path: "report/test-runs/img/20261212-xss-attempt.png", fullPage: true });
  console.log("캡처: report/test-runs/img/20261212-xss-attempt.png");
}
await browser.close();

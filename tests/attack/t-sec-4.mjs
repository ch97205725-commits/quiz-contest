// T-SEC-4: ai-draft 서버 액션(sourceOrDraft)을 화면 없이 직접 보낸다. 같은 토큰 파일(.attack-tokens.json)의 세션 쿠키를 쓴다.
// 실행: SITE_URL=https://quiz-contest-silk.vercel.app node --env-file=.env.local tests/attack/t-sec-4.mjs <계정> <대회 id> <자료 글자 수|normal> <설명>
// 토큰·비밀번호는 출력하지 않는다.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { encodeReply } = createRequire(import.meta.url)("next/dist/compiled/react-server-dom-webpack/client.edge");
const SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SITE = (process.env.SITE_URL ?? "").replace(/\/$/, "");
const T = JSON.parse(readFileSync(".attack-tokens.json", "utf8"));
const REF = new URL(SB).hostname.split(".")[0];
const [who, contestId, len, label] = process.argv.slice(2);
const PAGE_CONTEST = process.env.PAGE_CONTEST ?? contestId; // 액션 id를 찾을 화면(출제자2 자기 대회)

function cookieFor(w) {
  const v = "base64-" + Buffer.from(JSON.stringify(T[w].session)).toString("base64url");
  const name = `sb-${REF}-auth-token`;
  if (v.length <= 3180) return `${name}=${v}`;
  const parts = [];
  for (let i = 0; i * 3180 < v.length; i++) parts.push(`${name}.${i}=${v.slice(i * 3180, (i + 1) * 3180)}`);
  return parts.join("; ");
}
// 액션 id: 출제자2의 대회 화면이 불러오는 JS에서 sourceOrDraft를 찾는다
const html = await fetch(`${SITE}/contests/${PAGE_CONTEST}`, { headers: { Cookie: cookieFor("ST2") } }).then((r) => r.text());
const srcs = [...new Set([...html.matchAll(/\/_next\/static\/[^"' ]+\.js/g)].map((m) => m[0]))];
let actionId;
for (const s of srcs) {
  const js = await fetch(`${SITE}${s}`).then((r) => r.text());
  const m = js.match(/createServerReference\)\("([0-9a-f]{40,})"[^)]*?"sourceOrDraft"\)/) ?? js.match(/"([0-9a-f]{40,})"[^"]{0,120}"sourceOrDraft"/);
  if (m) { actionId = m[1]; break; }
}
if (!actionId) { console.log("액션 id를 찾지 못함(화면에 source-text 있음: " + html.includes('data-testid="source-text"') + ")"); process.exit(2); }

const source = len === "normal"
  ? "시험 자료: 가상의 마을 노을리\n노을리의 우물은 마을 북쪽 언덕에 있다.\n노을리 장터는 매달 셋째 토요일에 열린다.\n노을리 다리는 돌 다섯 개로 쌓았다.\n노을리 학교의 종은 하루에 세 번 울린다.\n노을리에서 가장 오래된 나무는 은행나무다.\n출처: 시험용 가상 자료집 1쪽"
  : "가".repeat(Number(len));
// 화면의 폼과 같은 인자 (prev, formData)를 React의 encodeReply로 인코딩한다(브라우저가 보내는 것과 같은 형식)
const form = new FormData();
form.append("contestId", contestId);
form.append("source", source);
form.append("intent", "ai");
const fd = await encodeReply([{ result: null }, form]);
const t0 = new Date();
const r = await fetch(`${SITE}/contests/${PAGE_CONTEST}`, {
  method: "POST",
  headers: { Cookie: cookieFor(who), "Next-Action": actionId, Origin: SITE, Accept: "text/x-component" },
  body: fd,
});
const text = await r.text();
const result = text.match(/"result":"([^"]*)"/)?.[1] ?? null;
console.log(`\n### T-SEC-4 ${label} (${who})`);
console.log(`$ curl -X POST "$SITE/contests/${PAGE_CONTEST}" -b "<${who} 세션 쿠키>" -H "Next-Action: ${actionId.slice(0, 8)}…" -H "Origin: $SITE" -F _1_contestId=${contestId} -F _1_source=<${source.length}자> -F _1_intent=ai -F 0='[{"result":null},"$K1"]'`);
console.log(`보낸 시각 ${t0.toISOString()}  HTTP ${r.status}`);
console.log(`응답의 result: ${result === null ? "(없음) 응답 앞부분: " + text.slice(0, 300) : "「" + result + "」"}`);

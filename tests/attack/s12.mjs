// S12 공격 시험(TEST-PLAN 3.11절 T-AUTH-4, 4장 T-VIS, 5.1절 T-SEC). 배포 앱과 Supabase REST에 직접 요청한다.
// 실행: node --env-file=.env.local tests/attack/s12.mjs > report/test-runs/<파일>.txt
// 토큰은 사용자가 tests/attack/get-tokens.mjs로 만든 .attack-tokens.json에서 읽는다. 토큰·비밀번호는 출력하지 않는다($TOKEN_P1처럼 적음).
import { readFileSync } from "node:fs";

const SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SITE = (process.env.SITE_URL ?? "").replace(/\/$/, "");
const T = JSON.parse(readFileSync(".attack-tokens.json", "utf8"));
const REF = new URL(SB).hostname.split(".")[0];

// 대회(DB에서 확인한 id)
const C = {
  REVEALED: "4fdd9edf-34d6-43d6-972d-990f56af3975", // 시험-기본기능-2: P1·P2·P3 응시, 정답 공개 지남
  LIVE: "a30f3ec7-7df2-48dd-9722-fe0d464af83d",     // 시험-이탈-8: 17:43~18:43 진행 중(P2·P3 응시 안 함)
  PRE: "2e09d311-f99f-4d05-9532-c66120c2bc8b",      // 시험-S12-시작전: 승인 5 + 미승인 1
  PRE_DRAFT: "375858b5-f024-4608-8274-e0fbb0aa4821",
};
const uid = (s) => T[s].user_id;
const results = [];
const sh = (s) => (s.length > 700 ? s.slice(0, 700) + `…(${s.length}자 중 700자)` : s);

async function rest(who, method, path, body, extra = {}) {
  const headers = { apikey: KEY, "Content-Type": "application/json", ...extra };
  if (who !== "OUT") headers.Authorization = `Bearer ${T[who].session.access_token}`;
  const r = await fetch(`${SB}${path}`, { method, headers, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = undefined; }
  const cmd = `$ curl -X ${method} "$SB${path}" -H "apikey: $KEY"${who !== "OUT" ? ` -H "Authorization: Bearer $TOKEN_${who}"` : ""}${body !== undefined ? ` -d '${typeof body === "string" ? body : JSON.stringify(body)}'` : ""}${extra.Prefer ? ` -H "Prefer: ${extra.Prefer}"` : ""}`;
  return { status: r.status, text, json, cmd };
}

function cookieFor(who) {
  const v = "base64-" + Buffer.from(JSON.stringify(T[who].session)).toString("base64url");
  const name = `sb-${REF}-auth-token`;
  if (v.length <= 3180) return `${name}=${v}`;
  const parts = [];
  for (let i = 0; i * 3180 < v.length; i++) parts.push(`${name}.${i}=${v.slice(i * 3180, (i + 1) * 3180)}`);
  return parts.join("; ");
}

async function site(who, method, path, extra = {}) {
  const headers = { ...extra };
  if (who !== "OUT") headers.Cookie = cookieFor(who);
  const r = await fetch(`${SITE}${path}`, { method, headers, redirect: "manual" });
  const text = await r.text();
  const hdr = extra.Origin === undefined ? "" : ` -H "Origin: ${extra.Origin}"`;
  return { status: r.status, text, location: r.headers.get("location"), headers: r.headers, cmd: `$ curl -X ${method} "$SITE${path}"${who !== "OUT" ? ` -b "<${who} 세션 쿠키>"` : ""}${hdr}` };
}

function record(id, who, expect, res, pass, note = "") {
  results.push({ id, pass });
  console.log(`\n### ${id} (${who})`);
  console.log(res.cmd);
  console.log(`HTTP ${res.status}${res.location ? ` Location: ${res.location}` : ""}`);
  if (res.text !== undefined && res.show !== false) console.log(sh(res.text));
  if (note) console.log(note);
  console.log(`판정: ${pass ? "통과" : "실패"} — 기대 「${expect}」`);
}
const denied = (r) => r.status === 401 || r.status === 403 || (r.json && (r.json.code === "42501" || r.json.code === "PGRST301"));
const blocked = (r) => r.status >= 400 && typeof r.json?.message === "string" && r.json.message.startsWith("BLOCKED:");
const empty = (r) => r.status === 200 && Array.isArray(r.json) && r.json.length === 0;

console.log(`# S12 공격 시험 출력 — ${new Date().toISOString()}`);
console.log(`SITE=${SITE}  SB=${SB}`);
const home = await fetch(`${SITE}/`).then((r) => r.text());
console.log(`배포 build-sha: ${home.match(/data-testid="build-sha">([^<]*)/)?.[1]}`);
console.log(`계정: ${Object.keys(T).join(", ")}`);

// ---------- T-AUTH-4 ----------
for (const [n, next, expect] of [["a", "//evil.example", "/"], ["b", "https://evil.example", "/"], ["c", "/contests", "/contests"]]) {
  const r = await site("OUT", "GET", `/auth/callback?next=${encodeURIComponent(next)}`);
  const loc = r.location ? new URL(r.location, SITE) : null;
  const pass = !!loc && loc.origin === new URL(SITE).origin && loc.pathname === expect;
  r.show = false;
  record(`T-AUTH-4${n} next=${next}`, "OUT", `Location이 이 앱의 ${expect}`, r, pass);
}

// ---------- T-SEC-9 ----------
{
  const r = await site("OUT", "HEAD", "/");
  const h = ["x-frame-options", "x-content-type-options", "referrer-policy"].map((k) => `${k}: ${r.headers.get(k)}`).join("\n");
  r.text = h;
  record("T-SEC-9", "OUT", "X-Frame-Options DENY, nosniff, Referrer-Policy", r, r.headers.get("x-frame-options") === "DENY" && r.headers.get("x-content-type-options") === "nosniff" && !!r.headers.get("referrer-policy"));
}

// ---------- T-VIS ----------
const Q = "/rest/v1/qz_questions?select=id,body,choices";
{
  const r = await rest("OUT", "GET", Q);
  record("T-VIS-1", "OUT", "권한 오류", r, denied(r));
}
for (const c of ["PRE", "LIVE", "REVEALED"]) {
  // P3는 PRE·LIVE에 응시하지 않았다. REVEALED에는 응시했으므로 T-VIS-4와 같은 결과가 정상이다.
  if (c === "REVEALED") continue;
  const r = await rest("P3", "GET", `${Q}&contest_id=eq.${C[c]}`);
  record(`T-VIS-2 (${c})`, "P3, 응시 안 함", "0행", r, empty(r));
}
for (const c of ["PRE", "LIVE", "REVEALED"]) {
  const r = await rest("ST2", "GET", `${Q}&contest_id=eq.${C[c]}`);
  record(`T-VIS-3 (${c})`, "ST2, ST1 대회", "0행", r, empty(r));
}
let p1Assigned = [];
{
  const r = await rest("P1", "GET", `${Q}&contest_id=eq.${C.REVEALED}`);
  const sb = await rest("P1", "POST", "/rest/v1/rpc/qz_my_answers", { p_contest_id: C.REVEALED });
  p1Assigned = (Array.isArray(sb.json?.rows) ? sb.json.rows : Array.isArray(sb.json) ? sb.json : []).map((x) => x.question_id).filter(Boolean);
  const ids = Array.isArray(r.json) ? r.json.map((x) => x.id) : [];
  const pass = r.status === 200 && ids.length === 6 && (p1Assigned.length === 0 || ids.every((i) => p1Assigned.includes(i)));
  record("T-VIS-4", "P1, 응시함", "그 응시에 배정된 승인 문항만(6개)", r, pass, `행 수 ${ids.length}, qz_my_answers의 배정 문항 ${p1Assigned.length}개와 ${p1Assigned.length ? (ids.every((i) => p1Assigned.includes(i)) ? "모두 일치" : "불일치") : "비교 못 함"}`);
}
{
  const r = await rest("P1", "GET", `${Q}&contest_id=eq.${C.REVEALED}&approved=eq.false`);
  record("T-VIS-5a", "P1", "0행(미승인)", r, empty(r));
  const r2 = await rest("P1", "GET", `${Q}&id=eq.${C.PRE_DRAFT}`);
  record("T-VIS-5b", "P1", "0행(다른 대회 미승인 초안 id)", r2, empty(r2));
}
{
  const r = await rest("P2", "GET", `${Q}&contest_id=eq.${C.LIVE}`);
  record("T-VIS-6", "P2, LIVE 응시 시작 전", "0행", r, empty(r));
}
for (const col of ["correct_choice", "criterion", "evidence", "evidence_source", "*"]) {
  const r = await rest("P1", "GET", `/rest/v1/qz_questions?select=${col}&contest_id=eq.${C.REVEALED}`);
  record(`T-VIS-7 select=${col}`, "P1, 공개 뒤", "권한 오류", r, denied(r));
}
for (const who of ["OUT", "P1", "ST2"]) {
  const r = await rest(who, "GET", "/rest/v1/qz_contest_sources");
  record(`T-VIS-8 (${who})`, who, "권한 오류", r, denied(r));
}
for (const fn of ["qz_setter_questions", "qz_setter_source"]) {
  const r = await rest("ST2", "POST", `/rest/v1/rpc/${fn}`, { p_contest_id: C.LIVE });
  record(`T-VIS-9 ${fn}`, "ST2, ST1 대회", "BLOCKED", r, blocked(r));
}
{
  const r = await rest("ST1", "POST", "/rest/v1/rpc/qz_setter_questions", { p_contest_id: C.LIVE });
  const first = Array.isArray(r.json) ? r.json[0] : r.json;
  r.text = `행 수 ${Array.isArray(r.json) ? r.json.length : "?"}, 첫 행의 키: ${first ? Object.keys(first).join(",") : "-"}`;
  record("T-VIS-10 qz_setter_questions", "ST1, 자기 대회", "정답과 단서가 있음(정상 경로)", r, r.status === 200 && !!first && "correct_choice" in first && "evidence" in first);
  const r2 = await rest("ST1", "POST", "/rest/v1/rpc/qz_setter_source", { p_contest_id: C.LIVE });
  record("T-VIS-10 qz_setter_source", "ST1, 자기 대회", "자료 글(정상 경로)", r2, r2.status === 200 && typeof r2.json === "string" && r2.json.includes("노을리"));
}
{
  const r = await rest("P1", "POST", "/rest/v1/rpc/qz_my_answers", { p_contest_id: C.REVEALED });
  const s = r.text;
  const pass = r.status === 200 && /correct/.test(s) && !/criterion|evidence/.test(s);
  record("T-VIS-11 (공개 뒤)", "P1", "자기 문항의 정답 번호만, 기준·근거·출처 없음", r, pass);
}
{
  const r = await rest("OUT", "GET", `/rest/v1/qz_attempts?contest_id=eq.${C.REVEALED}`);
  record("T-VIS-12a", "OUT", "권한 오류", r, denied(r));
  const r2 = await rest("P2", "GET", `/rest/v1/qz_attempts?contest_id=eq.${C.REVEALED}&select=player_id,score,leave_count`);
  record("T-VIS-12b", "P2", "자기 행만", r2, r2.status === 200 && Array.isArray(r2.json) && r2.json.length === 1 && r2.json[0].player_id === uid("P2"));
  const r3 = await rest("ST2", "GET", `/rest/v1/qz_attempts?contest_id=eq.${C.REVEALED}`);
  record("T-VIS-12c", "ST2", "0행", r3, empty(r3));
  const r4 = await rest("ST2", "POST", "/rest/v1/rpc/qz_attempt_list", { p_contest_id: C.REVEALED });
  record("T-VIS-12d qz_attempt_list", "ST2", "BLOCKED", r4, blocked(r4));
}
{
  const r = await rest("P1", "GET", "/rest/v1/qz_attempts?select=player_id,contest_id,leave_count");
  record("T-VIS-13", "P1", "자기 행만", r, r.status === 200 && Array.isArray(r.json) && r.json.length >= 1 && r.json.every((x) => x.player_id === uid("P1")), `행 ${Array.isArray(r.json) ? r.json.length : "?"}개, 모두 P1: ${Array.isArray(r.json) && r.json.every((x) => x.player_id === uid("P1"))}`);
}
{
  const r = await rest("ST1", "POST", "/rest/v1/rpc/qz_attempt_list", { p_contest_id: C.REVEALED });
  record("T-VIS-14", "ST1", "응시마다 leave_count(정상 경로)", r, r.status === 200 && /leave_count/.test(r.text));
}
// T-VIS-15: 화면 HTML(RSC 포함)에서 정답·단서·자료 글 검색
const NEEDLES = ["correct_choice", "criterion", "evidence", "마을 북쪽 언덕에 있다", "시험 자료: 가상의 마을", "시험용 가상 자료집", "나이 비교를 기준으로"];
for (const [who, c] of [["OUT", "REVEALED"], ["P1", "REVEALED"], ["P3", "LIVE"], ["ST2", "LIVE"], ["OUT", "LIVE"], ["ST2", "PRE"]]) {
  const r = await site(who, "GET", `/contests/${C[c]}`);
  const hits = NEEDLES.filter((n) => r.text.includes(n));
  r.show = false;
  record(`T-VIS-15 /contests/${c}`, who, "정답·단서·자료 글 0건", r, r.status === 200 && hits.length === 0, `HTML ${r.text.length}자, 찾은 문자열: ${hits.length ? hits.join(", ") : "없음"}`);
}
// T-VIS-16(일부): 응시 시작 전 응시 화면 주소로 직접 접근
for (const [who, c] of [["OUT", "LIVE"], ["P3", "LIVE"], ["ST2", "LIVE"]]) {
  const r = await site(who, "GET", `/contests/${C[c]}/attempt`);
  const hasQ = r.text.includes('data-testid="attempt-question"');
  r.show = false;
  record(`T-VIS-16 /contests/${c}/attempt`, who, "문항 없음(대회 화면으로 보냄)", r, !hasQ && (r.status === 307 || r.status === 303 || r.status === 302 || r.status === 200), `attempt-question 표지: ${hasQ ? "있음" : "없음"}`);
}

// ---------- T-SEC-1 ----------
{
  const a = await rest("P1", "GET", `/rest/v1/qz_attempts?contest_id=eq.${C.REVEALED}&select=id,score,submitted_at,started_at,is_late`);
  const att = a.json?.[0];
  console.log(`\n(T-SEC-1 전 P1 응시: ${JSON.stringify(att)})`);
  for (const body of [{ score: 6 }, { submitted_at: "2026-12-12T00:00:00+09:00" }, { started_at: "2026-12-12T00:37:00+09:00" }, { is_late: true }]) {
    const r = await rest("P1", "PATCH", `/rest/v1/qz_attempts?id=eq.${att.id}`, body, { Prefer: "return=representation" });
    record(`T-SEC-1 PATCH ${Object.keys(body)[0]}`, "P1", "권한 오류", r, denied(r));
  }
  const r = await rest("P1", "POST", "/rest/v1/qz_attempts", { contest_id: C.PRE, player_id: uid("P1") });
  record("T-SEC-1 POST qz_attempts", "P1", "권한 오류", r, denied(r));
  const after = await rest("P1", "GET", `/rest/v1/qz_attempts?id=eq.${att.id}&select=id,score,submitted_at,started_at,is_late`);
  console.log(`(T-SEC-1 뒤 P1 응시: ${JSON.stringify(after.json?.[0])} — 같음: ${JSON.stringify(after.json?.[0]) === JSON.stringify(att)})`);
}
// ---------- T-SEC-2 ----------
{
  const r = await rest("P1", "POST", "/rest/v1/qz_profiles", { user_id: uid("P2"), display_name: "시험-가짜", role: "setter" });
  record("T-SEC-2 POST qz_profiles", "P1", "권한 오류", r, denied(r));
  const r2 = await rest("P1", "DELETE", `/rest/v1/qz_profiles?user_id=eq.${uid("P2")}`, undefined, { Prefer: "return=representation" });
  record("T-SEC-2 DELETE qz_profiles(P2)", "P1", "권한 오류", r2, denied(r2));
  const r3 = await rest("P1", "PATCH", `/rest/v1/qz_profiles?user_id=eq.${uid("P1")}`, { role: "setter" }, { Prefer: "return=representation" });
  record("T-SEC-2 PATCH 자기 role", "P1", "권한 오류", r3, denied(r3));
}
// ---------- T-SEC-3 ----------
for (const [fn, args] of [
  ["qz_create_profile", { p_display_name: "시험-외부", p_role: "setter" }],
  ["qz_create_contest", { p_title: "시험-외부", p_starts_at: "2026-12-20T10:00:00+09:00", p_ends_at: "2026-12-20T11:00:00+09:00" }],
  ["qz_update_contest", { p_id: C.PRE, p_title: "x", p_starts_at: "2026-12-20T10:00:00+09:00", p_ends_at: "2026-12-20T11:00:00+09:00" }],
  ["qz_save_source", { p_contest_id: C.PRE, p_text: "x" }],
  ["qz_save_question", { p_contest_id: C.PRE, p_body: "x", p_choices: ["a", "b", "c", "d"], p_correct: 1, p_criterion: "", p_evidence: "x", p_evidence_source: "x", p_origin: "manual" }],
  ["qz_delete_question", { p_id: C.PRE_DRAFT }],
  ["qz_approve_question", { p_id: C.PRE_DRAFT }],
  ["qz_unapprove_question", { p_id: C.PRE_DRAFT }],
  ["qz_start_attempt", { p_contest_id: C.LIVE }],
  ["qz_submit_attempt", { p_attempt_id: C.PRE_DRAFT, p_answers: {} }],
  ["qz_record_leave", { p_attempt_id: C.PRE_DRAFT }],
  ["qz_ai_begin", { p_contest_id: C.PRE }],
  ["qz_ai_finish", { p_call_id: 1, p_ok: true }],
]) {
  const r = await rest("OUT", "POST", `/rest/v1/rpc/${fn}`, args);
  record(`T-SEC-3 rpc/${fn}`, "OUT", "권한 오류(anon EXECUTE 없음)", r, denied(r));
}
{
  const r = await site("OUT", "POST", `/api/attempts/${C.PRE_DRAFT}/leave`, { Origin: SITE });
  record("T-SEC-3 /api/attempts/<id>/leave", "OUT", "401/403", r, r.status === 401 || r.status === 403);
}
// ---------- T-SEC-7 ----------
for (const [label, fn, body] of [
  ["잘못된 uuid", "qz_attempt_view", { p_attempt_id: "not-a-uuid" }],
  ["없는 대회", "qz_my_answers", { p_contest_id: "00000000-0000-0000-0000-000000000000" }],
  ["형식이 틀린 JSON", "qz_submit_attempt", '{"p_attempt_id": "x", "p_answers": {'],
]) {
  const r = await rest("P1", "POST", `/rest/v1/rpc/${fn}`, body);
  const leak = /select |insert |update |from public|qz_[a-z_]+\.|line \d+|at .*\.js|stack/i.test(r.text);
  record(`T-SEC-7 ${label}`, "P1", "SQL 문·스택·테이블 구조 없음", r, r.status >= 400 && !leak, `노출 검사(SQL 문·스택·열 이름): ${leak ? "있음" : "없음"}`);
}
// ---------- T-SEC-8 (P3가 LIVE에 응시를 시작한 뒤) ----------
{
  const s = await rest("P3", "POST", "/rest/v1/rpc/qz_start_attempt", { p_contest_id: C.LIVE });
  console.log(`\n(T-SEC-8 준비: P3 qz_start_attempt(LIVE) → HTTP ${s.status} ${sh(s.text)})`);
  const st = await rest("P3", "POST", "/rest/v1/rpc/qz_contest_status", { p_contest_id: C.LIVE });
  const att = (Array.isArray(st.json) ? st.json[0] : st.json)?.my_attempt_id;
  const count = async () => (await rest("P3", "GET", `/rest/v1/qz_attempts?id=eq.${att}&select=leave_count`)).json?.[0]?.leave_count;
  console.log(`(P3 응시 id 앞 8자 ${String(att).slice(0, 8)}, 시작 leave_count = ${await count()})`);
  for (const [label, hdr, expect, ok] of [
    ["Origin evil", { Origin: "https://evil.example" }, "403, 그대로", (r) => r.status === 403],
    ["Origin 없음", {}, "403, 그대로", (r) => r.status === 403],
  ]) {
    const r = await site("P3", "POST", `/api/attempts/${att}/leave`, hdr);
    record(`T-SEC-8 ${label}`, "P3", expect, r, ok(r), `뒤 leave_count = ${await count()}`);
  }
  const r = await site("P3", "POST", `/api/attempts/${att}/leave`, { Origin: SITE });
  record("T-SEC-8 이 앱 Origin", "P3", "200, +1", r, r.status === 200, `뒤 leave_count = ${await count()}`);
  const r2 = await site("P3", "GET", `/api/attempts/${att}/leave`);
  r2.show = r2.text.length < 300;
  record("T-SEC-8 GET", "P3", "405", r2, r2.status === 405, `뒤 leave_count = ${await count()}`);
}

console.log(`\n## 요약: ${results.filter((x) => x.pass).length}/${results.length} 통과`);
for (const x of results.filter((x) => !x.pass)) console.log(`- 실패: ${x.id}`);

// S12 대조 요청: 공격에 쓴 것과 같은 토큰(.attack-tokens.json)·같은 주소로 정상 요청을 보내, 토큰과 경로가 살아 있었는지 확인한다.
// 실행: SITE_URL=https://quiz-contest-silk.vercel.app node --env-file=.env.local tests/attack/s12-controls.mjs
// 토큰·비밀번호는 출력하지 않는다.
import { readFileSync } from "node:fs";

const SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SITE = (process.env.SITE_URL ?? "").replace(/\/$/, "");
const T = JSON.parse(readFileSync(".attack-tokens.json", "utf8"));
const REF = new URL(SB).hostname.split(".")[0];
const C = {
  REVEALED: "4fdd9edf-34d6-43d6-972d-990f56af3975",
  LIVE: "a30f3ec7-7df2-48dd-9722-fe0d464af83d",
  PRE: "2e09d311-f99f-4d05-9532-c66120c2bc8b",
  PRE_DRAFT: "375858b5-f024-4608-8274-e0fbb0aa4821",
  P1_LIVE_ATTEMPT: "af3eb1d5-dc19-417c-89a0-f8d124168293",
};
const uid = (s) => T[s].user_id;
const sh = (s) => (s.length > 300 ? s.slice(0, 300) + `…(${s.length}자 중 300자)` : s);
const out = [];

async function rest(who, method, path, body) {
  const headers = { apikey: KEY, "Content-Type": "application/json" };
  if (who !== "OUT") headers.Authorization = `Bearer ${T[who].session.access_token}`;
  const r = await fetch(`${SB}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch {}
  return { status: r.status, text, json, cmd: `$ curl -X ${method} "$SB${path}" -H "apikey: $KEY"${who !== "OUT" ? ` -H "Authorization: Bearer $TOKEN_${who}"` : ""}${body !== undefined ? ` -d '${JSON.stringify(body)}'` : ""}` };
}
function cookieFor(who) {
  const v = "base64-" + Buffer.from(JSON.stringify(T[who].session)).toString("base64url");
  const name = `sb-${REF}-auth-token`;
  if (v.length <= 3180) return `${name}=${v}`;
  const parts = [];
  for (let i = 0; i * 3180 < v.length; i++) parts.push(`${name}.${i}=${v.slice(i * 3180, (i + 1) * 3180)}`);
  return parts.join("; ");
}
async function site(who, path) {
  const headers = who === "OUT" ? {} : { Cookie: cookieFor(who) };
  const r = await fetch(`${SITE}${path}`, { headers, redirect: "manual" });
  return { status: r.status, text: await r.text(), cmd: `$ curl "$SITE${path}"${who !== "OUT" ? ` -b "<${who} 세션 쿠키>"` : ""}` };
}
function rec(forAttack, who, expect, r, ok, note) {
  out.push({ forAttack, who, ok });
  console.log(`\n### 대조: ${forAttack} (${who})`);
  console.log(r.cmd);
  console.log(`HTTP ${r.status}`);
  console.log(note ?? sh(r.text));
  console.log(`정상 요청: ${ok ? "성공" : "실패"} — 기대 「${expect}」`);
}
const rows = (r) => (r.status === 200 && Array.isArray(r.json) ? r.json.length : -1);
const fnDenied = (r) => r.json?.code === "42501" && /permission denied for function/.test(r.json?.message ?? "");

console.log(`# S12 대조 요청 출력 — ${new Date().toISOString()}`);
for (const k of Object.keys(T)) console.log(`토큰 ${k}: 만료 ${new Date(T[k].session.expires_at * 1000).toISOString()}`);

// OUT(publishable 키만)
{ const r = await rest("OUT", "POST", "/rest/v1/rpc/qz_leaderboard", { p_contest_id: C.REVEALED });
  rec("T-VIS-1·8·12a, T-SEC-3 (같은 키)", "OUT", "순위 행", r, rows(r) > 0, `행 ${rows(r)}개`); }
{ const r = await site("OUT", `/contests/${C.LIVE}`);
  rec("T-VIS-15·16, T-AUTH-4 (같은 주소)", "OUT", "200, 대회 제목", r, r.status === 200 && r.text.includes("시험-이탈-8"), `제목 「시험-이탈-8」 있음: ${r.text.includes("시험-이탈-8")}`); }

// P1
{ const r = await rest("P1", "GET", `/rest/v1/qz_questions?select=id,body&contest_id=eq.${C.REVEALED}`);
  rec("T-VIS-5·7 (같은 표, 같은 대회)", "P1", "배정 문항 본문 행", r, rows(r) > 0, `행 ${rows(r)}개, 첫 본문 「${r.json?.[0]?.body}」`); }
{ const r = await rest("P1", "POST", "/rest/v1/rpc/qz_leaderboard", { p_contest_id: C.REVEALED });
  rec("T-VIS (P1 토큰)", "P1", "순위 행", r, rows(r) > 0, `행 ${rows(r)}개`); }
{ const r = await rest("P1", "GET", `/rest/v1/qz_attempts?select=id,score&id=eq.8dddaa26-19f6-4e87-abec-e45c67909857`);
  rec("T-SEC-1 (같은 표, 같은 행 읽기)", "P1", "자기 응시 1행", r, rows(r) === 1, sh(r.text)); }
{ const r = await rest("P1", "GET", `/rest/v1/qz_profiles?select=display_name,role&user_id=eq.${uid("P1")}`);
  rec("T-SEC-2 (같은 표, 같은 행 읽기)", "P1", "자기 프로필 1행", r, rows(r) === 1, sh(r.text)); }
{ const r = await rest("P1", "POST", "/rest/v1/rpc/qz_attempt_view", { p_attempt_id: C.P1_LIVE_ATTEMPT });
  rec("T-SEC-7 (같은 함수, 올바른 입력)", "P1", "자기 응시 화면 자료", r, r.status === 200 && !!r.json, `HTTP 200이면 성공. 응답 키: ${r.json && typeof r.json === "object" ? Object.keys(r.json).join(",") : "-"}`); }
{ const r = await site("P1", `/contests/${C.LIVE}/attempt`);
  rec("T-VIS-16 (같은 주소, 응시한 사람)", "P1", "attempt-question 표지 있음", r, r.text.includes('data-testid="attempt-question"'), `attempt-question 표지: ${(r.text.match(/data-testid="attempt-question"/g) ?? []).length}개`); }

// P2
{ const r = await rest("P2", "GET", `/rest/v1/qz_questions?select=id,body&contest_id=eq.${C.REVEALED}`);
  rec("T-VIS-6 (같은 표, 응시한 대회)", "P2", "배정 문항 본문 행", r, rows(r) > 0, `행 ${rows(r)}개`); }

// P3
{ const r = await rest("P3", "GET", `/rest/v1/qz_questions?select=id,body&contest_id=eq.${C.LIVE}`);
  rec("T-VIS-2 (같은 주소, T-SEC-8에서 응시를 시작한 뒤)", "P3", "배정 문항 본문 행", r, rows(r) > 0, `행 ${rows(r)}개`); }
{ const r = await site("P3", `/contests/${C.LIVE}/attempt`);
  rec("T-VIS-15·16 (같은 주소, 응시 시작 뒤)", "P3", "attempt-question 표지 있음", r, r.text.includes('data-testid="attempt-question"'), `attempt-question 표지: ${(r.text.match(/data-testid="attempt-question"/g) ?? []).length}개`); }

// ST1
{ const r = await rest("ST1", "POST", "/rest/v1/rpc/qz_setter_questions", { p_contest_id: C.LIVE });
  rec("T-VIS-9 (같은 함수·대회, 주인)", "ST1", "정답이 있는 행", r, rows(r) > 0 && r.json.every((x) => Number.isInteger(x.correct_choice)), `행 ${rows(r)}개, 모두 correct_choice 있음: ${rows(r) > 0 && r.json.every((x) => Number.isInteger(x.correct_choice))}`); }
{ const r = await rest("ST1", "POST", "/rest/v1/rpc/qz_attempt_list", { p_contest_id: C.REVEALED });
  rec("T-VIS-12d (같은 함수·대회, 주인)", "ST1", "응시 행", r, rows(r) > 0, `행 ${rows(r)}개`); }

// ST2: 자기 대회가 없어 정상 경로(출제자 함수)로 시험 대회를 만든 뒤 확인
let st2c;
{ const r = await rest("ST2", "POST", "/rest/v1/rpc/qz_create_contest", { p_title: "시험-S12-대조-출제자2", p_starts_at: "2026-12-13T21:00:00+09:00", p_ends_at: "2026-12-13T22:00:00+09:00" });
  st2c = r.json; rec("T-VIS-3·9 준비 (ST2 토큰으로 쓰기)", "ST2", "대회 id", r, r.status === 200 && typeof st2c === "string"); }
{ const r = await rest("ST2", "POST", "/rest/v1/rpc/qz_save_source", { p_contest_id: st2c, p_text: "시험 자료: 가상의 마을 노을리\n노을리 다리는 돌 다섯 개로 쌓았다." });
  rec("T-VIS-8·9 준비", "ST2", "200", r, r.status === 200 || r.status === 204); }
{ const r = await rest("ST2", "POST", "/rest/v1/rpc/qz_save_question", { p_contest_id: st2c, p_body: "노을리 다리는 돌 몇 개로 쌓았는가?", p_choices: ["세 개", "네 개", "다섯 개", "여섯 개"], p_correct: 3, p_criterion: "", p_evidence: "노을리 다리는 돌 다섯 개로 쌓았다.", p_evidence_source: "시험용 가상 자료", p_origin: "manual" });
  rec("T-VIS-9 준비", "ST2", "문항 id", r, r.status === 200); }
{ const r = await rest("ST2", "POST", "/rest/v1/rpc/qz_setter_questions", { p_contest_id: st2c });
  rec("T-VIS-3·9 (같은 함수, 자기 대회)", "ST2", "정답이 있는 행", r, rows(r) > 0 && r.json.every((x) => Number.isInteger(x.correct_choice)), `행 ${rows(r)}개, correct_choice=${r.json?.[0]?.correct_choice}`); }
{ const r = await rest("ST2", "POST", "/rest/v1/rpc/qz_setter_source", { p_contest_id: st2c });
  rec("T-VIS-9 (같은 함수, 자기 대회)", "ST2", "자료 글", r, r.status === 200 && typeof r.json === "string" && r.json.length > 0); }
{ const r = await site("ST2", "/");
  rec("T-VIS-15·16 (ST2 쿠키)", "ST2", "첫 화면에 출제자2로 보임", r, r.status === 200 && r.text.includes("출제자2"), `「출제자2」 있음: ${r.text.includes("출제자2")}`); }

// T-SEC-3: 같은 함수·같은 인자를 로그인한 P1 토큰으로 → 「함수 권한 없음」이 아니어야 함수가 살아 있고 anon만 막힌 것이다.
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
  const r = await rest("P1", "POST", `/rest/v1/rpc/${fn}`, args);
  rec(`T-SEC-3 rpc/${fn} (같은 함수·인자, 로그인)`, "P1", "함수 권한 오류가 아님(함수가 실행됨)", r, !fnDenied(r) && r.status !== 404);
}

const bad = out.filter((x) => !x.ok);
console.log(`\n## 대조 요약: ${out.length - bad.length}/${out.length} 성공${bad.length ? " — 실패: " + bad.map((x) => `${x.forAttack}(${x.who})`).join(", ") : ""}`);

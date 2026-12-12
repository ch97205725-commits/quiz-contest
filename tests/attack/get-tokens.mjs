// S12 공격 시험용 access token 받기(TEST-PLAN 1.1절). 사용자가 자기 터미널에서 실행한다.
// .env.local의 GRADER_EMAIL_<계정>, GRADER_PW_<계정>으로 로그인해 세션을 .attack-tokens.json(gitignore)에 저장한다.
// 비밀번호와 토큰은 출력하지 않는다(토큰은 앞 8자만).
// 실행: node --env-file=.env.local tests/attack/get-tokens.mjs
import { writeFileSync } from "node:fs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY가 없습니다");

const accounts = { ST1: "SETTER1", ST2: "SETTER2", P1: "PLAYER1", P2: "PLAYER2", P3: "PLAYER3" };
const out = {};
for (const [sym, envName] of Object.entries(accounts)) {
  const email = process.env[`GRADER_EMAIL_${envName}`];
  const password = process.env[`GRADER_PW_${envName}`];
  if (!email || !password) { console.log(`${sym}: GRADER_EMAIL_${envName} 또는 GRADER_PW_${envName} 없음`); continue; }
  const r = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const j = await r.json();
  if (!r.ok || !j.access_token) { console.log(`${sym}: 실패 HTTP ${r.status} ${j.error_code ?? j.error ?? ""}`); continue; }
  out[sym] = { user_id: j.user.id, session: j };
  console.log(`${sym}: HTTP ${r.status} user_id=${j.user.id} token=${j.access_token.slice(0, 8)}… expires_in=${j.expires_in}s`);
}
writeFileSync(".attack-tokens.json", JSON.stringify(out));
console.log(`저장: .attack-tokens.json (${Object.keys(out).length}개 계정)`);

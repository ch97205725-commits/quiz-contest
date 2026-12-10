// S4: 001~005 마이그레이션을 PGlite에 적용하고 함수 규칙을 시험한다(auth는 스텁, Supabase 아님).
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
const repo = process.argv[2];
const db = new PGlite();
let pass = 0, fail = 0;
const out = (ok, label, detail) => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  — ' + detail : ''}`); };

await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth; create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;`);
for (const f of readdirSync(`${repo}/db/migrations`).filter((f) => /^\d{3}_.*\.sql$/.test(f)).sort()) {
  try { await db.exec(readFileSync(`${repo}/db/migrations/${f}`, 'utf8')); console.log(`적용  ${f}`); }
  catch (e) { console.log(`ERR   ${f}: ${e.message}`); process.exit(1); }
}

// 실행 도우미: who = null(외부인) | uid(로그인 사용자) | 'admin'
async function run(who, sql, params = []) {
  await db.exec('reset role');
  if (who !== 'admin') {
    await db.query(`select set_config('test.uid', $1, false)`, [who ?? '']);
    await db.exec(`set role ${who ? 'authenticated' : 'anon'}`);
  }
  try { const r = await db.query(sql, params); return { rows: r.rows }; }
  catch (e) { return { err: e.message }; }
  finally { await db.exec('reset role'); }
}
const blocked = (r, word) => r.err && r.err.startsWith('BLOCKED:') && (!word || r.err.includes(word));
const expectBlocked = async (label, who, sql, params, word) => {
  const r = await run(who, sql, params); out(blocked(r, word), label, r.err ?? JSON.stringify(r.rows));
};
const expectOk = async (label, who, sql, params, check) => {
  const r = await run(who, sql, params);
  const ok = !r.err && (!check || check(r.rows));
  out(ok, label, r.err ?? JSON.stringify(r.rows).slice(0, 160)); return r.rows;
};
const one = async (sql, params) => (await run('admin', sql, params)).rows?.[0];

// 사용자
const U = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const S1 = U(1), S2 = U(2), P1 = U(11), P2 = U(12), P3 = U(13), NEW = U(99);
const L = [21, 22, 23, 24, 25].map(U);
await db.exec(`insert into auth.users select id, id::text || '@x' from unnest(array['${[S1, S2, P1, P2, P3, NEW, ...L].join("','")}']::uuid[]) id;
  insert into qz_profiles (user_id, display_name, role) values
   ('${S1}','시험출제자A','setter'),('${S2}','시험출제자B','setter'),
   ('${P1}','시험응시자A','player'),('${P2}','시험응시자B','player'),('${P3}','시험응시자C','player'),
   ('${L[0]}','시험응시자D','player'),('${L[1]}','시험응시자E','player'),('${L[2]}','시험응시자F','player'),
   ('${L[3]}','시험응시자G','player'),('${L[4]}','시험응시자H','player');`);

console.log('\n=== 권한(EXECUTE)');
{ const r = await run(null, `select public.qz_start_attempt(gen_random_uuid())`); out(/permission denied for function/.test(r.err ?? ''), '외부인 qz_start_attempt → 권한 오류', r.err); }
{ const r = await run(null, `select public.qz_ai_begin(gen_random_uuid())`); out(/permission denied/.test(r.err ?? ''), '외부인 qz_ai_begin → 권한 오류', r.err); }
{ const r = await run(P1, `select public.qz_lock_after_start()`); out(/permission denied|trigger functions can only be called/.test(r.err ?? ''), '로그인 사용자가 트리거 함수 직접 호출 → 거부', r.err); }

console.log('\n=== 프로필(R-ROLE)');
await expectOk('NEW 역할 고르기(player)', NEW, `select public.qz_create_profile('시험응시자N','player')`);
await expectBlocked('NEW 다시 고르기(setter)', NEW, `select public.qz_create_profile('x','setter')`, [], '이미');
{ const r = await run(null, `select public.qz_create_profile('x','player')`); out(/permission denied for function/.test(r.err ?? ''), '외부인 qz_create_profile → 권한 오류', r.err); }
{ const r = await run(U(98), `select public.qz_create_profile('x','admin')`); out(blocked(r, '출제자 또는 응시자'), '없는 역할(admin)', r.err); }

console.log('\n=== 대회 개최(F-CON)');
await expectBlocked('응시자가 개최', P1, `select public.qz_create_contest('시험-x', now()+interval '1 hour', now()+interval '2 hours')`, [], '출제자만');
await expectBlocked('프로필 없는 사용자가 개최', U(98), `select public.qz_create_contest('시험-x', now()+interval '1 hour', now()+interval '2 hours')`, [], '역할');
await expectBlocked('시작 = 지금−1분', S1, `select public.qz_create_contest('시험-x', now()-interval '1 minute', now()+interval '1 hour')`, [], '지금 이후');
await expectBlocked('길이 5분59초', S1, `select public.qz_create_contest('시험-x', now()+interval '1 hour', now()+interval '1 hour 5 minutes 59 seconds')`, [], '6분');
await expectOk('길이 6분', S1, `select public.qz_create_contest('시험-6분', now()+interval '1 hour', now()+interval '1 hour 6 minutes')`);
await expectOk('길이 24시간', S1, `select public.qz_create_contest('시험-24시간', now()+interval '1 hour', now()+interval '25 hours')`);
await expectBlocked('길이 24시간 1분', S1, `select public.qz_create_contest('시험-x', now()+interval '1 hour', now()+interval '25 hours 1 minute')`, [], '24시간');
const C = (await run(S1, `select public.qz_create_contest('  시험-C-LIVE  ', now()+interval '1 hour', now()+interval '2 hours') id`)).rows[0].id;
out((await one(`select title from qz_contests where id=$1`, [C])).title === '시험-C-LIVE', '제목 앞뒤 공백 제거');
await expectBlocked('다른 출제자가 대회 수정', S2, `select public.qz_update_contest($1,'남의 대회', now()+interval '1 hour', now()+interval '2 hours')`, [C], '본인');
await expectOk('본인 대회 수정(시작 전)', S1, `select public.qz_update_contest($1,'시험-C-LIVE', now()+interval '1 hour', now()+interval '2 hours')`, [C]);

console.log('\n=== 자료·문항·승인(R-APV)');
const SRC = '서울은 대한민국의 수도이다. 부산은 제2의 도시이다. 한라산은 남한에서 가장 높은 산이다.';
await expectBlocked('다른 출제자가 자료 저장', S2, `select public.qz_save_source($1,'x')`, [C], '본인');
const save = async (who, body, choices, correct, crit, ev, src) =>
  run(who, `select public.qz_save_question($1,$2,$3::text[],$4,$5,$6,$7) id`, [C, body, choices, correct, crit, ev, src]);
const id = async (...a) => { const r = await save(S1, ...a); if (r.err) throw new Error(r.err); return r.rows[0].id; };
const approve = (q, who = S1) => run(who, `select public.qz_approve_question($1)`, [q]);
{ const r = await save(S1, 'x', ['a', 'b', 'c'], 1, null, null, null); out(blocked(r, '선택지는 4개'), '선택지 3개 저장', r.err); }
{ const r = await save(S1, 'x', ['a', 'b', 'c', 'd'], 5, null, null, null); out(blocked(r, '정답'), '정답 5 저장', r.err); }
{ const r = await save(S2, 'x', ['a', 'b', 'c', 'd'], 1, null, null, null); out(blocked(r, '본인'), '다른 출제자가 문항 저장', r.err); }
const qNoSrc = await id('수도는?', ['서울', '부산', '대구', '인천'], 1, null, '서울은 대한민국의 수도이다.', '시험 자료');
{ const r = await approve(qNoSrc); out(blocked(r, '자료가 저장'), 'T-APV-7 자료 없는 대회 승인', r.err); }
await expectOk('자료 저장', S1, `select public.qz_save_source($1,$2)`, [C, SRC]);
const qSup = await id('가장 높은 산은?', ['한라산', '지리산', '설악산', '덕유산'], 1, null, '한라산은 남한에서 가장 높은 산이다.', '시험 자료');
{ const r = await approve(qSup); out(blocked(r, '판단 기준'), 'T-APV-1 본문 「가장」, 기준 없음', r.err); }
await run(S1, `select public.qz_update_question($1,'가장 높은 산은?',array['한라산','지리산','설악산','덕유산'],1,'남한, 해발 고도 기준','한라산은 남한에서 가장 높은 산이다.','시험 자료')`, [qSup]);
{ const r = await approve(qSup); out(!r.err, 'T-APV-2 기준을 채우면 승인', r.err); }
const qSupChoice = await id('제2의 도시는?', ['최대 도시 부산', '서울', '대구', '인천'], 1, null, '부산은 제2의 도시이다.', '시험 자료');
{ const r = await approve(qSupChoice); out(blocked(r, '판단 기준'), 'T-APV-3 선택지에만 「최대」', r.err); }
const qEvNo = await id('수도는?', ['서울', '부산', '대구', '인천'], 1, null, '서울은 수도다.', '시험 자료');
{ const r = await approve(qEvNo); out(blocked(r, '그대로'), 'T-APV-4 근거가 자료에 없음', r.err); }
const qEvBlank = await id('수도는?', ['서울', '부산', '대구', '인천'], 1, null, '   ', '시험 자료');
{ const r = await approve(qEvBlank); out(blocked(r, '근거 문장이 비어'), 'T-APV-5 근거가 공백뿐', r.err); }
const qEvPad = await id('수도는?', ['서울', '부산', '대구', '인천'], 1, null, '  서울은 대한민국의 수도이다.  ', '시험 자료');
{ const r = await approve(qEvPad); out(!r.err, 'T-APV-6 근거 앞뒤 공백은 빼고 승인', r.err); }
const qNoSrcName = await id('수도는?', ['서울', '부산', '대구', '인천'], 1, null, '서울은 대한민국의 수도이다.', '  ');
{ const r = await approve(qNoSrcName); out(blocked(r, '출처'), 'T-APV-8 출처 빈칸', r.err); }
for (const [label, ch] of [['같은 선택지', ['서울', '서울', '대구', '인천']], ['대소문자·공백만 다름', ['Seoul', ' seoul ', '대구', '인천']], ['빈칸 선택지', ['서울', ' ', '대구', '인천']]]) {
  const q = await id('수도는?', ch, 1, null, '서울은 대한민국의 수도이다.', '시험 자료');
  const r = await approve(q); out(blocked(r, '서로 달라야'), `T-APV-9 ${label}`, r.err);
}
{ const r = await approve(qEvPad); out(blocked(r, '이미 승인'), '이미 승인된 문항 다시 승인', r.err); }
{ const r = await run(S1, `select public.qz_update_question($1,'수도는?',array['서울','부산','대구','인천'],2,null,'서울은 대한민국의 수도이다.','시험 자료')`, [qEvPad]); out(blocked(r, '승인된 문항은 고칠 수 없'), '승인된 문항 수정', r.err); }
{ const r = await approve(qEvPad, S2); out(blocked(r, '본인'), '다른 출제자가 승인', r.err); }
{ const r = await run(P1, `update qz_questions set approved = true where id = $1`, [qEvNo]); out(/permission denied/.test(r.err ?? ''), 'T-APV-10 직접 UPDATE approved', r.err); }
out((await one(`select approved from qz_questions where id=$1`, [qEvNo])).approved === false, 'T-APV-10 DB의 approved는 false 그대로');
await expectOk('출제자 본인 qz_setter_questions(정답·단서 포함)', S1, `select correct_choice, criterion, evidence, evidence_source from public.qz_setter_questions($1) limit 1`, [C], (r) => r.length === 1 && r[0].correct_choice != null);
await expectBlocked('T-VIS-9 다른 출제자 qz_setter_questions', S2, `select * from public.qz_setter_questions($1)`, [C], '본인');
await expectBlocked('T-VIS-9 다른 출제자 qz_setter_source', S2, `select public.qz_setter_source($1)`, [C], '본인');
await expectOk('출제자 본인 qz_setter_source', S1, `select public.qz_setter_source($1) t`, [C], (r) => r[0].t === SRC);
// 승인 문항을 5개로 맞춘다(지금 2개 승인: qSup, qEvPad). 초안 1개(qEvNo)는 남긴다.
const extra = [];
for (const [b, a] of [['부산은?', '제2의 도시'], ['한라산은?', '남한의 산'], ['서울은?', '수도']]) {
  const q = await id(b, [a, '나', '다', '라'], 1, null, '서울은 대한민국의 수도이다.', '시험 자료'); await approve(q); extra.push(q);
}
const approvedIds = [qSup, qEvPad, ...extra];
out((await one(`select count(*)::int n from qz_questions where contest_id=$1 and approved`, [C])).n === 5, '승인 문항 5개');
// 남은 초안 정리(qEvNo 하나만 초안으로 남김)
for (const q of (await run('admin', `select id from qz_questions where contest_id=$1 and not approved and id <> $2`, [C, qEvNo])).rows.map((r) => r.id)) {
  await run(S1, `select public.qz_delete_question($1)`, [q]);
}
out((await one(`select count(*)::int n from qz_questions where contest_id=$1 and not approved`, [C])).n === 1, '초안 삭제(qz_delete_question) 뒤 초안 1개');

console.log('\n=== 시작 전 응시(R-ATT-1), 대회 시작');
await expectBlocked('T-ATT-1 시작 전 응시', P1, `select public.qz_start_attempt($1)`, [C], '아직');
await run('admin', `update qz_contests set starts_at = now() - interval '1 minute', ends_at = now() + interval '59 minutes' where id = $1`, [C]);
out((await one(`select now() >= starts_at s from qz_contests where id=$1`, [C])).s === true, '관리자가 시작 시각을 지금−1분으로 옮김(시작 전이라 트리거 통과)');

console.log('\n=== 시작 뒤 잠금(R-LOCK, T-LOCK-2·3)');
await expectBlocked('qz_update_contest', S1, `select public.qz_update_contest($1,'바꿈', now()+interval '1 hour', now()+interval '2 hours')`, [C], '시작된');
await expectBlocked('qz_save_source', S1, `select public.qz_save_source($1,'바꿈')`, [C], '시작된');
{ const r = await save(S1, 'x', ['a', 'b', 'c', 'd'], 1, null, null, null); out(blocked(r, '시작된'), 'qz_save_question', r.err); }
await expectBlocked('qz_update_question', S1, `select public.qz_update_question($1,'x',array['a','b','c','d'],1,null,null,null)`, [qEvNo], '시작된');
await expectBlocked('qz_delete_question', S1, `select public.qz_delete_question($1)`, [qEvNo], '시작된');
await expectBlocked('qz_approve_question', S1, `select public.qz_approve_question($1)`, [qEvNo], '시작된');
await expectBlocked('qz_unapprove_question', S1, `select public.qz_unapprove_question($1)`, [qSup], '시작된');
await expectBlocked('qz_ai_begin(시작 뒤)', S1, `select public.qz_ai_begin($1)`, [C], '시작된');
await expectBlocked('T-LOCK-3 관리자 UPDATE correct_choice(트리거)', 'admin', `update qz_questions set correct_choice = 2 where id = $1`, [qSup], '시작된');
await expectBlocked('관리자 UPDATE 대회 제목(트리거)', 'admin', `update qz_contests set title = '바꿈' where id = $1`, [C], '시작된');
await expectBlocked('관리자 자료 DELETE(트리거)', 'admin', `delete from qz_contest_sources where contest_id = $1`, [C], '시작된');
await expectBlocked('관리자 문항 INSERT(트리거)', 'admin', `insert into qz_questions (contest_id, body, choices, correct_choice) values ($1,'x',array['a','b','c','d'],1)`, [C], '시작된');

console.log('\n=== 응시 시작(R-ATT, R-ROLE-4)');
await expectBlocked('T-ROLE-3 출제자가 응시', S1, `select public.qz_start_attempt($1)`, [C], '출제자는');
await expectBlocked('T-ROLE-2 프로필 없는 사용자 응시', U(98), `select public.qz_start_attempt($1)`, [C], '역할');
// 승인 4개·21개 대회
async function contestWith(n, title) {
  const cid = (await run(S1, `select public.qz_create_contest($1, now()+interval '1 hour', now()+interval '2 hours') id`, [title])).rows[0].id;
  await run('admin', `insert into qz_questions (contest_id, body, choices, correct_choice, approved)
                      select $1, '문항'||g, array['a','b','c','d'], 1, true from generate_series(1,$2) g`, [cid, n]);
  await run('admin', `update qz_contests set starts_at = now() - interval '1 minute', ends_at = now() + interval '59 minutes' where id = $1`, [cid]);
  return cid;
}
for (const [n, okExpected] of [[4, false], [5, true], [20, true], [21, false]]) {
  const cid = await contestWith(n, `시험-승인${n}개`);
  const r = await run(P3, `select public.qz_start_attempt($1) id`, [cid]);
  out(okExpected ? !r.err : blocked(r, '5~20개'), `T-ATT-2 승인 ${n}개 → ${okExpected ? '시작됨' : '막힘'}`, r.err ?? 'ok');
  if (n === 20 && !r.err) {
    const ord = (await run('admin', `select count(distinct position)::int p, count(*)::int n, min(position)::int lo, max(position)::int hi from qz_attempt_questions where attempt_id=$1`, [r.rows[0].id])).rows[0];
    out(ord.n === 20 && ord.p === 20 && ord.lo === 1 && ord.hi === 20, '20문항 position이 1~20으로 겹치지 않음', JSON.stringify(ord));
  }
}
const A1 = (await run(P1, `select public.qz_start_attempt($1) id`, [C])).rows[0].id;
out(!!A1, 'P1 응시 시작');
await expectBlocked('T-ATT-3 ② 다시 시작', P1, `select public.qz_start_attempt($1)`, [C], '이미 응시');
out((await one(`select count(*)::int n from qz_attempts where contest_id=$1 and player_id=$2`, [C, P1])).n === 1, 'T-ATT-3 응시 행 1개');
const ords = (await run('admin', `select choice_order::text o from qz_attempt_questions where attempt_id=$1`, [A1])).rows.map((r) => r.o);
out(ords.length === 5 && ords.every((o) => /^\{[1-4],[1-4],[1-4],[1-4]\}$/.test(o)), '배정 5개, choice_order가 {1,2,3,4}의 순열', ords.join(' '));
out(new Set(ords).size > 1, '문항마다 선택지 순서가 따로 섞임(5개가 모두 같지 않음)', ords.join(' '));

console.log('\n=== 문항 열람(RLS, T-VIS)');
await expectOk('T-VIS-4 P1(응시함): 배정된 승인 문항만', P1, `select id from qz_questions where contest_id=$1`, [C], (r) => r.length === 5 && r.every((x) => approvedIds.includes(x.id)));
await expectOk('T-VIS-5 P1: 미승인 초안 안 보임', P1, `select id from qz_questions where id=$1`, [qEvNo], (r) => r.length === 0);
await expectOk('T-VIS-2 P3(이 대회 응시 안 함): 0행', P3, `select id from qz_questions where contest_id=$1`, [C], (r) => r.length === 0);
await expectOk('T-VIS-3 S2(다른 출제자): 0행', S2, `select id from qz_questions where contest_id=$1`, [C], (r) => r.length === 0);

console.log('\n=== 응시 화면(qz_attempt_view)');
const view = (await run(P1, `select public.qz_attempt_view($1) v`, [A1])).rows?.[0]?.v;
out(view && view.questions.length === 5 && view.questions.every((q) => q.choices.length === 4 && q.choices.every((c) => c.no >= 1 && c.no <= 4 && c.text)), '문항 5개, 선택지 4개씩(원래 번호·글)');
out(view && !JSON.stringify(view).match(/correct|criterion|evidence/), '응시 화면 응답에 정답·단서 키 없음');
await expectBlocked('T-MY-4 P2가 P1의 응시 화면', P2, `select public.qz_attempt_view($1)`, [A1], '본인 응시');

console.log('\n=== 이탈 기록(R-LEAVE)');
await expectOk('P1 이탈 1', P1, `select public.qz_record_leave($1) n`, [A1], (r) => r[0].n === 1);
await expectOk('P1 이탈 2', P1, `select public.qz_record_leave($1) n`, [A1], (r) => r[0].n === 2);
await expectBlocked('T-LEAVE-4 P2가 P1 응시에 이탈 기록', P2, `select public.qz_record_leave($1)`, [A1], '본인 응시');
{ const r = await run(P1, `update qz_attempts set leave_count = 0 where id=$1`, [A1]); out(/permission denied/.test(r.err ?? ''), 'T-LEAVE-4 직접 PATCH leave_count', r.err); }

console.log('\n=== 제출(R-TIME, S-12)');
const otherQ = (await one(`select q.id from qz_questions q where q.contest_id <> $1 limit 1`, [C])).id;
const myQs = (await run('admin', `select aq.question_id id, q.correct_choice c from qz_attempt_questions aq join qz_questions q on q.id=aq.question_id where aq.attempt_id=$1 order by aq.position`, [A1])).rows;
const sub = (who, att, ans) => run(who, `select public.qz_submit_attempt($1, $2::jsonb) r`, [att, JSON.stringify(ans)]);
{ const r = await sub(P1, A1, [{ question_id: otherQ, choice: 1 }]); out(blocked(r, '배정된 문항이 아닙'), 'T-SUB-2 다른 대회 문항', r.err); }
{ const r = await sub(P1, A1, [{ question_id: myQs[0].id, choice: 5 }]); out(blocked(r, '1~4'), 'T-SUB-2 choice 5', r.err); }
{ const r = await sub(P1, A1, [{ question_id: myQs[0].id, choice: 0 }]); out(blocked(r, '1~4'), 'T-SUB-2 choice 0', r.err); }
{ const r = await sub(P1, A1, [{ question_id: myQs[0].id, choice: 1 }, { question_id: myQs[0].id, choice: 2 }]); out(blocked(r, '두 번'), 'T-SUB-2 같은 문항 두 번', r.err); }
{ const r = await sub(P1, A1, { a: 1 }); out(blocked(r, '형식'), '배열이 아닌 답안', r.err); }
out((await one(`select submitted_at is null s, (select count(*)::int from qz_responses where attempt_id=$1) n from qz_attempts where id=$1`, [A1])).s === true, 'T-SUB-2 뒤 응시는 미제출, 답안 0행');
{ const r = await sub(P2, A1, []); out(blocked(r, '본인 응시'), 'P2가 P1 응시를 제출', r.err); }
// P1: 3개 정답, 1개 오답, 1개 무응답
const ans = [0, 1, 2].map((i) => ({ question_id: myQs[i].id, choice: myQs[i].c })).concat([{ question_id: myQs[3].id, choice: (myQs[3].c % 4) + 1 }]);
{ const r = await sub(P1, A1, ans); out(!r.err && r.rows[0].r.kind === 'submitted' && r.rows[0].r.score === 3, 'T-TIME-1 제한 시간 안 제출 → submitted, 점수 3', r.err ?? JSON.stringify(r.rows[0].r)); }
{ const r = await sub(P1, A1, ans); out(blocked(r, '이미 냈음'), 'T-SUB-1 ② 다시 제출 → BLOCKED:이미 냈음', r.err); }
await expectBlocked('T-LEAVE-4 제출 뒤 이탈 기록', P1, `select public.qz_record_leave($1)`, [A1], '이미 냈음');
{ const r = await run(P1, `insert into qz_responses values ($1,$2,1)`, [A1, myQs[4].id]); out(/permission denied/.test(r.err ?? ''), 'T-SUB-1 ③ 답안 직접 INSERT', r.err); }
// 섞기 전 번호 저장 확인(T-ATT-7): 응답의 choice가 원래 번호와 같다
out((await one(`select choice from qz_responses where attempt_id=$1 and question_id=$2`, [A1, myQs[0].id])).choice === myQs[0].c, 'T-ATT-7 저장된 choice는 섞기 전 번호');
// P2: 지각
const A2 = (await run(P2, `select public.qz_start_attempt($1) id`, [C])).rows[0].id;
await run('admin', `update qz_attempts set started_at = now() - interval '316 seconds' where id=$1`, [A2]);
const v2 = (await run(P2, `select public.qz_attempt_view($1) v`, [A2])).rows[0].v;
out(v2.questions.length === 5 && v2.submitted === false, 'R-TIME-3 315초 뒤에도 응시 화면에 문항이 남음');
{ const q2 = v2.questions[0]; const r = await sub(P2, A2, [{ question_id: q2.question_id, choice: q2.choices[0].no }]);
  out(!r.err && r.rows[0].r.kind === 'late' && r.rows[0].r.score === 0, 'T-TIME-2 316초 뒤 제출 → late, 0점', r.err ?? JSON.stringify(r.rows[0].r)); }
out((await one(`select is_late, score from qz_attempts where id=$1`, [A2])).is_late === true, 'T-TIME-2 DB is_late = true');
// P3: 이 대회에 299초 만에 제출(지각 아님)
const A3 = (await run(P3, `select public.qz_start_attempt($1) id`, [C])).rows[0].id;
await run('admin', `update qz_attempts set started_at = now() - interval '299 seconds' where id=$1`, [A3]);
{ const r = await sub(P3, A3, []); out(!r.err && r.rows[0].r.kind === 'submitted' && r.rows[0].r.score === 0, '299초 제출, 무응답 → submitted, 0점', r.err ?? JSON.stringify(r.rows[0].r)); }

console.log('\n=== 내 답안(R-MY, R-VIS-6)');
const my1 = (await run(P1, `select public.qz_my_answers($1) v`, [C])).rows[0].v;
out(my1.revealed === false && my1.score === 3 && my1.rows.length === 5 && my1.rows.every((r) => !('correct_choice' in r)), 'T-VIS-11 공개 전: correct_choice 키 없음, 점수 3', JSON.stringify({ revealed: my1.revealed, score: my1.score }));
out(my1.rows.filter((r) => r.my_choice === null).length === 1, '무응답 문항은 my_choice = null');
await expectBlocked('응시 안 한 S2의 qz_my_answers', S2, `select public.qz_my_answers($1)`, [C], '기록이 없');
const A4 = (await run(L[0], `select public.qz_start_attempt($1) id`, [C])).rows[0].id;
await expectBlocked('제출 전 qz_my_answers', L[0], `select public.qz_my_answers($1)`, [C], '내지 않았');
// 공개 뒤로 옮긴다(관리자, 트리거를 잠시 끔)
await run('admin', `alter table qz_contests disable trigger qz_contests_lock_after_start`);
await run('admin', `update qz_contests set starts_at = now() - interval '2 hours', ends_at = now() - interval '6 minutes' where id = $1`, [C]);
await run('admin', `alter table qz_contests enable trigger qz_contests_lock_after_start`);
const my1b = (await run(P1, `select public.qz_my_answers($1) v`, [C])).rows[0].v;
out(my1b.revealed === true && my1b.rows.every((r) => 'correct_choice' in r) && !JSON.stringify(my1b).match(/criterion|evidence/), 'T-VIS-11 공개 뒤: correct_choice 있음, 기준·근거 없음');
await expectBlocked('T-ATT-1 종료 뒤 응시 시작', L[1], `select public.qz_start_attempt($1)`, [C], '끝났');
{ const v = (await run(L[0], `select public.qz_attempt_view($1) v`, [A4])).rows[0].v;
  const r = await sub(L[0], A4, [{ question_id: v.questions[0].question_id, choice: 1 }]);
  out(!r.err && r.rows[0].r.kind === 'submitted', 'R-TIME-4 종료 전 시작, 종료 뒤 제한 시간 안 제출 → submitted', r.err ?? JSON.stringify(r.rows[0].r)); }

console.log('\n=== 응시 목록·대회 상태(R-VIS-7)');
await expectOk('T-VIS-14 S1 qz_attempt_list(leave_count 포함)', S1, `select display_name, leave_count from public.qz_attempt_list($1)`, [C], (r) => r.length === 4 && r.some((x) => x.display_name === '시험응시자A' && x.leave_count === 2));
await expectBlocked('T-VIS-12 S2 qz_attempt_list', S2, `select * from public.qz_attempt_list($1)`, [C], '본인');
await expectBlocked('T-VIS-12 P2 qz_attempt_list', P2, `select * from public.qz_attempt_list($1)`, [C], '본인');
await expectOk('외부인 qz_contest_status(my_ 없음)', null, `select approved_count, status, my_role, my_attempt_id, my_state from public.qz_contest_status($1)`, [C], (r) => r[0].approved_count === 5 && r[0].status === 'ended' && r[0].my_role === null && r[0].my_state === null);
await expectOk('P1 qz_contest_status → submitted', P1, `select my_role, my_state from public.qz_contest_status($1)`, [C], (r) => r[0].my_role === 'player' && r[0].my_state === 'submitted');
await expectOk('P2 qz_contest_status → late', P2, `select my_state from public.qz_contest_status($1)`, [C], (r) => r[0].my_state === 'late');

console.log('\n=== 순위표(R-LB, DESIGN 3.8절 시험 1~4)');
const lb = await expectOk('C-LIVE 순위표(외부인)', null, `select * from public.qz_leaderboard($1)`, [C]);
out(lb.length === 3 && !lb.some((r) => r.name === '시험응시자B') && Object.keys(lb[0]).join(',') === 'rank,name,score,elapsed', '지각(P2) 제외, 열은 rank,name,score,elapsed', JSON.stringify(lb));
const CL = await contestWith(5, '시험-C-LB');
const ins = async (pid, score, startOff, secs, late = false) => run('admin',
  `insert into qz_attempts (contest_id, player_id, started_at, submitted_at, score, is_late)
   values ($1, $2, now() - ($3 || ' seconds')::interval, now() - ($3 || ' seconds')::interval + ($4 || ' seconds')::interval, $5, $6)`,
  [CL, pid, String(startOff), String(secs), score, late]);
await ins(L[0], 4, 1000, 42.1); await ins(L[1], 4, 900, 42.8); await ins(L[2], 4, 800, 43.0);
await ins(L[3], 5, 700, 200.5);           // 점수 우선
await ins(L[4], 0, 600, 316, true);       // 지각
await run('admin', `insert into qz_attempts (contest_id, player_id) values ($1, $2)`, [CL, P1]); // 미제출
const lb2 = (await run(null, `select * from public.qz_leaderboard($1)`, [CL])).rows;
console.log('      ' + JSON.stringify(lb2));
const by = Object.fromEntries(lb2.map((r) => [r.name, r]));
out(by['시험응시자D'].elapsed === 42 && by['시험응시자E'].elapsed === 42 && by['시험응시자D'].rank === by['시험응시자E'].rank, '시험 1: 42.1초·42.8초 → elapsed 42, 같은 순위');
out(lb2.map((r) => Number(r.rank)).join(',') === '1,2,2,4', '시험 2: 같은 점수 43.0초를 더하면 점수 4 묶음은 2,2,4 (점수 5가 1위)');
out(by['시험응시자G'].rank == 1 && by['시험응시자G'].elapsed === 200, '시험 3: 점수가 높으면 풀이 시간이 길어도 1위');
out(!by['시험응시자H'] && !by['시험응시자A'], '시험 4: 지각·미제출 행 없음');

console.log('\n=== AI 호출 기록(qz_ai_begin·qz_ai_finish, S-17)');
const CA = (await run(S1, `select public.qz_create_contest('시험-AI', now()+interval '1 hour', now()+interval '2 hours') id`)).rows[0].id;
await expectBlocked('자료 없이 ai_begin', S1, `select public.qz_ai_begin($1)`, [CA], '자료를 먼저');
out((await one(`select count(*)::int n from qz_ai_calls`)).n === 0, '막힌 요청은 기록하지 않음(0행)');
await run(S1, `select public.qz_save_source($1,'자료')`, [CA]);
await expectBlocked('다른 출제자 ai_begin', S2, `select public.qz_ai_begin($1)`, [CA], '본인');
const k1 = (await run(S1, `select public.qz_ai_begin($1) id`, [CA])).rows[0].id;
out(!!k1, 'ai_begin 통과 → 기록 1행');
await expectBlocked('남의 기록 ai_finish', S2, `select public.qz_ai_finish($1, true)`, [k1], '기록이 없');
await expectOk('본인 ai_finish', S1, `select public.qz_ai_finish($1, true)`, [k1]);
await expectBlocked('같은 기록 두 번 ai_finish', S1, `select public.qz_ai_finish($1, false)`, [k1], '기록이 없');
await run('admin', `insert into qz_ai_calls (user_id, contest_id, created_at, ok) select $1, $2, now() - interval '1 minute', true from generate_series(1, 28)`, [S1, CA]);
out((await run(S1, `select public.qz_ai_begin($1) id`, [CA])).rows?.length === 1, '10분 안 29회 기록 → 30번째 통과');
{ const r = await run(S1, `select public.qz_ai_begin($1)`, [CA]); out(blocked(r, '10분에 30회'), '10분 안 30회 기록 → 31번째 막힘', r.err); }
out((await one(`select count(*)::int n from qz_ai_calls where user_id=$1`, [S1])).n === 30, '막힌 31번째는 기록하지 않음(30행 그대로)');
await run('admin', `delete from qz_ai_calls`);
const dayStart = (await one(`select date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul' d`)).d;
await run('admin', `insert into qz_ai_calls (user_id, contest_id, created_at, ok) select $1, $2, greatest($3::timestamptz, now() - interval '9 hours') + interval '1 second', true from generate_series(1, 200)`, [S2, CA, dayStart]);
await run('admin', `update qz_contests set setter_id = $1 where id = $2`, [S2, CA]);
const old10 = (await one(`select count(*)::int n from qz_ai_calls where created_at > now() - interval '10 minutes'`)).n;
if (old10 === 0) { const r = await run(S2, `select public.qz_ai_begin($1)`, [CA]); out(blocked(r, '하루 200회'), '한국 시각 오늘 0시부터 200회 → 막힘', r.err); }
else console.log('SKIP  하루 200회 시험(한국 시각 0시가 10분 안이라 10분 제한과 섞임)');

console.log('\n=== 정리(TEST-PLAN 8.2절 순서): 시작된 대회 삭제');
{ const r1 = await run('admin', `delete from qz_attempts where contest_id = $1`, [C]);
  const r2 = await run('admin', `delete from qz_contests where id = $1`, [C]);
  out(!r1.err && !r2.err, '응시 → 대회 순으로 지움(문항이 있는 시작된 대회)', r1.err ?? r2.err ?? 'ok'); }

console.log(`\n합계: PASS ${pass}, FAIL ${fail}`);

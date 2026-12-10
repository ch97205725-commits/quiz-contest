// S4 리뷰 지적 1·2를 저장소의 실제 마이그레이션(db/migrations/*.sql)으로 재현한다(PGlite, auth는 스텁).
// 1) 빈 선택지 배열 → 함수 검사를 건너뛰고 CHECK 오류 원문이 나가는가
// 2) 시작 시각 직전에 시작한 트랜잭션이 시작 시각 뒤에 문항을 넣을 수 있는가(now()는 트랜잭션 시작 시각)
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
const repo = process.argv[2];
const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth; create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;`);
for (const f of readdirSync(`${repo}/db/migrations`).filter((f) => /^\d{3}_.*\.sql$/.test(f)).sort()) {
  await db.exec(readFileSync(`${repo}/db/migrations/${f}`, 'utf8')); console.log(`적용  ${f}`);
}
const S1 = '00000000-0000-0000-0000-000000000001';
await db.exec(`insert into auth.users values ('${S1}','s@x'); insert into qz_profiles values ('${S1}','시험출제자A','setter',now());`);
const asS1 = async (sql, params = []) => {
  await db.query(`select set_config('test.uid', $1, false)`, [S1]); await db.exec('set role authenticated');
  try { return { rows: (await db.query(sql, params)).rows }; } catch (e) { return { err: `${e.code} ${e.message}` }; } finally { await db.exec('reset role'); }
};

console.log('\n--- 지적 1: 빈 선택지 배열');
const C = (await asS1(`select public.qz_create_contest('시험-리뷰', now()+interval '1 hour', now()+interval '2 hours') id`)).rows[0].id;
for (const [label, arr] of [['빈 배열 {}', '{}'], ['선택지 3개', '{a,b,c}']]) {
  const r = await asS1(`select public.qz_save_question($1,'본문',$2::text[],1,null,null,null) id`, [C, arr]);
  console.log(`${label.padEnd(10)} → ${r.err ?? 'ok ' + JSON.stringify(r.rows)}`);
}
{ const r = await asS1(`select public.qz_save_question($1,'본문','{a,b,c,d}'::text[],1,null,null,null) id`, [C]);
  const q = r.rows[0].id;
  const u = await asS1(`select public.qz_update_question($1,'본문','{}'::text[],1,null,null,null)`, [q]);
  console.log(`수정 빈 배열 → ${u.err ?? 'ok'}`); }

console.log('\n--- 지적 2: 시작 시각 경계(시작 1.5초 전에 연 트랜잭션이 2초 기다린 뒤 문항 저장)');
const C2 = (await asS1(`select public.qz_create_contest('시험-경계', now()+interval '1 hour', now()+interval '2 hours') id`)).rows[0].id;
await db.query(`update qz_contests set starts_at = clock_timestamp() + interval '1.5 seconds', ends_at = clock_timestamp() + interval '1 hour' where id = $1`, [C2]);
await db.query(`select set_config('test.uid', $1, false)`, [S1]);
await db.exec('begin');
await db.exec('set local role authenticated');
const t0 = (await db.query(`select now() n`)).rows[0].n;
await db.query(`select pg_sleep(2)`);
let res;
try { res = (await db.query(`select public.qz_save_question($1,'시작 뒤에 넣은 문항','{a,b,c,d}'::text[],1,null,null,null) id`, [C2])).rows[0].id; await db.exec('commit'); }
catch (e) { res = `${e.code} ${e.message}`; await db.exec('rollback'); }
await db.exec('reset role');
const row = (await db.query(`select starts_at, clock_timestamp() as now_real, (select count(*)::int from qz_questions where contest_id = $1) n from qz_contests where id = $1`, [C2])).rows[0];
console.log(`트랜잭션 시작(now()) = ${t0.toISOString()}`);
console.log(`대회 시작(starts_at) = ${row.starts_at.toISOString()}`);
console.log(`저장 시도 결과       = ${res}`);
console.log(`그 대회의 문항 수    = ${row.n}  (시작 뒤에 문항이 들어갔으면 1)`);

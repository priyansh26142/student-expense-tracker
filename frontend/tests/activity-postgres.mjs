// Optional integration check against an empty, disposable in-memory database.
// Resolve the test-only package from the given tools directory, never the app.
import {createRequire} from "node:module";
import {resolve} from "node:path";
import process from "node:process";
const {PGlite} = createRequire(resolve(process.argv[2] ?? ".", "package.json"))("@electric-sql/pglite");
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db = new PGlite()
await db.exec(`
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth."user"(id text PRIMARY KEY);
INSERT INTO auth."user" VALUES ('A'), ('B'), ('C'), ('D'), ('E');
`)
await db.exec(fs.readFileSync('migrations/20261222120202_add_private_activity_and_feedback.sql','utf8'))
await db.exec(fs.readFileSync('migrations/20261227210205_extend_activity_ranges.sql','utf8'))
for(const role of ['anon','authenticated']){
 await db.exec('SET ROLE '+role)
 for(const q of ["SELECT public.activity_summary()","SELECT public.record_activity('A')","SELECT * FROM public.activity_days","SELECT * FROM public.product_feedback","INSERT INTO public.product_feedback VALUES ('A',5,'comment',now())","INSERT INTO public.activity_days VALUES ('A',current_date)"]){
 await assert.rejects(db.query(q),e=>e.code==='42501')
 }
 await db.exec("RESET ROLE")
}
await db.exec("SET ROLE service_role")
const summary=async()=> (await db.query('SELECT public.activity_summary() AS s')).rows[0].s
assert.equal((await summary()).firstObserved,null)
assert.deepEqual((await summary()).history.map(p=>p.count),Array(30).fill(null))
const date="(now() AT TIME ZONE 'Asia/Kolkata')::date"
await db.exec(`INSERT INTO public.activity_days(account_id,active_on) SELECT id, ${date}-days FROM (VALUES
('A',30),('A',14),('A',8),('A',7),('A',6),('B',8),('C',1),('C',29),('D',7),('E',31)) AS r(id,days)`)
await db.exec("SELECT public.record_activity('A');SELECT public.record_activity('A');SELECT public.record_activity('B')")
const s=await summary()
assert.deepEqual([s.daily,s.weekly,s.monthly,s.returned,s.eligible],[2,3,4,1,2])
assert.equal(s.trend.length,14)
assert.equal(s.history.length,30)
assert.deepEqual(s.history.slice(-14),s.trend)
assert.equal(s.fortnight,4)
assert.equal(s.trend.at(-1).count,2)
assert.equal(s.trend.at(-8).count,2)
assert.equal((await db.query('SELECT count(*) as n FROM public.activity_days')).rows[0].n,11)
await db.exec("INSERT INTO public.product_feedback(account_id,rating,comment) VALUES ('A',5,'useful');INSERT INTO public.product_feedback(account_id,rating,comment) VALUES ('A',3,'new') ON CONFLICT(account_id) DO UPDATE SET rating=excluded.rating,comment=excluded.comment")
assert.deepEqual((await db.query('SELECT rating,comment FROM public.product_feedback')).rows,[{rating:3,comment:'new'}])
await assert.rejects(db.query("INSERT INTO public.product_feedback(account_id,rating,comment) VALUES('C',0,'')"),e=>e.code==='23514')
await db.exec("RESET ROLE; TRUNCATE public.activity_days")
await db.exec(`INSERT INTO public.activity_days(account_id,active_on)
 SELECT id, ${date}-days FROM (VALUES ('A',0),('A',2),('B',6),('C',13),('D',29),('E',30)) r(id,days)`)
const boundary=await summary()
assert.deepEqual([boundary.daily,boundary.weekly,boundary.fortnight,boundary.monthly],[1,2,3,4])
assert.equal(boundary.history[0].count,1)
assert.equal(boundary.history[1].count,0)
await db.close()
console.log("SQL passed: empty, both client roles denied, duplicate days, slot rotation, IST windows, retention, trend, feedback permissions, update and bounds")

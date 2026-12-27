import {test} from "node:test";
import assert from "node:assert/strict";
import {directory} from "../src/server/directory.js";
import {participate} from "../src/server/participation.js";

const admin = {id:"owner",emailVerified:true,twoFactorEnabled:true};
const member = {id:"alice",emailVerified:true};
const auth = user => async () => ({data:{user}});
const request = (view, body, site="same-origin") => new Request(
  "https://example.org/api/" + (view ? "directory?view="+view : "participation"), {
    method:"POST", headers:{"X-SpendWise":view?"directory":"participation",
      "Sec-Fetch-Site":site, "Content-Type":"application/json"},
    body:JSON.stringify(body)
  });
const visit = {type:"visit",account:"alice",optIn:true};
const feedback = {type:"feedback",account:"alice",rating:4,comment:"  Easier totals  "};
const summary = {today:"2026-12-22", firstObserved:"2026-12-08", daily:3,weekly:5,fortnight:6,monthly:7,
  eligible:3,returned:2, history:Array.from({length:30},(_,i)=>({
    date:new Date(Date.UTC(2026,11,i-7)).toISOString().slice(0,10),count:i<15?null:3,id:"private"}))};
function report(data){
  return directory(request("activity"),{authenticate:auth(admin),owner:admin.id,
    service:()=>({rpc:async name=>{assert.equal(name,"activity_summary");return {data}}})});
}

test("both analytics views recheck session, verified owner, MFA and request origin before service access",async()=>{
  let calls=0;
  for(const view of ["feedback","activity"]){
    for(const [person,status] of [[null,401],[member,403],[{...admin,emailVerified:false},403],
      [{...admin,twoFactorEnabled:false},403],[{...member,role:"admin",twoFactorEnabled:true},403]]){
      const result=await directory(request(view),{owner:admin.id,authenticate:auth(person),service:()=>calls++});
      assert.equal(result.status,status);
      assert.match(result.headers.get("cache-control"),/no-store/);
      assert.deepEqual(await result.json(),{});
    }
    const cross=await directory(request(view,undefined,"cross-site"),{
      owner:admin.id,authenticate:auth(admin),service:()=>calls++});
    assert.equal(cross.status,403);
  }
  assert.equal(calls,0);
});
test("visit requires a session, same origin, matching account and opt-in",async()=>{
  const calls=[];
  const deps={authenticate:auth(member),service:()=>({rpc:async (...args)=>{calls.push(args);return {}}})};
  assert.equal((await participate(request(null,visit),{...deps,authenticate:auth(null)})).status,401);
  assert.equal((await participate(request(null,visit,"cross-site"),deps)).status,403);
  assert.equal((await participate(request(null,{...visit,account:"bob"}),deps)).status,403);
  assert.equal((await participate(request(null,{...visit,optIn:false}),deps)).status,400);
  assert.equal((await participate(request(null,{...visit,member_id:"bob",active_on:"2020-01-01"}),deps)).status,200);
  assert.deepEqual(calls,[["record_activity",{member_id:"alice"}]]);
});
test("feedback is optional, validated and limited to the signed-in account",async()=>{
  const rows=[];
  const deps={authenticate:auth(member),service:()=>({from:table=>({upsert:async (row,options)=>{
    assert.equal(table,"product_feedback");
    assert.deepEqual(options,{onConflict:"account_id"});
    rows.push(row);
    return {};
  }})})};
  for(const values of [{rating:0},{rating:6},{rating:1.5},{rating:"2"},{comment:42},
    {comment:"x".repeat(501)},{comment:"\u0000"}]){
    assert.equal((await participate(request(null,{...feedback,...values}),deps)).status,400);
  }
  assert.equal((await participate(request(null,{...feedback,account_id:"bob",email:"other"}),deps)).status,200);
  assert.equal(rows.length,1);
  const {submitted_at,...fields}=rows[0];
  assert.ok(Date.parse(submitted_at));
  assert.deepEqual(fields,{account_id:"alice",rating:4,comment:"Easier totals"});
});
test("rolling retention includes only complete prior periods, with no identities",async()=>{
  const response=await report({...summary,id:"private"});
  const result=await response.json();
  assert.deepEqual(result.retention,{ready:true,eligible:3,returned:2,percent:66.7,
    from:"2026-12-08",through:"2026-12-14",followFrom:"2026-12-15",followThrough:"2026-12-21"});
  assert.doesNotMatch(JSON.stringify(result),/private/);
  assert.match(response.headers.get("cache-control"),/no-store/);
});
test("warm-up, no prior users and zero returning users are distinct",async()=>{
  for(const [firstObserved,eligible,ready,percent] of [
    [null,0,false,null],["2026-12-09",3,false,null],["2026-12-08",0,true,null],["2026-12-08",3,true,0]
  ]){
    const {retention}=await (await report({...summary,firstObserved,eligible,returned:0})).json();
    assert.equal(retention.ready,ready);
    assert.equal(retention.percent,percent);
  }
});
test("feedback pages exclude identifiers and email and request deterministic pagination",async()=>{
  const query={select(...args){assert.deepEqual(args,["rating,comment,submitted_at",{count:"exact"}]);return this},
    order(){return this},range(start,end){
      assert.deepEqual([start,end],[25,49]);
      return {count:26,data:[{rating:4,comment:"useful",submitted_at:"day",account_id:"x",email:"private"}]};
    }};
  const response=await directory(request("feedback&page=1"),{authenticate:auth(admin),
    owner:admin.id,service:()=>({from:()=>query})});
  assert.deepEqual(await response.json(),{total:26,pageSize:25,feedback:[{rating:4,comment:"useful",date:"day"}]});
});
test("activity serves four distinct totals and thirty ordered days across months",async()=>{
  const result = await (await report(summary)).json();
  assert.deepEqual([result.daily,result.weekly,result.fortnight,result.monthly],[3,5,6,7]);
  assert.equal(result.history.length,30);
  assert.deepEqual(result.history[0],{date:"2026-11-23",count:null});
  assert.deepEqual(result.history.at(-1),{date:result.today,count:3});
  assert.deepEqual(result.trend,result.history.slice(-14));
});
test("invalid periods, dates and malformed day records fail closed",async()=>{
  for(const invalid of [{fortnight:8},{fortnight:4},{history:summary.history.slice(1)},
    {history:summary.history.toReversed()},{history:[null,...summary.history.slice(1)]},{daily:2}]) {
    const result=await report({...summary,...invalid});
    assert.equal(result.status,503);
    assert.deepEqual(await result.json(),{});
  }
});
test("service failures are private and never turn into fake zero counts",async()=>{
  const deps={authenticate:auth(admin),owner:admin.id,service:()=>{throw Error("internal")}};
  for(const result of [await directory(request("activity"),deps),await report({...summary,weekly:0}),
    await participate(request(null,{...feedback,account:admin.id}),deps)]){
    assert.equal(result.status,503);
    assert.deepEqual(await result.json(),{});
  }
});

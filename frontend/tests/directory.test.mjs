import {test} from "node:test";
import assert from "node:assert/strict";
import {directory} from "../src/server/directory.js";

const user = { id: "owner", emailVerified:true, twoFactorEnabled:true };
const req = (query = "", site="same-origin") => new Request("https://example.org/api/directory"+query,
  {method:"POST",headers:{"X-SpendWise":"directory","Sec-Fetch-Site":site}});
const session = u => async()=>({data:{user:u}});
test("only a verified owner may call the user listing service", async()=>{
  let calls=0;
  for(const [owner,person,code] of [
    [null,user,403],["owner",null,401],["owner",{...user,emailVerified:false},403],
    ["owner",{...user,id:"other",role:"admin"},403]
  ]){
    const r=await directory(req("?owner=other"),{owner,authenticate:session(person),list:()=>calls++});
    assert.equal(r.status,code);
    assert.deepEqual(await r.json(),{});
    assert.match(r.headers.get("cache-control"),/no-store/);
  }
  assert.equal(calls,0);
});
test("permission check returns only a boolean and rejects cross-site requests",async()=>{
  const deps={owner:"owner",authenticate:session(user)};
  assert.deepEqual(await (await directory(req("?check=1"),deps)).json(),{allowed:true});
  assert.equal((await directory(req("","cross-site"),deps)).status,403);
  assert.equal((await directory(req("?page=-1"),deps)).status,400);
});
test("page access returns only the three approved fields",async()=>{
  const r=await directory(req("?page=1"),{owner:"owner",authenticate:session(user),
    list:async({limit,offset})=>{
      assert.equal(limit,25);
      assert.equal(offset,25);
      return {data:{total:26,users:[{name:"Sample",email:"sample@example.org",id:123,role:"admin",emailVerified:false}]}};
    }});
  assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{total:26,pageSize:25,users:[{name:"Sample",email:"sample@example.org",verified:false}]});
});
test("backend failures expose no details",async()=>{
  const r=await directory(req(),{owner:"owner",authenticate:session(user),list:()=>{throw Error("private") }});
  assert.equal(r.status,503);
  assert.deepEqual(await r.json(),{});
});

test("an unenrolled owner can set up MFA but cannot list users", async()=>{
  for(const flag of [undefined, null, false, "true"]) {
    const deps={owner:"owner",authenticate:session({...user,twoFactorEnabled:flag})};
    assert.deepEqual(await (await directory(req("?check=1"),deps)).json(),{allowed:false,enroll:true});
    assert.equal((await directory(req("?twoFactorEnabled=true"),deps)).status,403);
  }
  for(const who of [{...user,id:"student"}, {...user,emailVerified:false}]) {
    assert.deepEqual(await (await directory(req("?check=1"),{owner:"owner",authenticate:session(who)})).json(),{allowed:false});
  }
});

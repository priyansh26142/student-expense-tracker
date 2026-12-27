// Run as a standalone process. Intercept every fetch before importing either handler.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
process.env.AMPLIFY_BACKEND_URL='http://localhost:3001';
process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY='local';
process.env.SPENDWISE_OWNER_ID='owner';
delete process.env.AMPLIFY_BACKEND_BRANCH_ARN;
process.env.AWS_EC2_METADATA_DISABLED='true';
const calls=[];
globalThis.fetch=async(input,init)=>{
 const req=new Request(input,init),url=new URL(req.url);
 assert.equal(url.origin,'http://localhost:3001');
 const body=await req.text();
 const p=url.pathname;
 calls.push([req.method,p]);
 if(p==='/auth/get-session')return Response.json({user:{id:'owner',emailVerified:true,twoFactorEnabled:true},session:{id:'test',userId:'owner',expiresAt:'2030-01-01T00:00:00.000Z'}});
 if(!req.headers.has('authorization'))throw Error('expected signed service request');
 if(p==='/rest/rpc/record_activity'){
  assert.deepEqual(JSON.parse(body),{member_id:"owner"});
  return new Response(null,{status:204});
 }
 if(p==='/rest/product_feedback'&&req.method==='POST'){
   assert.equal(url.searchParams.get('on_conflict'),'account_id');
   return new Response(null,{status:201});
 }
 if(p==='/rest/product_feedback'&&req.method==='GET')return Response.json([],{headers:{'Content-Range':'*/0'}});
 if(p==='/rest/rpc/activity_summary')return Response.json({today:'2026-12-22',firstObserved:null,daily:0,weekly:0,fortnight:0,monthly:0,eligible:0,returned:0,history:Array.from({length:30},(_,i)=>({date:new Date(Date.UTC(2026,11,i-7)).toISOString().slice(0,10),count:null}))});
 throw Error('unexpected');
};
const api=async (key,query,body)=>{
 const {POST}=await import(pathToFileURL(resolve('src/pages/api/'+key+'.js')));
 let request=new Request('http://localhost:3001/api/'+key+query,{method:'POST',headers:{'X-SpendWise':key,'Content-Type':'application/json','cookie':'amplifygen3.session_token=fake-local-session'},body:body&&JSON.stringify({...body,account:'owner'})});
 const r=await POST({request});
 console.log(key,query,r.status,calls.splice(0));
 assert.equal(r.status,200);
}
await api("participation","",{type:'visit',optIn:true});
await api("participation","",{type:'feedback',rating:3,comment:'sample'});
await api("directory","?view=activity");
await api("directory","?view=feedback");

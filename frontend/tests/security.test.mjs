import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { finishEnrollment, takeResetLink } from "../src/security.js";

test("ordinary navigation is unchanged, reset tokens are removed from history", () => {
  const changes=[];
  const open=search=>takeResetLink({location:{search},history:{replaceState:(...args)=>changes.push(args)}});
  assert.equal(open("?category=Food"),null);
  assert.equal(changes.length,0);
  assert.deepEqual(open("?token=sample%2B123"),{token:"sample+123"});
  for (const search of ["?error=INVALID_TOKEN","?token=", "?token=one&token=two", "?error=x&token=one"])
    assert.equal(open(search).token,"");
  assert.equal(changes.length,5);
  for(const args of changes) assert.deepEqual(args,[null,"","/"]);
});

test("enrollment closes other sessions and never remembers a device",async()=>{
  const calls=[];
  const auth={
    async revokeOtherSessions(){ calls.push("close");return {data:{success:true}}; },
    twoFactor:{async verifyTotp(input){ calls.push(input);return {error:null}; }},
  };
  await finishEnrollment(auth,"123456");
  assert.deepEqual(calls,["close",{code:"123456",trustDevice:false}]);
  auth.revokeOtherSessions=async()=>({error:new Error()});
  await assert.rejects(finishEnrollment(auth,"123456"));
  assert.equal(calls.length,2);
});

test("both environments support authenticators and production keeps email verification",async()=>{
  const config=JSON.parse(await readFile(new URL("../amplify.jsonc",import.meta.url),"utf8"));
  const auth=config.env.preview.backend?.auth??config.backend.auth;
  assert.equal(auth.plugins.twoFactor.enabled,true);
  assert.equal(config.env.production.backend.auth.plugins.twoFactor.enabled,true);
  assert.equal(config.deploy.output_directory,".amplify");
  assert.equal(config.env.production.backend.auth.emailAndPassword.requireEmailVerification,true);
});

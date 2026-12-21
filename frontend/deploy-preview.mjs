// Only publish the currently configured preview branch. The repository's
// Amplify build settings still point to dist rather than Astro's .amplify.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import process from "node:process";

const app = "spendwise-expense-tracker";
const flags = ["--app", app, "--env", "preview", "--region", "ap-south-1", "--no-cli-pager"];
const get = (...args) => JSON.parse(execFileSync("aws", ["amplifygen3", ...args, ...flags, "--output", "json"], {encoding:"utf8"}));
const deployment = get("deployment", "get");
const backend = deployment.Branch?.Backend;
const publishable = deployment.EnvironmentVariables?.find(v=>v.Key === "AMPLIFY_BACKEND_PUBLISHABLE_KEY")?.Value;
if (deployment.AppName !== app || deployment.EnvironmentName !== "preview" ||
    !deployment.Branch.BranchArn.includes("/environment/preview/branch/") ||
    backend?.Url !== "https://source-upload-9ce791--spendwise-expense-tracker.backend.amplify.app" || !publishable) {
  throw Error("Check the SpendWise preview branch before deploying.");
}
const run = (cmd,args,env=process.env) => execFileSync(cmd,args,{stdio:"inherit",env});
for(const script of ["test","lint","build"]) {
  run(process.execPath,[process.env.npm_execpath,"run",script],{
    ...process.env, AMPLIFY_BACKEND_URL:backend.Url,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY:publishable,
  });
}
if(!existsSync(".amplify/deployment-manifest.json")) throw Error("Missing Astro deployment manifest");
run("aws",["amplifygen3","deploy",...flags,"--prebuilt",".amplify"]);
const result=get("deployment","get");
if(result.Status !== "SUCCEEDED" || !JSON.parse(result.Backend.Auth).plugins?.twoFactor?.enabled)
  throw Error("Check the deployment status and preview MFA configuration.");

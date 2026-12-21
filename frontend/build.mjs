import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import process from "node:process";

// The 1.0.1 adapter traces from C:\ on Windows, including swapfile.sys.
// Scope both the NFT base and relative result resolution to this standalone
// app. The hook is local to this build process and never rewrites node_modules.
if (process.platform === "win32" && process.env.SPENDWISE_BUILD_CHILD === "1") {
  registerHooks({
    load(url, context, nextLoad) {
      const result = nextLoad(url, context);
      if (!url.endsWith("/@aws-amplifygen3/adapter-astro/dist/adapter/compute_generator.js")) return result;
      const code = String(result.source);
      const drive = "path.parse(this.appRoot).root";
      if (code.split(drive).length !== 3) throw Error("Recheck the Windows trace workaround after the Astro adapter upgrade.");
      return { ...result, source: code.replaceAll(drive, "this.appRoot") };
    },
  });
} else {
  const args = process.platform === "win32" ? ["--import", import.meta.url] : [];
  const cli = fileURLToPath(new URL("./node_modules/astro/bin/astro.mjs", import.meta.url));
  const run = spawnSync(process.execPath, [...args, cli, "build", ...process.argv.slice(2)], {
    stdio: "inherit", env: {...process.env, SPENDWISE_BUILD_CHILD: "1"},
  });
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
}

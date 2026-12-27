import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const asset = file => readFileSync(new URL("../public/" + file, import.meta.url));
const origin = "https://preview.example.org";

test("Install identity, launch URL, Apple icon and Android icon sizes", () => {
  const manifest = JSON.parse(asset("manifest.json"));
  assert.equal(manifest.display, "standalone");
  for (const field of ["id", "start_url", "scope"]) assert.equal(manifest[field], "/");
  const png = (path, px) => {
    const data = asset(path);
    assert.equal(data.toString("ascii", 1, 4), "PNG");
    assert.equal(data.readUInt32BE(16), px);
    assert.equal(data.readUInt32BE(20), px);
  };
  for (const [purpose, px] of [["any", 192], ["any", 512], ["maskable", 512]]) {
    const icon = manifest.icons.find(i => i.purpose === purpose && i.sizes === px+"x"+px);
    assert.equal(icon.type, "image/png");
    png(icon.src, px);
  }
  png("apple-touch-icon.png", 180);
});

function worker(fetch) {
  const handlers = {};
  const self = { location:{origin}, addEventListener:(name, fn) => handlers[name] = fn };
  runInNewContext(asset("sw.js").toString(), {self, fetch, Response});
  return (path, method = "GET", mode = "navigate") => {
    let result;
    handlers.fetch({request:{url:new URL(path, origin).href,method,mode},respondWith:r => result = r});
    return result;
  };
}

test("API calls, auth links, downloads and non-navigation requests bypass the worker", () => {
  const serve = worker(assert.fail);
  for (const path of ["/?token=sample", "/api/directory", "/api/participation", "/sw.js",
    "/auth/callback", "/report.csv", "https://backend.example.org/"]) {
    assert.equal(serve(path), undefined);
  }
  assert.equal(serve("/", "POST"), undefined);
  assert.equal(serve("/", "GET", "cors"), undefined);
});

test("Launch preserves network responses including errors, offline returns only a no-store notice", async () => {
  for (const status of [200,401,403,500]) {
    const live = new Response("original", {status});
    const serve = worker(async (request, options) => {
      assert.equal(request.url, origin + "/");
      assert.equal(options.cache, "no-store");
      return live;
    });
    assert.equal(await serve("/"), live);
  }
  const offline = await worker(async () => { throw Error("network"); })("/");
  assert.equal(offline.status, 503);
  assert.equal(offline.headers.get("cache-control"), "no-store");
  const html = await offline.text();
  assert.match(html,/Try again/);
  assert.doesNotMatch(html,/<script|<form|<input|https?:/i);
});

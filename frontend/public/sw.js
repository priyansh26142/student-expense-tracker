// Only handle clean app launches. Never cache requests, sessions or API responses.
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate" ||
      request.url !== self.location.origin + "/") return;

  // Amplify gives the public HTML a cache lifetime. A cached shell on a cold
  // launch could mask an outage and leave the user at a failed session check.
  event.respondWith(fetch(request, { cache: "no-store" }).catch(() => new Response(offline, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
    }
  })));
});

const offline = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#123f35"><title>SpendWise | Offline</title>
<style>
body{margin:0;display:grid;place-items:center;min-height:100vh;min-height:100svh;background:#f2f5f2;color:#16382f;font:16px system-ui,sans-serif}
main{max-width:21rem;margin:1rem;padding:2rem;background:white;border-radius:22px;box-shadow:0 12px 50px #16382f10}
b{display:flex;align-items:center;gap:.6rem;font-size:1.2rem}
h1{font-size:1.65rem;letter-spacing:-.04em;margin:1.6rem 0 .6rem}
p{margin:0;color:#526861;line-height:1.6}
a{display:block;text-align:center;background:#17483d;color:white;padding:.85rem;text-decoration:none;border-radius:10px;font-weight:600;margin-top:1.6rem}
</style></head><body><main>
<b><svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#17483d"/><path d="M9 27V15l7 12 5-14 5 14 5-14" stroke="#cafa82" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>SpendWise</b>
<h1>You're offline</h1><p>Reconnect to the internet to sign in, view your budget or save expenses.</p>
<a href="/">Try again</a></main></body></html>`;

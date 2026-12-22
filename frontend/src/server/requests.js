export function reply(status, body = {}) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Vary": "Cookie",
    },
  });
}

export function permitted(request, intent) {
  const site = request.headers.get("Sec-Fetch-Site");
  return request.method === "POST" && request.headers.get("X-SpendWise") === intent
    && (site === null || site === "same-origin");
}

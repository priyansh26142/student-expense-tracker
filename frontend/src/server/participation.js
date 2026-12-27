import { permitted, reply } from "./requests.js";

// A shared browser may switch accounts in another tab. The expected ID only
// guards against stale forms. Never use it to address a row.
export async function participate(request, { authenticate, service }) {
  if (!permitted(request, "participation")) return reply(403);
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return reply(415);
  if (Number(request.headers.get("Content-Length")) > 4096) return reply(413);
  try {
    const { data, error } = await authenticate();
    const id = data?.user?.id;
    if (error || !id) return reply(401);
    const body = await request.json().catch(() => null);
    if (!body || body.account !== id) return reply(403);
    if (body.type === "visit" && body.optIn === true) {
      const result = await service().rpc("record_activity", { member_id: id });
      return reply(result.error ? 503 : 200);
    }
    const { rating, comment } = body;
    if (body.type !== "feedback" || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        typeof comment !== "string" || comment.length > 500 || comment.includes("\u0000")) return reply(400);
    const result = await service().from("product_feedback").upsert({
      account_id: id, rating, comment: comment.trim(), submitted_at: new Date().toISOString(),
    }, { onConflict: "account_id" });
    return reply(result.error ? 503 : 200);
  } catch {
    return reply(503);
  }
}

const count = n => Number.isSafeInteger(n) && n >= 0;
const day = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const shift = (date,n) => new Date(Date.parse(date) + n*86400000).toISOString().slice(0,10);

export async function activityReport(db) {
  const { data, error } = await db.rpc("activity_summary");
  if (error || !data) return reply(503);
  const { today, firstObserved, daily, weekly, fortnight, monthly, eligible, returned, history } = data;
  if (!day(today) || !Number.isFinite(Date.parse(today)) || (firstObserved !== null && !day(firstObserved)) ||
      ![daily, weekly, fortnight, monthly, eligible, returned].every(count) ||
      daily > weekly || weekly > fortnight || fortnight > monthly || returned > eligible ||
      !Array.isArray(history) || history.length !== 30 ||
      !history.every((p,i) => p?.date === shift(today,i-29) &&
        (p.count === null || count(p.count))) || (history.at(-1).count ?? 0) !== daily) return reply(503);
  const points = history.map(({ date, count }) => ({ date, count }));
  const ready = !!firstObserved && firstObserved <= shift(today,-14);
  return reply(200, { today, daily, weekly, fortnight, monthly,
    history: points, trend: points.slice(-14),
    retention: {
      ready, eligible: ready ? eligible : null, returned: ready ? returned : null,
      percent: ready && eligible ? Math.round(1000 * returned / eligible) / 10 : null,
      from: shift(today,-14), through: shift(today,-8),
      followFrom: shift(today,-7), followThrough: shift(today,-1),
    },
  });
}

export async function feedbackPage(db, page, pageSize) {
  const start = page * pageSize;
  const result = await db.from("product_feedback")
    .select("rating,comment,submitted_at", { count: "exact" })
    .order("submitted_at", { ascending:false }).order("account_id", { ascending:true })
    .range(start, start + pageSize - 1);
  if (result.error || !Array.isArray(result.data) || !count(result.count)) return reply(503);
  const feedback = result.data.map(({ rating, comment, submitted_at }) =>
    ({ rating, comment, date: submitted_at }));
  return reply(200, { feedback, total: result.count, pageSize });
}

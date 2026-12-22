import { permitted, reply } from "./requests.js";
import { activityReport, feedbackPage } from "./participation.js";

const pageSize = 25;

// Revalidate every request, including page changes. No identity comes from the form.
export async function directory(request, { owner, authenticate, list, service }) {
  if (!permitted(request, "directory")) return reply(403);
  try {
    if (!owner) return reply(403);
    const { data, error } = await authenticate();
    const user = data?.user;
    if (error || !user?.id) return reply(401);
    const verifiedOwner = user.id === owner && user.emailVerified === true;
    // Only the managed auth service can assert enrollment. Never trust a client flag.
    const allowed = verifiedOwner && user.twoFactorEnabled === true;
    const params = new URL(request.url).searchParams;
    if (params.get("check") === "1") return reply(200, verifiedOwner && !allowed ? {allowed:false, enroll:true} : {allowed});
    if (!allowed) return reply(403);
    const page = params.get("page") ?? "0";
    if (!/^(0|[1-9][0-9]{0,6})$/.test(page)) return reply(400);
    const view = params.get("view") ?? "users";
    if (view === "activity") return await activityReport(service());
    if (view === "feedback") return await feedbackPage(service(), Number(page), pageSize);
    if (view !== "users") return reply(400);
    const result = await list({
      limit: pageSize,
      offset: Number(page) * pageSize,
      sortBy: "email",
      sortDirection: "asc",
    });
    if (result.error || !Array.isArray(result.data?.users) ||
        !Number.isSafeInteger(result.data.total)) return reply(503);
    const users = result.data.users.map(({ name, email, emailVerified }) => ({
      name: typeof name === "string" ? name : "",
      email: typeof email === "string" ? email : "",
      verified: emailVerified === true,
    }));
    return reply(200, { users, total: result.data.total, pageSize });
  } catch {
    return reply(503);
  }
}

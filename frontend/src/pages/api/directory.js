import process from "node:process";
import { createServerAuth, createServerAdmin } from "@aws-amplifygen3/auth-js/server";
import { directory } from "../../server/directory.js";

export const prerender = false;
export function POST({ request }) {
  const baseUrl = process.env.AMPLIFY_BACKEND_URL + "/auth";
  return directory(request, {
    owner: process.env.SPENDWISE_OWNER_ID?.trim(),
    authenticate: () => createServerAuth({
      baseUrl,
      publishableKey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
      headers: request.headers,
    }).getUser(),
    list: options => createServerAdmin({ baseUrl }).listUsers(options),
  });
}

import process from "node:process";
import { createServerAdmin } from "@aws-amplifygen3/auth-js/server";
import { directory } from "../../server/directory.js";
import { backend } from "../../server/backend.js";

export const prerender = false;
export function POST({ request }) {
  return directory(request, {
    ...backend(request),
    list: options => createServerAdmin({ baseUrl: process.env.AMPLIFY_BACKEND_URL + "/auth" }).listUsers(options),
  });
}

import process from "node:process";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

// SigV4 uses the environment role. Construct only after checking the session.
export function backend(request) {
  return {
    owner: process.env.SPENDWISE_OWNER_ID?.trim(),
    authenticate: () => createServerAuth({
      baseUrl: process.env.AMPLIFY_BACKEND_URL + "/auth",
      publishableKey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
      headers: request.headers,
    }).getUser(),
    service: () => createClientFromEnv({ awsCredentialsProvider: fromNodeProviderChain() }),
  };
}

// One-time links must never remain in browser history or the address bar.
export function takeResetLink(browser) {
  const params = new URLSearchParams(browser.location.search);
  if (!params.has("token") && !params.has("error")) return null;
  browser.history.replaceState(null, "", "/");
  const token = params.getAll("token");
  return { token: !params.has("error") && token.length === 1 ? token[0] : "" };
}

export async function finishEnrollment(auth, code) {
  // An existing session signed in before enrollment must not gain access.
  const revoked = await auth.revokeOtherSessions();
  if (revoked.error || !revoked.data?.success) throw Error("Could not close other sessions");
  const result = await auth.twoFactor.verifyTotp({ code, trustDevice: false });
  if (result.error) throw result.error;
}

import { finishEnrollment } from "./security.js";
import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

export default function Enroll({ auth, close }) {
  const ref = useRef(null);
  const [setup, setSetup] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setError("");
    try {
      if (!setup) {
        const {data, error} = await auth.twoFactor.enable({password: fields.get("password"), issuer:"SpendWise"});
        if (error || !data?.totpURI?.startsWith("otpauth://totp/") || !data.backupCodes?.length) throw Error();
        form.reset();
        setSetup(data);
      } else {
        await finishEnrollment(auth, fields.get("code"));
        setSetup(null);
        window.location.replace("/");
      }
    } catch {
      setError(setup ? "Code not accepted. Check the SpendWise entry and try a fresh code." : "Could not start setup. Check your current password and try again.");
    } finally {
      setBusy(false);
    }
  }
  return <dialog className="users enroll" ref={ref} aria-labelledby="setup-heading" onCancel={close}>
    <div className="line"><h2 id="setup-heading">Protect admin access</h2>
      <button className="light" disabled={busy} onClick={close}>Close</button>
    </div>
    <form onSubmit={submit}>
      {!setup ? <>
        <p>Set up a separate SpendWise authenticator before opening the user directory. Keep your AWS authenticator entry. Verification signs you out of other SpendWise sessions.</p>
        <label>SpendWise password<input type="password" name="password" required autoComplete="current-password" /></label>
      </> : <>
        <p>Scan this QR code with your authenticator app. Keep the code and backup codes private.</p>
        <QRCodeSVG value={setup.totpURI} size={184} marginSize={4} title="SpendWise authenticator setup" />
        <details><summary>Enter the setup key manually</summary><code>{new URL(setup.totpURI).searchParams.get("secret")}</code></details>
        <p>Save these one-time backup codes somewhere safe. Use one if you lose your phone.</p>
        <div className="backup-list">{setup.backupCodes.map(code=><code key={code}>{code}</code>)}</div>
        <label className="saved"><input type="checkbox" required/> I saved my backup codes</label>
        <label>Six-digit code<input name="code" required pattern="[0-9]{6}" maxLength={6} inputMode="numeric" autoComplete="one-time-code"/></label>
      </>}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? "Please wait…" : setup ? "Verify and enable MFA" : "Set up authenticator"}</button>
    </form>
  </dialog>;
}

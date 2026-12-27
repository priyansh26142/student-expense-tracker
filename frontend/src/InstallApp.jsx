import { useRef, useState, useSyncExternalStore } from "react";
import "./InstallApp.css";

const standalone = window.matchMedia("(display-mode: standalone)");
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const android = /Android/.test(navigator.userAgent);

// Keep the one-use prompt across login and dashboard transitions.
let pending;
let installed = false;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  pending = event;
});
window.addEventListener("appinstalled", () => {
  installed = true;
  pending = undefined;
});

function subscribe(callback) {
  const events = ["appinstalled", "online", "offline", "pageshow"];
  events.forEach(name => window.addEventListener(name, callback));
  standalone.addEventListener("change", callback);
  return () => {
    events.forEach(name => window.removeEventListener(name, callback));
    standalone.removeEventListener("change", callback);
  };
}

const online = () => navigator.onLine;
const inApp = () => installed || standalone.matches || navigator.standalone === true;

export function ConnectionNotice() {
  const connected = useSyncExternalStore(subscribe, online);
  return connected ? null : (
    <div className="connection-notice" role="status">
      You’re offline. Reconnect before saving changes. Nothing is queued.
    </div>
  );
}

export function InstallApp() {
  const guide = useRef(null);
  const [busy, setBusy] = useState(false);
  const hidden = useSyncExternalStore(subscribe, inApp);
  if (hidden) return null;

  async function install() {
    if (pending) {
      const prompt = pending;
      pending = undefined;
      setBusy(true);
      try {
        await prompt.prompt();
        await prompt.userChoice;
        return;
      } catch {
        // The browser may have expired the prompt. Show manual steps instead.
      } finally {
        setBusy(false);
      }
    }
    guide.current?.showModal();
  }

  return (
    <div className="install-app">
      <button type="button" className="install-action" disabled={busy} onClick={install}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
        </svg>
        Install SpendWise
      </button>
      <dialog ref={guide} aria-labelledby="install-title">
        <img width="48" height="48" src="/favicon.svg" alt="" />
        <h2 id="install-title">{apple || android ? "Add to your Home Screen" : "Install SpendWise"}</h2>
        {apple ? (
          <ol>
            <li>Open this page in <strong>Safari</strong> and tap <strong>Share</strong>.</li>
            <li>Choose <strong>Add to Home Screen</strong>.</li>
            <li>Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.</li>
          </ol>
        ) : android ? (
          <ol>
            <li>Open this page in <strong>Chrome</strong> and tap the <strong>⋮</strong> menu.</li>
            <li>Choose <strong>Install app</strong>, <strong>Install and create shortcut</strong> or <strong>Add to Home screen</strong>.</li>
            <li>Choose <strong>Install</strong> if available and confirm.</li>
          </ol>
        ) : (
          <p>Open this page in Chrome or Edge and use the install icon in the address bar if available. On a phone, open this page in Android Chrome or iPhone Safari.</p>
        )}
        <p className="install-note">SpendWise needs an internet connection to load and save your data.</p>
        <button type="button" onClick={() => guide.current.close()}>Got it</button>
      </dialog>
    </div>
  );
}

import { takeResetLink } from "./security.js";
import { useEffect, useState } from "react";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import {
  categories,
  cents,
  expenseFields,
  listExpenses,
  money,
  summary,
  today,
  validate,
} from "./expenses";
import "./App.css";
import Admin from "./Admin.jsx";
import Participation from "./Participation.jsx";
import Analytics from "./Analytics.jsx";
import { InstallApp } from "./InstallApp.jsx";

// Capture the one-use reset link before the SDK reads the URL. Drop it from history.
let recovery = takeResetLink(window);
const url = import.meta.env.AMPLIFY_BACKEND_URL;
const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
const client =
  url && key
    ? createClient(url, key, { auth: { sessionStore: "cookie" } })
    : null;
const fullDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const emptyForm = () => ({
  amount: "",
  category: "Food",
  description: "",
  expense_date: today(),
});

function Brand() {
  return (
    <div className="brand">
      <img width="37" height="37" src="/favicon.svg" alt="" />
      SpendWise
    </div>
  );
}

function clearRecovery() { recovery = null; }
function Login({ onLogin, recovery }) {
  const [mode, setMode] = useState(recovery ? (recovery.token ? "reset" : "invalid") : "login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const signup = mode === "signup";
  const challenge = mode === "totp" || mode === "backup";
  const titles = {
    login: ["Welcome back", "Sign in to view your expenses.", "Sign in"],
    signup: ["Create your account", "Start tracking your spending.", "Create account"],
    forgot: ["Forgot your password?", "Enter the email you use for SpendWise.", "Send reset link"],
    sent: ["Check your inbox", "If this address has an account, look for a reset link in your inbox or spam folder. The link expires in an hour."],
    reset: ["Choose a password", "Use a new password with at least 8 characters.", "Reset password"],
    done: ["Password updated", "Sign in with your new password. Your existing authenticator still applies."],
    invalid: ["Link unavailable", "The reset link is invalid or has expired. Request a new one."],
    totp: ["Verify your sign-in", "Enter the six-digit code for SpendWise from your authenticator app.", "Verify code"],
    backup: ["Use a backup code", "Enter one unused SpendWise recovery code.", "Verify backup code"],
  };
  const [title, subtitle, action] = titles[mode];
  function show(next) {
    if (recovery) clearRecovery();
    setMessage("");
    setMode(next);
  }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const email = fields.get("email")?.trim();
    const password = fields.get("password");
    const name = fields.get("name")?.trim();
    if (signup && !name) return setMessage("Enter your name.");
    if (mode === "reset" && fields.get("repeat") !== password)
      return setMessage("The two passwords must match.");
    setBusy(true);
    setMessage("");
    try {
      const auth = client.auth;
      if (mode === "forgot") {
        const { error } = await auth.requestPasswordReset({email, redirectTo: window.location.origin + "/"});
        if (error) throw error;
        return show("sent");
      }
      if (mode === "reset") {
        const { error } = await auth.resetPassword({token: recovery.token, newPassword: password});
        if (error) throw error;
        return show("done");
      }
      let response;
      if (challenge) {
        const input = { code: fields.get("code").trim(), trustDevice: false };
        response = mode === "backup"
          ? await auth.twoFactor.verifyBackupCode(input)
          : await auth.twoFactor.verifyTotp(input);
      } else {
        response = signup
          ? await auth.signUp.email({email, password, name, callbackURL: window.location.origin + "/"})
          : await auth.signIn.email({email, password});
      }
      const { data, error } = response;
      if (error) throw error;
      if (data?.twoFactorRedirect) return show("totp");
      if (data?.session?.user) return onLogin(data.session.user);
      if (signup) {
        show("login");
        setMessage("Check your inbox and spam folder for the SpendWise verification link. Open it before signing in.");
      } else setMessage("Sign in again to start a new session.");
    } catch (e) {
      if (mode === "reset" && /INVALID_TOKEN|TOKEN_EXPIRED|INVALID_RESET_TOKEN/.test(e.code || "")) return show("invalid");
      if (e.status === 429) return setMessage("Too many attempts. Please wait and try again.");
      if (challenge) return setMessage("Code not accepted. Try a fresh code or sign in again.");
      if (mode === "reset") return setMessage("Could not reset the password. Check the password or request a new link.");
      if (mode === "forgot") return setMessage("Unable to request a link right now. Please try again later.");
      const reasons = {
        INVALID_EMAIL_OR_PASSWORD: "Incorrect email or password.",
        USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "This email is registered. Try signing in.",
        PASSWORD_TOO_SHORT: "Use at least 8 characters.",
        INVALID_EMAIL: "Enter a valid email address.",
        EMAIL_NOT_VERIFIED: "Open the verification link in your inbox before signing in.",
      };
      setMessage(reasons[e.code] || (e.status === 401 ? "Incorrect email or password." : "Could not complete the request. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="intro">
        <Brand />
        <div>
          <small>Student expense tracker</small>
          <h1>
            Know where your
            <br />
            <em>money goes.</em>
          </h1>
          <p>
            Keep track of every rupee, from campus lunches to your ride home.
          </p>
        </div>
        <svg className="art" viewBox="0 0 400 190" aria-hidden="true">
          <circle cx="197" cy="134" r="130" fill="#23584c" />
          <g transform="rotate(12 248 92)">
            <path
              d="M183 17H320V181L308 173L296 181L284 173L272 181L260 173L248 181L236 173L224 181L212 173L200 181L183 173Z"
              fill="#fff8df"
            />
            <path
              stroke="#98aea1"
              strokeWidth="6"
              d="M202 43H256M202 67H300M202 81H300M202 95H277M250 146H302"
            />
          </g>
          <g transform="rotate(-10 157 124)">
            <rect
              x="56"
              y="61"
              width="197"
              height="122"
              rx="17"
              fill="#cafa82"
            />
            <rect x="76" y="81" width="34" height="25" rx="6" fill="#17483d" />
            <path
              stroke="#17483d"
              strokeWidth="6"
              d="M78 158H136M144 158H162"
            />
            <circle cx="211" cy="96" r="13" fill="#417355" />
            <circle cx="224" cy="96" r="13" fill="#17483d" />
          </g>
          <circle
            cx="284"
            cy="141"
            r="39"
            fill="#ffbd65"
            stroke="#17483d"
            strokeWidth="4"
          />
          <text
            x="284"
            y="156"
            fontSize="44"
            textAnchor="middle"
            fill="#17483d"
          >
            ₹
          </text>
          <path
            fill="#cafa82"
            d="M88 12l6 16 16 6-16 6-6 16-6-16-16-6 16-6zM360 68l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"
          />
        </svg>
      </section>
      <section className="auth">
        <h2>{title}</h2>
        <p role="status">{subtitle}</p>
        {action && <form key={mode} onSubmit={submit}>
          {signup && <label>Name<input required name="name" autoComplete="name" maxLength="60" /></label>}
          {(signup || mode === "login" || mode === "forgot") &&
            <label>Email address<input required type="email" name="email" placeholder="you@example.com" autoComplete="email" /></label>}
          {(signup || mode === "login" || mode === "reset") &&
            <label>{mode === "reset" ? "New password" : "Password"}
              <input required name="password" type="password" minLength={mode === "login" ? 1 : 8}
                maxLength="128" placeholder={mode === "login" ? "Enter your password" : "At least 8 characters"}
                autoComplete={mode === "login" ? "current-password" : "new-password"} />
            </label>}
          {mode === "reset" && <label>Confirm password<input required type="password" name="repeat" autoComplete="new-password" maxLength="128"/></label>}
          {challenge && <label>{mode === "totp" ? "Authenticator code" : "Backup code"}
            <input name="code" required autoComplete="one-time-code" inputMode={mode === "totp" ? "numeric" : "text"}
              pattern={mode === "totp" ? "[0-9]{6}" : undefined} maxLength={mode === "totp" ? 6 : 100} />
          </label>}
          {message && <div role="alert">{message}</div>}
          <button disabled={busy}>{busy ? "Please wait…" : action}</button>
        </form>}
        {mode === "login" && <button className="link" disabled={busy} onClick={()=>show("forgot")}>Forgot password?</button>}
        {challenge && <button className="link" disabled={busy} onClick={()=>show(mode === "totp" ? "backup" : "totp")}>
          {mode === "totp" ? "Use a backup code" : "Use authenticator instead"}</button>}
        {(mode === "invalid" || mode === "reset" || mode === "sent") &&
          <button className="link" disabled={busy} onClick={()=>show("forgot")}>Request a new link</button>}
        <p className="auth-switch">{signup ? "Already registered? " : mode === "login" ? "New to SpendWise? " : ""}
          <button className="link" disabled={busy} onClick={()=>show(mode === "login" ? "signup" : "login")}>
            {mode === "login" ? "Create account" : "Back to sign in"}
          </button>
        </p>
        {mode === "login" && <InstallApp />}
      </section>

    </main>
  );
}

function Dashboard({ user, onLogout }) {
  const [analytics, setAnalytics] = useState(false);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("");
  const [limit, setLimit] = useState(10);
  const visible = rows.filter((row) => !filter || row.category === filter);
  const { total, ranked } = summary(rows);

  useEffect(() => {
    let active = true;
    listExpenses(client)
      .then((data) => {
        if (active) {
          setRows(data);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Could not load your expenses. Please reload.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function reset() {
    setForm(emptyForm());
    setEdit(null);
    setError("");
  }
  async function change(query) {
    setBusy(true);
    setError("");
    try {
      const { data, error } = await query.select("id");
      if (error || data?.length !== 1)
        throw error || new Error("Missing expense");
      reset();
      setFilter("");
      setLimit(10);
      setLoaded(false);
      setRows(await listExpenses(client));
      setLoaded(true);
    } catch {
      setError(
        "Could not confirm the latest expenses. Reload to check before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  function save(event) {
    event.preventDefault();
    const problem = validate(form);
    if (problem) return setError(problem);
    const expense = expenseFields(form);
    const table = client.from("expenses");
    change(
      edit === null
        ? table.insert(expense)
        : table.update(expense).eq("id", edit),
    );
  }
  async function signOut() {
    setBusy(true);
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      onLogout();
    } catch {
      setError("Sign out failed. Check your connection and retry.");
    } finally {
      setBusy(false);
    }
  }
  function field(name) {
    return {
      value: form[name],
      required: true,
      onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    };
  }
  return (
    <>
      <header>
        <Brand />
        <div className="account">
          <span>{user.email}</span>
          <Admin auth={client.auth} disabled={busy} />
          <button className="light" disabled={busy} onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>
      <main className="dashboard">
        <div className="dashboard-heading">
          <div>
            <small>Student dashboard</small>
            <h1>{analytics ? "Spending analytics" : "Spending overview"}</h1>
          </div>
          <nav className="view-tabs" aria-label="Dashboard view">
            <button aria-pressed={!analytics} onClick={() => setAnalytics(false)}>Overview</button>
            <button disabled={!loaded || busy} aria-pressed={analytics} onClick={() => setAnalytics(true)}>
              <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M4 16v-5m6 5V4m6 12V8"/>
              </svg>
              Analytics
            </button>
          </nav>
        </div>
        {analytics ? <Analytics rows={rows} client={client} /> : <>
        <section className="stats">
          <article>
            Total spent<strong>{loaded ? money(total) : "—"}</strong>
          </article>
          <article>
            Expenses<strong>{loaded ? rows.length : "—"}</strong>
          </article>
          <article>
            Top category<strong>{loaded ? ranked[0]?.[0] || "—" : "—"}</strong>
          </article>
        </section>
        {error && (
          <div role="alert">
            {error}{" "}
            <button className="link" onClick={() => location.reload()}>
              Reload
            </button>
          </div>
        )}
        <div className="columns">
          <section className="panel" id="editor">
            <h2>{edit === null ? "Add expense" : "Edit expense"}</h2>
            <form onSubmit={save}>
              <label>
                Amount (₹)
                <input
                  type="number"
                  min="0.01"
                  max="99999999.99"
                  step="0.01"
                  placeholder="0.00"
                  {...field("amount")}
                />
              </label>
              <label>
                Description
                <input
                  placeholder="e.g. Lunch at college"
                  maxLength="120"
                  {...field("description")}
                />
              </label>
              <label>
                Category
                <select {...field("category")}>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Date
                <input type="date" max={today()} {...field("expense_date")} />
              </label>
              <button disabled={busy || !loaded}>
                {edit === null ? "Add expense" : "Save changes"}
              </button>
              {edit !== null && (
                <button
                  type="button"
                  className="light"
                  disabled={busy}
                  onClick={reset}
                >
                  Cancel
                </button>
              )}
            </form>
          </section>
          <section className="panel">
            <div className="line">
              <h2>Expenses</h2>
              <select
                aria-label="Filter expenses"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setLimit(10);
                }}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            {!loaded ? (
              <p>{busy ? "Loading expenses…" : "Expenses unavailable."}</p>
            ) : !visible.length ? (
              <p className="empty">
                {filter
                  ? "No expenses in this category."
                  : "Add your first expense to start tracking."}
              </p>
            ) : (
              visible.slice(0, limit).map((row) => (
                <article className="row" key={row.id}>
                  <div>
                    <strong>{row.description}</strong>
                    <p>
                      {row.category} ·{" "}
                      {fullDate.format(
                        new Date(row.expense_date + "T12:00:00"),
                      )}
                    </p>
                  </div>
                  <div className="actions">
                    <strong>{money(cents(row.amount))}</strong>
                    <div>
                      <button
                        className="link"
                        disabled={busy}
                        onClick={() => {
                          setEdit(row.id);
                          setForm({
                            ...expenseFields(row),
                            amount: String(row.amount),
                          });
                          setError("");
                          document.querySelector("#editor input").focus();
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className="link danger"
                        disabled={busy}
                        onClick={() => {
                          if (confirm("Delete “" + row.description + "”?"))
                            change(
                              client.from("expenses").delete().eq("id", row.id),
                            );
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
            {visible.length > limit && (
              <button className="light" onClick={() => setLimit(limit + 10)}>
                Show more
              </button>
            )}
          </section>
        </div>
        </>}
        <Participation key={user.id} account={user.id} />
        <InstallApp />
      </main>
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!client || recovery) return;
    let active = true;
    client.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (active) setUser(data.session?.user || null);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);
  if (!client)
    return (
      <p role="alert">
        Backend unavailable. Start the app with aws amplifygen3 local run or
        open the Amplify preview.
      </p>
    );
  if (failed)
    return (
      <p role="alert">
        Could not check your session.{" "}
        <button onClick={() => location.reload()}>Retry</button>
      </p>
    );
  if (user === undefined && !recovery) return <p className="empty">Checking sign-in…</p>;
  return user ? (
    <Dashboard user={user} onLogout={() => setUser(null)} />
  ) : (
    <Login recovery={recovery} onLogin={setUser} />
  );
}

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

function Login({ onLogin }) {
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = fields.get("email").trim();
    const password = fields.get("password");
    const name = fields.get("name")?.trim();
    if (signup && !name) return setMessage("Enter your name.");
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = signup
        ? await client.auth.signUp.email({
            email,
            password,
            name,
            callbackURL: window.location.origin + "/",
          })
        : await client.auth.signIn.email({ email, password });
      if (error) throw error;
      if (data.session?.user) onLogin(data.session.user);
      else {
        form.reset();
        setSignup(false);
        setMessage(
          "Check your inbox and spam folder for the SpendWise verification link. Open it before signing in. If you already verified your email, sign in below.",
        );
      }
    } catch (e) {
      const reasons = {
        INVALID_EMAIL_OR_PASSWORD: "Incorrect email or password.",
        USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
          "This email is registered. Try signing in.",
        PASSWORD_TOO_SHORT: "Use at least 8 characters.",
        INVALID_EMAIL: "Enter a valid email address.",
        EMAIL_NOT_VERIFIED:
          "Check your inbox and spam folder. Open the verification link before signing in.",
      };
      setMessage(
        e.status === 429
          ? "Too many attempts. Try again in a minute."
          : reasons[e.code] ||
              (e.status === 401
                ? "Incorrect email or password."
                : "Could not connect or complete the request. Please try again."),
      );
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
        <h2>{signup ? "Create your account" : "Welcome back"}</h2>
        <p>
          {signup
            ? "Start tracking your spending."
            : "Sign in to view your expenses."}
        </p>
        <form onSubmit={submit}>
          {signup && (
            <label>
              Name
              <input required name="name" autoComplete="name" maxLength="60" />
            </label>
          )}
          <label>
            Email address
            <input
              required
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>
          <label>
            Password
            <input
              required
              name="password"
              type="password"
              minLength={signup ? 8 : 1}
              maxLength="128"
              placeholder={
                signup ? "At least 8 characters" : "Enter your password"
              }
              autoComplete={signup ? "new-password" : "current-password"}
            />
          </label>
          {message && <div role="alert">{message}</div>}
          <button disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
          </button>
        </form>
        <p>
          {signup ? "Already registered?" : "New to SpendWise?"}{" "}
          <button
            className="link"
            disabled={busy}
            onClick={() => {
              setSignup(!signup);
              setMessage("");
            }}
          >
            {signup ? "Sign in" : "Create account"}
          </button>
        </p>
      </section>
    </main>
  );
}

function Dashboard({ user, onLogout }) {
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
          <Admin disabled={busy} />
          <button className="light" disabled={busy} onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>
      <main className="dashboard">
        <small>Student dashboard</small>
        <h1>Spending overview</h1>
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
      </main>
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!client) return;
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
  if (user === undefined) return <p className="empty">Checking sign-in…</p>;
  return user ? (
    <Dashboard user={user} onLogout={() => setUser(null)} />
  ) : (
    <Login onLogin={setUser} />
  );
}

import {useEffect, useState} from "react";
import "./Participation.css";

function preference(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

async function send(data) {
  const response = await fetch("/api/participation", {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: {"Content-Type":"application/json", "X-SpendWise":"participation"},
    body: JSON.stringify(data), signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Unavailable");
}

function useVisits(account, key, enabled) {
  useEffect(()=>{
    if (!enabled) return;
    let lastDay, retryAfter = 0;
    function visit() {
      if (document.hidden || Date.now() < retryAfter) return;
      // Recheck other tabs' privacy choices. The server alone sets the recorded date.
      if (preference(key) !== "yes") return;
      const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0,10);
      if (lastDay === day) return;
      lastDay = day;
      send({type:"visit", account, optIn:true}).catch(()=>{
        lastDay = undefined;
        retryAfter = Date.now() + 60000;
      });
    }
    visit();
    const events = ["visibilitychange","pointerdown","keydown"];
    for (const name of events) document.addEventListener(name,visit);
    return ()=>{for (const name of events) document.removeEventListener(name,visit)};
  },[account,key,enabled]);
}

export default function Participation({account}) {
  const key = "spendwise:share-visits:" + account;
  const [choice, setChoice] = useState(()=>preference(key));
  const [warning, setWarning] = useState(false);
  const [status, setStatus] = useState("");
  useVisits(account, key, choice === "yes");
  useEffect(()=>{
    const sync = event => { if (!event.key || event.key === key) setChoice(preference(key)); };
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[key]);
  function choose(value) {
    try {
      localStorage.setItem(key,value);
      setChoice(value);
      setWarning(false);
    } catch {
      setChoice("no");
      setWarning(true);
    }
  }
  async function submit(event) {
    event.preventDefault();
    if (status === "sending") return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setStatus("sending");
    try {
      await send({ type:"feedback", account, rating:Number(fields.get("rating")), comment:fields.get("comment") });
      form.reset();
      setStatus("sent");
    } catch { setStatus("failed"); }
  }
  return <section className="participation" aria-label="Feedback and privacy">
    {!choice && <div className="participation-choice">
      <p>Help improve SpendWise? Share your account ID and visit dates for activity counts.
        Sharing is optional and off by default.</p>
      <button className="light" onClick={()=>choose("yes")}>Allow on this browser</button>
      <button className="link" onClick={()=>choose("no")}>No thanks</button>
    </div>}
    <details>
      <summary>Give feedback or change activity sharing</summary>
      <label className="share-choice"><input type="checkbox" checked={choice==="yes"}
        onChange={e=>choose(e.target.checked?"yes":"no")} /> Share visits on this browser</label>
      <p>SpendWise records up to 30 visit dates per account. The admin dashboard shows totals.
        Switching off stops future sharing here. You can send feedback either way.</p>
      <form onSubmit={submit}>
        <label>How useful is SpendWise?
          <select name="rating" defaultValue="" required disabled={status==="sending"}>
            <option value="" disabled>Choose a rating</option>
            {[5,4,3,2,1].map(n=><option key={n} value={n}>{n} out of 5</option>)}
          </select>
        </label>
        <label>Comment (optional)
          <textarea name="comment" rows={3} maxLength={500} disabled={status==="sending"}
            placeholder="What would make SpendWise better?" />
        </label>
        <p>Your latest response replaces your previous one. It’s linked to your account, but the admin
          feedback list omits your name and email. Leave out personal and financial details.</p>
        <button disabled={status==="sending"}>{status==="sending"?"Sending…":"Send feedback"}</button>
        {status==="sent" && <p role="status">Thanks for your feedback!</p>}
        {status==="failed" && <p role="alert">Could not confirm your feedback. Please try again.</p>}
      </form>
    </details>
    {warning && <p role="alert">Browser storage unavailable. Sharing is off for this session.</p>}
  </section>;
}

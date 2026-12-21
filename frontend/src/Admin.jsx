import Enroll from "./Enroll.jsx";
import { useEffect, useRef, useState } from "react";
import "./Admin.css";

async function requestDirectory(query, signal) {
  const response = await fetch("/api/directory?" + query, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "X-SpendWise": "directory" },
    signal,
  });
  if (!response.ok) throw new Error("Directory unavailable");
  return response.json();
}

export default function Admin({disabled, auth}) {
  const [access, setAccess] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    requestDirectory("check=1", abort.signal)
      .then(data => setAccess(data))
      .catch(() => { if (!abort.signal.aborted) setAccess(null); });
    return () => abort.abort();
  }, []);
  if (access?.enroll) return <>
    <button className="light" disabled={disabled} onClick={()=>setOpen(true)}>Set up admin MFA</button>
    {open && <Enroll auth={auth} close={()=>setOpen(false)} />}
  </>;
  if (!access?.allowed) return null;
  return <>
    <button className="light" disabled={disabled} onClick={()=>setOpen(true)}>Admin</button>
    {open && <Directory close={()=>setOpen(false)} />}
  </>;
}

function Directory({close}) {
  const dialog = useRef(null);
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    const el=dialog.current;
    el.showModal();
    const hide = () => { if (document.hidden) close(); };
    document.addEventListener("visibilitychange",hide);
    window.addEventListener("pagehide",close);
    const timeout=setTimeout(close, 5*60*1000);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange",hide);
      window.removeEventListener("pagehide",close);
      el.close();
    };
  }, [close]);
  useEffect(()=>{
    const abort = new AbortController();
    requestDirectory("page="+page,abort.signal)
      .then(data=>{if(!abort.signal.aborted) setResult(data)})
      .catch(()=>{if(!abort.signal.aborted) setResult({failed:true})});
    return ()=>abort.abort();
  },[page,refresh]);
  function go(index){
    setResult(null);
    setPage(index);
    setRefresh(v=>v+1);
  }
  return <dialog className="users" ref={dialog} aria-labelledby="users-title" onCancel={close}>
    <div className="line">
      <div><small>SpendWise admin</small><h2 id="users-title">Registered users</h2></div>
      <button className="light" onClick={close}>Close</button>
    </div>
    <div className="line">
      <p role="status">{!result ? "Loading accounts…" : result.failed ? "Unable to load users. Try signing in again." :
       result.total+" registered "+(result.total===1?"account":"accounts")}</p>
      <button className="link" disabled={!result} onClick={()=>go(0)}>Refresh</button>
    </div>
    {result?.users && <>
      <table>
        <thead><tr><th scope="col">Name</th><th scope="col">Email address</th><th scope="col">Email status</th></tr></thead>
        <tbody>{result.users.map((person,i)=>
          <tr key={i}><td>{person.name || "—"}</td><td>{person.email || "—"}</td>
          <td><strong className={person.verified?"verified":"pending"}>{person.verified?"Verified":"Unverified"}</strong></td></tr>
        )}</tbody>
      </table>
      {(page>0 || result.total>result.pageSize) && <nav aria-label="User pages" className="line">
        <button disabled={page===0} onClick={()=>go(page-1)}>Previous</button>
        <p>Page {page+1}</p>
        <button disabled={(page+1)*result.pageSize>=result.total} onClick={()=>go(page+1)}>Next</button>
      </nav>}
    </>}
  </dialog>
}

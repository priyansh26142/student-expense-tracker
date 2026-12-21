import { useEffect, useMemo, useState } from "react";
import { categories, money, today } from "./expenses.js";
import { analyze, budgetValue, expensesCsv, monthLabel, readBudget, saveBudget, shiftMonth } from "./analytics.js";
import "./Analytics.css";

const colors = ["#14795d", "#ec9a38", "#6973ce", "#d75b75", "#46a6b6", "#95855d"];

function CategoryPie({ ranked, total }) {
  const [choice, setChoice] = useState("");
  const selected = ranked.find(([key]) => key === choice);
  const segments = ranked.map(([name, amount], i) => ({
    name, amount, color: colors[categories.indexOf(name)],
    start: ranked.slice(0,i).reduce((sum,r) => sum + r[1],0) / total * 100,
    share: amount / total * 100,
  }));
  return <section className="panel breakdown">
    <h2>Spending by category</h2>
    {!total ? <p className="empty">No purchases in this month.</p> :
      <div className="pie-layout">
        <div className="pie">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            {segments.map(s => <circle key={s.name} cx="60" cy="60" r="48" pathLength="100"
              stroke={s.color} fill="none" strokeWidth="19" transform="rotate(-90 60 60)"
              strokeDasharray={s.share+" "+(100-s.share)} strokeDashoffset={-s.start}
              opacity={!selected || choice===s.name ? 1 : .25} />)}
          </svg>
          <div><b>{selected ? (selected[1]/total*100).toFixed(1)+"%" : ranked.length}</b>
            <span>{selected?.[0] ?? (ranked.length === 1 ? "category" : "categories")}</span></div>
        </div>
        <div className="legend">
          {segments.map(s => <button key={s.name} aria-pressed={choice===s.name}
            onClick={()=>setChoice(choice===s.name ? "" : s.name)}>
            <i style={{background:s.color}}/>{s.name}
            <strong>{money(s.amount)}</strong>
            <span>{s.share.toFixed(1)}%</span>
          </button>)}
        </div>
      </div>}
  </section>;
}

const periods = {months:"Monthly", weeks:"Weekly", dates:"Daily"};
function PeriodChart({ data, month }) {
  const [period,setPeriod] = useState("months");
  const [choice,setChoice] = useState(null);
  const points = data[period];
  const selected = choice ?? points.length-1;
  const max = Math.max(...points.map(p => p.amount), 1);
  const dense = points.length > 12;
  const explanation = {
    months: data.months[0].detail + " – " + monthLabel(month),
    weeks: "Monday–Sunday, limited to the selected month",
    dates: "Calendar days in " + monthLabel(month),
  };
  return <section className="panel spending-trend">
    <div className="trend-heading"><h2>Spending trends</h2>
      <div className="period-tabs" role="group" aria-label="Trend interval">
        {Object.entries(periods).map(([key,name])=><button key={key} aria-pressed={period===key}
          onClick={()=>{setChoice(null);setPeriod(key);}}>{name}</button>)}
      </div>
    </div>
    <p>{explanation[period]}</p>
    <div className="reading" aria-live="polite">{points[selected].detail}<strong>{money(points[selected].amount)}</strong></div>
    <div className="bar-scroll">
      <div className="plot" style={{minWidth:points.length*26}}>
        {points.map((p,i) => <button key={p.detail} aria-label={p.detail+", "+money(p.amount)}
          title={p.detail+" · "+money(p.amount)} aria-pressed={selected===i}
          onFocus={()=>setChoice(i)} onClick={()=>setChoice(i)} onMouseEnter={()=>setChoice(i)}>
          <span className="bar" style={{height:p.amount ? Math.max(1,p.amount/max*100)+"%" : "2px"}} />
          <span className="tick">{!dense || i%2===0 ? p.label : ""}</span>
        </button>)}
      </div>
    </div>
    <p className="chart-help">Select a bar for the exact amount. {dense && "Scroll for more days."}</p>
  </section>;
}

function Budget({client,month,total}) {
  const [limit,setLimit] = useState(undefined);
  const [edit,setEdit] = useState(false);
  const [saving,setSaving] = useState(false);
  const [message,setMessage] = useState("");
  const [attempt,reload] = useState(0);
  useEffect(()=>{
    let active=true;
    readBudget(client,month).then(v=>{if(active)setLimit(v);})
      .catch(()=>{if(active)setMessage("Could not load this budget.");});
    return ()=>{active=false;};
  },[client,month,attempt]);
  async function update(amount) {
    if(saving) return;
    setSaving(true);
    try {
      setLimit(await saveBudget(client,month,limit,amount));
      setMessage("");
      setEdit(false);
    } catch {
      setMessage("Could not confirm your budget. Reload it to check.");
      setLimit(undefined);
      setEdit(false);
    } finally { setSaving(false); }
  }
  function submit(e){
    e.preventDefault();
    const value=budgetValue(new FormData(e.currentTarget).get("amount").trim());
    if(value===null) return setMessage("Enter ₹0.01 to ₹9,99,99,999.99 with at most two decimals.");
    update(value);
  }
  const over = limit && total>limit;
  return <section className="panel budget">
    <div className="trend-heading">
      <h2>Monthly budget</h2>
      {!edit && limit !== undefined && <button className="light" onClick={()=>setEdit(true)}>{limit ? "Edit budget" : "Set budget"}</button>}
    </div>
    {edit ? <form onSubmit={submit}>
      <label>Budget for {monthLabel(month)} (₹)
        <input name="amount" inputMode="decimal" required placeholder="e.g. 5000" defaultValue={limit ? (limit/100).toFixed(2) : ""} />
      </label>
      <div className="budget-actions"><button disabled={saving}>Save budget</button>
        <button type="button" disabled={saving} className="light" onClick={()=>{setMessage("");setEdit(false);}}>Cancel</button>
        {limit && <button type="button" className="link danger" disabled={saving} onClick={()=>{
          if(confirm("Remove your budget for "+monthLabel(month)+"? Expenses will stay unchanged."))update(null);
        }}>Remove</button>}
      </div>
    </form> : limit ? <div className={over?"over":""}>
      <div className="budget-use"><strong>{money(total)}</strong> of {money(limit)}</div>
      <div className="track"><div style={{width:Math.min(100,total/limit*100)+"%"}}/></div>
      <div className="balance"><b>{money(Math.abs(limit-total))} {over?"over budget":"left"}</b>
        <span>{Number((total/limit*100).toFixed(1))}% spent</span></div>
    </div> : !message && <p>{limit===undefined?"Loading budget…":"Set a limit for "+monthLabel(month)+" to compare it with actual spending."}</p>}
    {message && <div role="alert">{message} {limit===undefined && <button className="link" onClick={()=>{setMessage("");reload(attempt+1);}}>Reload budget</button>}</div>}
  </section>;
}

function download(rows, name) {
  const url=URL.createObjectURL(new Blob([expensesCsv(rows)],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;
  link.download="SpendWise-"+name+".csv";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

export default function Analytics({rows,client}) {
  const date=today();
  const current=date.slice(0,7);
  const [month,setMonth]=useState(current);
  const [scope,setScope]=useState("month");
  const data=useMemo(()=>analyze(rows,month,date),[rows,month,date]);
  const records=scope==="month"?data.selected:rows;
  const choices=new Set(Array.from({length:12},(_,i)=>shiftMonth(current,-i)));
  choices.add(month);
  for(const r of rows) choices.add(r.expense_date.slice(0,7));
  return <div className="analytics">
    <div className="analysis-controls">
      <div className="date-pick">
        <button aria-label="Previous month" disabled={month<="0001-06"} onClick={()=>setMonth(shiftMonth(month,-1))}>‹</button>
        <select aria-label="Analysis month" value={month} onChange={e=>setMonth(e.target.value)}>
          {[...choices].sort().reverse().map(m=><option key={m} value={m}>{monthLabel(m)}</option>)}
        </select>
        <button aria-label="Next month" disabled={month>=current} onClick={()=>setMonth(shiftMonth(month,1))}>›</button>
      </div>
      <div className="export-controls">
        <select aria-label="CSV range" value={scope} onChange={e=>setScope(e.target.value)}>
          <option value="month">Selected month</option><option value="all">All expenses</option>
        </select>
        <button disabled={!records.length} onClick={()=>download(records,scope==="month"?month:"all")}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>Download CSV
        </button>
      </div>
    </div>
    <div className="analysis-top">
      <div className="stats">
        <article>Monthly spending<strong>{money(data.total)}</strong>
          <span>{data.selected.length} {data.selected.length===1?"expense":"expenses"}</span></article>
        <article>Daily average<strong>{money(data.average)}</strong>
          <span>Across {data.elapsed} calendar {data.elapsed===1?"day":"days"}{month===current?" so far":""}</span></article>
      </div>
      <Budget key={month} client={client} month={month} total={data.total}/>
    </div>
    <div className="analysis-graphs">
      <CategoryPie key={"pie"+month} ranked={data.ranked} total={data.total}/>
      <PeriodChart key={"period"+month} month={month} data={data}/>
    </div>
  </div>;
}

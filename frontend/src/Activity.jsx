const date = value => new Date(value).toLocaleDateString("en-IN", {
  day:"numeric", month:"short", timeZone:"Asia/Kolkata",
});

export default function Activity({data}) {
  const {daily, weekly, monthly, trend, retention:r} = data;
  const max = Math.max(1, ...trend.map(point => point.count ?? 0));
  const hasData = trend.some(point => point.count !== null);
  return <section className="usage">
    <div className="stats">
      <article>Today (DAU)<strong>{daily}</strong></article>
      <article>Last 7 days (WAU)<strong>{weekly}</strong></article>
      <article>Last 30 days (MAU)<strong>{monthly}</strong></article>
    </div>
    <p>Each account counts once per period, including today. A visit means opening,
      using or returning to the signed-in dashboard with activity sharing on.</p>
    <h3>Daily active users</h3>
    {hasData ? <>
      <ol className="usage-chart">
        {trend.map(({date:day,count})=><li key={day} title={date(day)}>
          <span className="sr-day">{date(day)} </span>
          <b>{count ?? "–"}</b>
          <span className="usage-bar" style={{height:(count ?? 0)/max*84}} />
          <span aria-hidden="true">{Number(day.slice(-2))}</span>
        </li>)}
      </ol>
      <div className="line"><span>{date(trend[0].date)}</span><span>{date(data.today)} (today)</span></div>
      {trend.some(p=>p.count===null) && <p>– means tracking had not started.</p>}
    </> : <p>No shared visits yet. Counts start when users opt in.</p>}
    <h3>Weekly retention</h3>
    <p>{date(r.from)} – {date(r.through)} compared with {date(r.followFrom)} – {date(r.followThrough)}</p>
    {!r.ready ? <p>Waiting for 14 complete days of activity history.</p> :
      !r.eligible ? <p>No active accounts in the earlier week to compare.</p> :
      <p><strong className="retained">{r.percent}%</strong> {r.returned} of {r.eligible} accounts
        active in the first week returned in the second.</p>}
  </section>;
}

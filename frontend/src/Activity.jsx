import { useLayoutEffect, useRef, useState } from "react";

const format = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
});
const date = value => format.format(new Date(value));
const ranges = [
  [1, "Today", "daily"],
  [7, "Last 7 days", "weekly"],
  [14, "Last 14 days", "fortnight"],
  [30, "Last 30 days", "monthly"],
];
const users = n => n === null ? "No history" : n + (n === 1 ? " active user" : " active users");

function DailyChart({ points }) {
  const [selected, setSelected] = useState(points.length - 1);
  const scroll = useRef(null);
  const max = Math.max(1, ...points.map(p => p.count ?? 0));
  const point = points[selected];
  useLayoutEffect(() => {
    // Long ranges open at the most recent day on narrow screens.
    const el = scroll.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);
  if (points.every(p => p.count === null)) {
    return <p className="usage-empty">No shared visits yet. Counts start when users opt in.</p>;
  }
  return <>
    <div className="usage-scroll" data-days={points.length} ref={scroll}>
      <ol className="usage-chart" aria-label="Daily active users">
        {points.map(({date:day, count}, i) => (
          <li key={day}>
            <button type="button" aria-pressed={selected === i}
              aria-label={date(day) + ", " + users(count)}
              title={date(day) + " · " + users(count)}
              onClick={() => setSelected(i)}>
              <b>{count ?? "–"}</b>
              <span className="usage-bar" style={{height:count ? Math.max(3, count / max * 74) : 0}} />
              <span>{Number(day.slice(-2))}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
    {points.length === 30 && <p className="usage-hint">Scroll sideways to see earlier days.</p>}
    <p className="usage-detail" aria-live="polite">{date(point.date)} · {users(point.count)}</p>
    {points.some(p => p.count === null) && <p>– means tracking had not started.</p>}
  </>;
}

export default function Activity({data, days, onRange}) {
  const {history, retention:r} = data;
  const points = history.slice(-days);
  const [, label, field] = ranges.find(([n]) => n === days);
  const span = days === 1 ? date(data.today) : date(points[0].date) + " – " + date(data.today);
  return <section className="usage">
    <div className="usage-ranges" role="group" aria-label="Activity period">
      {ranges.map(([n, name, key]) => (
        <button key={n} type="button" aria-pressed={days === n}
          aria-controls="usage-report" onClick={() => onRange(n)}>
          {name}<strong>{data[key]}</strong>
        </button>
      ))}
    </div>
    <p>Each account that shares visits counts once per period. All periods include today.</p>
    <section id="usage-report" aria-label="Selected period">
      <div className="usage-heading" aria-live="polite" aria-atomic="true">
        <h3>{label} · {users(data[field])}</h3>
        <span>{span}</span>
      </div>
      {days === 1 ? <p className="usage-empty">
        {history.at(-1).count === null ? "No shared visits yet. Counts start when users opt in." :
          "Today’s count updates when you refresh. SpendWise records dates only, so no hourly breakdown is available."}
      </p> : <>
        <p>Daily active users · Select a day for details.</p>
        <DailyChart key={days} points={points} />
      </>}
    </section>
    <section className="usage-retention">
      <h3>Weekly retention</h3>
      <p>Always compares the last two complete weeks ending yesterday.</p>
      <p>{date(r.from)} – {date(r.through)} compared with {date(r.followFrom)} – {date(r.followThrough)}</p>
      {!r.ready ? <p>Waiting for 14 complete days of activity history.</p> :
        !r.eligible ? <p>No active accounts in the earlier week to compare.</p> :
        <p><strong className="retained">{r.percent}%</strong> {r.returned} of {r.eligible} accounts
          active in the first week returned in the second.</p>}
    </section>
  </section>;
}

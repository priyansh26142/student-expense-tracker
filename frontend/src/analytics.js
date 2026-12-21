import { cents, summary } from "./expenses.js";

const pad = n => String(n).padStart(2, "0");
const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export function shiftMonth(month, offset) {
  const [year, number] = month.split("-").map(Number);
  const index = year * 12 + number - 1 + offset;
  return String(Math.floor(index / 12)).padStart(4,"0") + "-" + pad(index % 12 + 1);
}

export function monthLabel(month) {
  return monthNames[Number(month.slice(5)) - 1] + " " + month.slice(0,4);
}

// Expense dates are local calendar dates. UTC here only performs calendar arithmetic.
export function analyze(rows, month, today) {
  const start = month + "-01";
  const first = new Date(start + "T00:00:00Z");
  const end = new Date(first);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  const elapsed = month === today.slice(0,7) ? Number(today.slice(8)) : end.getUTCDate();
  const dates = Array.from({ length: elapsed }, (_, i) => ({
    label: String(i + 1), detail: (i + 1) + " " + monthLabel(month), amount: 0,
  }));
  const months = Array.from({length: 6}, (_, i) => {
    const key = shiftMonth(month, i - 5);
    const detail = monthLabel(key);
    return { key, label: detail.slice(0,3), detail, amount: 0 };
  });
  const byMonth = new Map(months.map(m => [m.key, m]));
  const selected = [];
  for (const row of rows) {
    const date = row.expense_date;
    if (date > today) continue;
    const period = byMonth.get(date.slice(0,7));
    if (!period) continue;
    const amount = cents(row.amount);
    period.amount += amount;
    if (period.key === month) {
      selected.push(row);
      dates[Number(date.slice(8)) - 1].amount += amount;
    }
  }
  const weeks = [];
  const offset = (first.getUTCDay() + 6) % 7;
  for (let i = 0; i < elapsed;) {
    const next = Math.min(elapsed, i + 7 - ((offset + i) % 7));
    const label = i + 1 === next ? String(next) : i + 1 + "–" + next;
    weeks.push({label, detail: label + " " + monthLabel(month),
      amount: dates.slice(i,next).reduce((sum,d) => sum + d.amount,0)});
    i = next;
  }
  const {total, ranked} = summary(selected);
  return {selected, total, ranked, dates, weeks, months, elapsed, average: Math.round(total / elapsed)};
}

function csvText(value) {
  let text = String(value);
  // Prevent formula execution when the exported file is opened in a spreadsheet.
  if (/^[\s\p{Cf}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"','""') + '"';
}

export function expensesCsv(rows) {
  const records = rows.map(r => [r.expense_date, csvText(r.category),
    csvText(r.description), (cents(r.amount)/100).toFixed(2)].join(","));
  return "\uFEFF" + ["Date,Category,Description,Amount (INR)", ...records].join("\r\n") + "\r\n";
}

export function budgetValue(value) {
  return /^\d{1,8}(\.\d{1,2})?$/.test(value) && cents(value) > 0 ? cents(value) : null;
}

export async function readBudget(client, month) {
  const result = await client.from("monthly_budgets").select("amount").eq("month_start",month+"-01");
  if (result.error || result.data?.length > 1 || !Array.isArray(result.data)) throw Error("Budget unavailable");
  return result.data.length ? cents(result.data[0].amount) : null;
}

export async function saveBudget(client, month, previous, next) {
  const table = client.from("monthly_budgets");
  const date = month+"-01";
  if (next !== null && (!Number.isSafeInteger(next) || next <= 0 || next > 9999999999))
    throw Error("Invalid amount");
  const amount = next / 100;
  const query = previous === null ? table.insert({month_start:date,amount}) :
    (next === null ? table.delete() : table.update({amount})).eq("month_start",date).eq("amount",previous/100);
  const result = await query.select("amount");
  if (result.error || result.data?.length !== 1) throw Error("Reload the budget");
  return next === null ? null : cents(result.data[0].amount);
}

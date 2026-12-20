export const categories = [
  "Food",
  "Transport",
  "Education",
  "Shopping",
  "Entertainment",
  "Other",
];
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
export const money = (paise) => rupees.format(paise / 100);
export const cents = (amount) => Math.round(Number(amount) * 100);
export function today(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function validate({ amount, category, description, expense_date }) {
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(amount) || cents(amount) < 1)
    return "Enter ₹0.01 to ₹9,99,99,999.99 with up to two decimal places.";
  if (!description.trim() || description.length > 120)
    return "Enter a description of up to 120 characters.";
  if (!categories.includes(category)) return "Choose a category.";
  if (!expense_date || expense_date > today())
    return "Choose today or an earlier date.";
  return "";
}
export function summary(rows) {
  const totals = new Map();
  let total = 0;
  for (const row of rows) {
    const value = cents(row.amount);
    total += value;
    totals.set(row.category, (totals.get(row.category) || 0) + value);
  }
  return { total, ranked: [...totals].sort((a, b) => b[1] - a[1]) };
}
export async function listExpenses(client) {
  const rows = [];
  const size = 100;
  for (;;) {
    const { data, error } = await client
      .from("expenses")
      .select("id,description,amount,category,expense_date")
      .order("expense_date", { ascending: false })
      .order("id", { ascending: false })
      .range(rows.length, rows.length + size - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

export function expenseFields({ amount, description, category, expense_date }) {
  return {
    amount: Number(amount),
    description: description.trim(),
    category,
    expense_date,
  };
}

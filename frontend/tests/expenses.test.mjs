import test from "node:test";
import assert from "node:assert/strict";
import {
  expenseFields,
  summary,
  today,
  validate,
  listExpenses,
  money,
} from "../src/expenses.js";

const entry = {
  category: "Food",
  description: "Lunch",
  amount: "45.50",
  expense_date: "2026-01-01",
};
test("total uses paise and ranks by spend, not newest entry", () => {
  const rows = [
    { ...entry, category: "Other", amount: 0.2 },
    entry,
    { ...entry, amount: "0.10" },
  ];
  assert.deepEqual(summary(rows), {
    total: 4580,
    ranked: [
      ["Food", 4560],
      ["Other", 20],
    ],
  });
  assert.equal(money(4580), "₹45.80");
});
test("empty summary", () =>
  assert.deepEqual(summary([]), { total: 0, ranked: [] }));
test("reject invalid amounts, missing descriptions, categories and future dates", () => {
  for (const amount of ["0", "-1", "999999999", "1.001", "", "NaN", "1e3"])
    assert.ok(validate({ ...entry, amount }));
  for (const patch of [
    { description: "  " },
    { description: "x".repeat(121) },
    { category: "Unknown" },
    { expense_date: "2999-01-01" },
    { expense_date: "" },
  ])
    assert.ok(validate({ ...entry, ...patch }));
  for (const amount of ["0.01", "99999999.99", "10", "1.5"])
    assert.equal(validate({ ...entry, amount }), "");
});
test("expense dates use local calendar, including near midnight", () => {
  assert.equal(today(new Date(2026, 1, 1, 0, 1)), "2026-02-01");
  assert.equal(today(new Date(2026, 1, 1, 23, 59)), "2026-02-01");
});
test("load past one page and surface data errors", async () => {
  const data = Array.from({ length: 203 }, (_, id) => ({ id }));
  const client = {
    from() {
      return this;
    },
    select() {
      return this;
    },
    order() {
      return this;
    },
    range(start, end) {
      return { data: data.slice(start, end + 1) };
    },
  };
  assert.deepEqual(await listExpenses(client), data);
  client.range = () => ({ error: new Error("offline") });
  await assert.rejects(listExpenses(client), /offline/);
});

test("only editable fields go to AWS, never identity or ownership", () => {
  const payload = expenseFields({
    ...entry,
    id: 4,
    owner_id: "someone",
    description: " Lunch ",
  });
  assert.deepEqual(payload, { ...entry, amount: 45.5 });
});

test("production requires email verification and keeps preview separate", async () => {
  const { readFile } = await import("node:fs/promises");
  const config = JSON.parse(
    await readFile(new URL("../amplify.jsonc", import.meta.url), "utf8"),
  );
  const production = config.env.production.backend.auth.emailAndPassword;
  assert.equal(production.enabled, true);
  assert.equal(production.requireEmailVerification, true);
  const preview = config.env.preview.backend?.auth ?? config.backend.auth;
  assert.equal(preview.emailAndPassword.enabled, true);
  assert.notEqual(preview.emailAndPassword.requireEmailVerification, true);
});

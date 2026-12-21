import assert from "node:assert/strict";
import test from "node:test";
import {analyze, shiftMonth, expensesCsv, budgetValue, saveBudget, readBudget} from "../src/analytics.js";

const entry = (expense_date,amount,category="Food",description="Lunch") =>
  ({expense_date,amount,category,description,id:7,owner_id:"private"});

test("six months cross New Year, include zero months and exclude future expenses",()=>{
  const rows = [entry("2025-08-31",33),entry("2025-09-02","4.75"),entry("2025-12-31",1),
    entry("2026-02-01","1.13"),entry("2026-02-04","1.12"),entry("2026-02-05",888)];
  const a=analyze(rows,"2026-02","2026-02-04");
  assert.equal(shiftMonth("2026-01",-1),"2025-12");
  assert.deepEqual(a.months.map(p=>p.amount),[475,0,0,100,0,225]);
  assert.equal(a.months[5].detail,"Feb 2026");
  assert.deepEqual(a.dates.map(p=>p.amount),[113,0,0,112]);
  assert.equal(a.average,56);
  assert.equal(a.selected.length,2);
});

test("weeks split on Monday and clip partial first and last weeks",()=>{
  const rows = [entry("2026-02-01",1),entry("2026-02-02",2),entry("2026-02-08",8),entry("2026-02-09",9)];
  const a=analyze(rows,"2026-02","2026-02-10");
  assert.deepEqual(a.weeks.map(p=>[p.label,p.amount]),[["1",100],["2–8",1000],["9–10",900]]);
});

test("leap February uses 29 calendar days, categories are ranked by total paise",()=>{
  const rows = [entry("2024-02-29","0.10"),entry("2024-02-29","0.20"),entry("2024-02-12","28.70","Education")];
  const a=analyze(rows,"2024-02","2026-12-01");
  assert.equal(a.elapsed,29);
  assert.equal(a.average,100);
  assert.deepEqual(a.ranked,[["Education",2870],["Food",30]]);
  assert.equal(a.weeks.reduce((v,w)=>v+w.amount,0),a.total);
  assert.equal(a.dates[28].amount,30);
});

test("empty summaries and 31-day month with six partial weeks",()=>{
  const a=analyze([],"2026-08","2026-12-01");
  assert.equal(a.average,0);
  assert.equal(a.total,0);
  assert.equal(a.weeks.length,6);
  assert.equal(a.dates.length,31);
  assert.deepEqual(a.ranked,[]);
});

test("CSV is UTF-8, escapes commas, quotes and line breaks, excludes identity fields",()=>{
  const csv=expensesCsv([entry("2026-08-01",7.5,"Food",'₹ rice, "tea"\nmeal')]);
  assert.equal(csv,'\uFEFFDate,Category,Description,Amount (INR)\r\n2026-08-01,"Food","₹ rice, ""tea""\nmeal",7.50\r\n');
  assert.ok(!csv.includes("private"));
});

test("spreadsheet formulas in descriptions export as text",()=>{
  for(const d of ["=1+1"," +2","-3","@sum(2)","\tcmd","\u200b=1"]){
    assert.ok(expensesCsv([entry("2026-01-01",3,"Other",d)]).includes("\"'"+d+"\""));
  }
});

test("budgets validate precision and limits, with no owner selected by the browser",async()=>{
  for(const v of ["","0","-1","2e4","1.245","100000000","NaN"]) assert.equal(budgetValue(v),null);
  assert.equal(budgetValue("0.01"),1);
  assert.equal(budgetValue("99999999.99"),9999999999);
  const client={from(table){assert.equal(table,"monthly_budgets");return this;},
    insert(fields){assert.deepEqual(fields,{month_start:"2026-01-01",amount:5.75});return this;},
    select(){return {data:[{amount:"5.75"}]};}};
  assert.equal(await saveBudget(client,"2026-01",null,575),575);
});

test("budget errors and stale writes do not pretend to have succeeded",async()=>{
  const c={from(){return this;},update(){return this;},eq(){return this;},select(){return this;},data:[]};
  assert.equal(await readBudget(c,"2026-01"),null);
  await assert.rejects(saveBudget(c,"2026-01",100,150));
  c.error={code:"denied"};
  await assert.rejects(readBudget(c,"2026-01"));
});

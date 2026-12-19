// Reports (Lumen 35): the hub, Profit and loss, Balance sheet, Trial balance, General ledger and both
// ageing reports, as Accounts User, Accounts Manager, Auditor, Purchase User and Sales User.
//
// Every figure is compared with the GL Entry and invoice tables (zz_e2e.books), read without ERPNext's reports:
//   bench --site dev.localhost execute custom_erp_backend.zz_e2e.unpaid     after the end-to-end example
//   bench --site dev.localhost execute custom_erp_backend.zz_e2e.books | sed -n 's/^BOOKS //p' > books.json
//   node reports.mjs
import { readFileSync } from "node:fs";

import { chromium } from "playwright";

const base = "http://localhost:8080";
const books = JSON.parse(readFileSync("books.json", "utf8"));
const browser = await chromium.launch({ args: [`--host-resolver-rules=${process.env.MAP}`] });
const problems = [];
let failed = 0;
let page;
const log = (...a) => console.log(...a);
const flat = (t) => t.replace(/\s+/g, " ").trim();
const label = (name) => page.getByLabel(name).filter({ visible: true });
const role = (r, opts) => page.getByRole(r, opts).filter({ visible: true });
const amount = (t) => (t === "–" || t === "" ? 0 : Number(t.replace(/[₹,]/g, "")));
function check(what, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  log(ok ? "  ok  " : "  FAIL", what, ok ? JSON.stringify(got) : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
}

// Waits until no API call has been running for half a second (covers the 300 ms search delay
// and queries that start after another one), and no table is loading.
let running = new Set();
let lastChange = Date.now();
async function settled() {
  const deadline = Date.now() + 60000;
  while (running.size || Date.now() - lastChange < 500) {
    if (Date.now() > deadline) throw new Error(`still loading: ${[...running].map((r) => r.url().slice(0, 120))}`);
    await page.waitForTimeout(50);
  }
  await page.waitForFunction(() => ![...document.querySelectorAll("table[aria-busy=true]")].some((t) => t.checkVisibility()));
}

async function login(email, path, width = 1280) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 }, acceptDownloads: true });
  page = await ctx.newPage();
  page.setDefaultNavigationTimeout(90000);
  running = new Set();
  const seen = new Set();
  page.on("request", (r) => {
    if (r.url().includes("/api/")) { running.add(r); seen.add(r); lastChange = Date.now(); }
  });
  const done = (r) => { if (seen.has(r)) { running.delete(r); lastChange = Date.now(); } };
  page.on("requestfinished", done);
  page.on("requestfailed", done);
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(`${email}: ${m.text().slice(0, 160)}`);
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  await page.goto(`${base}${path}`);
  await label("Email or user name").fill(email);
  await label("Password").fill("Sales-Test-2026!");
  await role("button", { name: "Log in" }).click();
  await page.waitForURL(`**${path}`);
  lastChange = Date.now();
  await settled();
}
async function pick(name, search, option) {
  await role("combobox", { name }).click();
  await page.keyboard.type(search);
  await role("option", { name: option }).first().click();
}
const rowsOf = async (name) => (await role("table", { name }).locator("tbody tr").allInnerTexts()).map(flat);
const menu = async () => flat(await page.getByRole("navigation", { name: "Main menu" }).first().innerText().catch(() => "?"));
async function waitRows(name) {
  await role("table", { name }).waitFor({ timeout: 60000 });
  lastChange = Date.now();
  await settled();
}

/** A report table's cells: one list of texts per row. */
const cellsOf = (name) =>
  role("table", { name }).locator("tbody tr").evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((c) => c.innerText.replace(/\s+/g, " ").trim())));
const stats = () => page.locator("[data-slot=stat-grid]").filter({ visible: true }).first().innerText().then(flat);
const hub = async () => {
  await role("heading", { name: "Reports", level: 1 }).waitFor();
  return role("link", { name: /^Open / }).evaluateAll((a) => a.map((x) => x.getAttribute("aria-label").slice(5)));
};
async function go(path, table) {
  await page.goto(`${base}${path}`);
  await waitRows(table);
}
async function refreshed() {
  lastChange = Date.now();
  await settled();
}
async function choose(name, option) {
  await role("combobox", { name }).click();
  await role("option", { name: option }).click();
  await refreshed();
}
async function exported() {
  const download = page.waitForEvent("download", { timeout: 15000 });
  await role("button", { name: "Export" }).click();
  const file = await download;
  const text = readFileSync(await file.path(), "utf8").trim().split("\r\n");
  log("  export:", file.suggestedFilename(), `${text.length} lines;`, text[0].slice(1, 110), "/", text.at(-1).slice(0, 110));
}
const sortObject = (o) => Object.fromEntries(Object.entries(o).sort());
const ALL = ["Profit and loss", "Balance sheet", "Trial balance", "General ledger", "Receivables ageing", "Payables ageing"];

log("1 Accounts User: hub");
await login("acct.e2e@example.com", "/reports");
check("reports", await hub(), ALL);
await page.screenshot({ path: "reports-hub.png", fullPage: true });

log("2 trial balance");
await role("link", { name: "Open Trial balance" }).click();
await page.waitForURL("**/reports/trial-balance");
await waitRows("Trial balance");
log("  breadcrumb:", flat(await page.getByRole("navigation", { name: "Breadcrumb" }).filter({ visible: true }).innerText()));
let rows = await cellsOf("Trial balance");
check(
  "closing balance per account = GL entries",
  sortObject(Object.fromEntries(rows.filter((r) => r[0] in books.accounts).map((r) => [r[0], amount(r[5]) - amount(r[6])]))),
  sortObject(books.accounts),
);
let total = rows.at(-1);
log("  total row:", total);
check("both sides equal", [amount(total[1]), amount(total[3]), amount(total[5])], [amount(total[2]), amount(total[4]), amount(total[6])]);
await exported();
await page.screenshot({ path: "reports-trial-balance.png", fullPage: true });
await choose("Balances", "Gross balances");
total = (await cellsOf("Trial balance")).at(-1).slice(1).map(amount);
log("  gross total row:", total);
check("gross: opening + movement = closing", [total[0] + total[2], total[1] + total[3]], [total[4], total[5]]);
check("gross: total closing = everything in the GL", total[4], books.debit);
await choose("Balances", "Net balances");

log("3 an account opens its ledger");
await role("link", { name: "Debtors", exact: true }).click();
await page.waitForURL("**/reports/general-ledger?account=Debtors*");
await waitRows("General ledger");
rows = await cellsOf("General ledger");
log("  first:", rows[0], "last:", rows.at(-1));
check("closing balance of Debtors", amount(rows.at(-1).at(-1)), books.accounts.Debtors);
log("  voucher links:", await role("table", { name: "General ledger" }).getByRole("link").count());
await exported();
await page.screenshot({ path: "reports-general-ledger.png", fullPage: true });

log("4 profit and loss");
await go("/reports/profit-and-loss", "Profit and loss");
log("  stats:", await stats());
rows = await cellsOf("Profit and loss");
log("  rows:", rows.map((r) => r.join(" | ")));
check("profit for the year", amount(rows.at(-1)[1]), books.profit);
await page.screenshot({ path: "reports-profit-and-loss.png", fullPage: true });
await choose("Columns", "By month");
log("  by month:", flat(await role("table", { name: "Profit and loss" }).locator("thead").innerText()));
rows = await cellsOf("Profit and loss");
check("last column (total) is the same profit", amount(rows.at(-1).at(-1)), books.profit);
await page.screenshot({ path: "reports-profit-and-loss-monthly.png", fullPage: true });
await choose("Columns", "One column");
await label("To date").fill("30-09-2026");
await page.keyboard.press("Tab");
await refreshed();
log("  to 30 Sep:", (await cellsOf("Profit and loss")).map((r) => r.join(" | ")));
await exported();

log("5 balance sheet");
await go("/reports/balance-sheet", "Balance sheet");
log("  stats:", await stats());
rows = await cellsOf("Balance sheet");
log("  rows:", rows.map((r) => r.join(" | ")));
const bs = (name) => amount(rows.find((r) => r[0].startsWith(name))[1]);
check("assets", bs("Total Asset"), books.roots.Asset);
check("liabilities", bs("Total Liability"), -books.roots.Liability);
check("profit", bs("Provisional Profit"), books.profit);
check("balances", bs("Total (Credit)"), bs("Total Asset"));
await exported();
await page.screenshot({ path: "reports-balance-sheet.png", fullPage: true });

for (const [name, doctype, partyField, party] of [
  ["Receivables ageing", "Sales Invoice", "Customer", "Kiran"],
  ["Payables ageing", "Purchase Invoice", "Supplier", "Apex"],
]) {
  log(`6 ${name}`);
  await go(`/reports/${name.split(" ")[0].toLowerCase()}`, name);
  const footer = (await role("table", { name }).locator("tfoot td").allInnerTexts()).map(flat);
  log("  total row:", footer);
  log("  columns:", flat(await role("table", { name }).locator("thead").innerText()));
  rows = await cellsOf(name);
  log("  rows:", rows.map((r) => r.join(" | ")));
  check(
    "outstanding per invoice",
    sortObject(Object.fromEntries(rows.map((r) => [r[1].match(/\S+/)[0], amount(r[3])]))),
    sortObject(books[doctype]),
  );
  const due = Object.values(books[doctype]).reduce((a, b) => a + b, 0);
  check("outstanding in total", amount(footer[2]), due);
  // Not due, 0–30, 31–60, 61–90, 91–120, over 120: the ages zz_e2e.unpaid made.
  check("columns filled, oldest invoice first by date", rows.map((r) => r.slice(4).findIndex((c) => c !== "–")).sort(), [0, 1, 3, 5]);
  await exported();
  await page.screenshot({ path: `reports-${doctype === "Sales Invoice" ? "receivables" : "payables"}.png`, fullPage: true });
  await pick(partyField, party, new RegExp(party));
  await refreshed();
  check("rows for the party", (await cellsOf(name)).length, 4);
  await role("table", { name }).getByRole("link", { name: new RegExp(party) }).first().click();
  await page.waitForURL("**/reports/general-ledger?party_type=*");
  await waitRows("General ledger");
  rows = await cellsOf("General ledger");
  log("  party ledger:", rows.length, "rows; last:", rows.at(-1));
}

log("7 nothing posted: an empty period");
await go("/reports/general-ledger?from=2026-04-01&to=2026-04-02", "General ledger");
log("  ", flat(await role("table", { name: "General ledger" }).locator("tbody").innerText()));

log("8 phone width");
await login("acct.e2e@example.com", "/reports", 390);
await page.screenshot({ path: "reports-hub-mobile.png", fullPage: true });
for (const [path, table] of [["trial-balance", "Trial balance"], ["profit-and-loss", "Profit and loss"], ["receivables", "Receivables ageing"], ["general-ledger", "General ledger"]]) {
  await go(`/reports/${path}`, table);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check(`${path}: the page itself does not scroll sideways`, wide, false);
  await page.screenshot({ path: `reports-${path}-mobile.png`, fullPage: true });
}

log("9 Accounts Manager");
await login("mgr.e2e@example.com", "/reports");
check("reports", await hub(), ALL);

log("10 Auditor: no receivables, no party filter");
await login("audit.e2e@example.com", "/reports");
log("  menu:", await menu());
check("reports", await hub(), ALL.filter((r) => r !== "Receivables ageing"));
for (const [path, table] of [["trial-balance", "Trial balance"], ["profit-and-loss", "Profit and loss"], ["balance-sheet", "Balance sheet"], ["general-ledger", "General ledger"], ["payables", "Payables ageing"]]) {
  await go(`/reports/${path}`, table);
  log(`  ${path}:`, (await cellsOf(table)).length, "rows; errors:", await page.locator("[data-slot=alert]").filter({ visible: true }).count());
}
await page.goto(`${base}/reports/general-ledger`);
await waitRows("General ledger");
check("party filter", await role("combobox", { name: "Party type" }).count(), 0);

log("11 Purchase User: no reports, and ERPNext refuses them by URL");
await login("buy.e2e@example.com", "/reports");
check("menu has Reports", (await menu()).includes("Reports"), false);
check("reports", await hub(), []);
log("  ", flat(await page.locator("[data-slot=card]").filter({ visible: true }).first().innerText()));
const before = problems.length;
await page.goto(`${base}/reports/profit-and-loss`);
const alert = page.locator("[data-slot=alert]").filter({ visible: true });
await alert.waitFor({ timeout: 60000 });
log("  P&L by URL:", flat(await alert.innerText()));
// The browser itself logs the 403; that is the point of this step.
log("  logged:", problems.splice(before).length, "expected message(s)");

log("12 Sales User: no reports");
await login("sales.e2e@example.com", "/");
check("menu has Reports", (await menu()).includes("Reports"), false);

log("console problems:", problems.length ? problems : "none");
log(failed ? `${failed} check(s) FAILED` : "all checks passed");
await browser.close();
process.exit(failed || problems.length ? 1 : 0);

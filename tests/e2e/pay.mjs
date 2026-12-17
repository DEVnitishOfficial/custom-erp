import { chromium } from "playwright";
const base = "http://localhost:8080";
const browser = await chromium.launch({ args: [`--host-resolver-rules=${process.env.MAP}`] });
const problems = [];
let page;
const log = (...a) => console.log(...a);
const flat = (t) => t.replace(/\s+/g, " ").trim();
const label = (name) => page.getByLabel(name).filter({ visible: true });
const role = (r, opts) => page.getByRole(r, opts).filter({ visible: true });
async function login(email, path = "/sales/invoices") {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  page = await ctx.newPage();
  page.setDefaultNavigationTimeout(90000);
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") problems.push(`${email}: ${m.text().slice(0, 160)}`); });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  await page.goto(`${base}${path}`);
  await label("Email or user name").fill(email);
  await label("Password").fill("Sales-Test-2026!");
  await role("button", { name: "Log in" }).click();
  await page.waitForURL(`**${path}`);
  await page.waitForTimeout(2000);
}
async function pick(name, search, option) {
  await role("combobox", { name }).click();
  await page.keyboard.type(search);
  await role("option", { name: option }).first().click();
}
async function settled() {
  await page.waitForTimeout(600);
  await page.getByText("Recalculating…").filter({ visible: true }).waitFor({ state: "hidden", timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
}
const heading = async () => flat(await role("heading", { level: 1 }).first().innerText()) + " | " + flat(await page.locator("[data-slot=badge]").filter({ visible: true }).first().innerText().catch(() => "-"));
async function setDate(name, value) {
  await label(name).fill(value);
  await label(name).press("Tab");
  await page.keyboard.press("Escape");
}
const confirmWith = (name) => page.getByRole("alertdialog").getByRole("button", { name }).click();
const cardText = async (title) => flat(await page.locator("[data-slot=card]").filter({ visible: true }).filter({ hasText: title }).first().innerText());


async function newInvoice(customer, search, item, qty) {
  await page.goto(`${base}/sales/invoices/new`);
  await role("button", { name: "Save as draft" }).waitFor({ timeout: 30000 });
  await pick("Customer", customer, new RegExp(customer));
  await settled();
  await pick("Item, row 1", search, new RegExp(item));
  await settled();
  await label("Qty, row 1").fill(String(qty));
  await label("Qty, row 1").blur();
  await settled();
  await role("button", { name: "Save and submit" }).click();
  await confirmWith("Submit");
  await page.getByText("Balance due").filter({ visible: true }).waitFor({ timeout: 30000 });
  await page.waitForTimeout(500);
  return new URL(page.url()).pathname.split("/").pop();
}
const allocRow = async () => (await role("table", { name: "Allocation" }).locator("tbody tr").allInnerTexts()).map(flat);
const stats = async () => flat(await page.locator("[data-slot=stat-grid]").filter({ visible: true }).innerText());

await login("acct.e2e@example.com");
const a = await newInvoice("Sharma", "CHAIR", "CHAIR-ERGO", 2);
const b = await newInvoice("Sharma", "KEYBOARD", "KEYBOARD-W", 4);
log("1 invoices:", a, b);
await page.goto(`${base}/sales/invoices/${a}`);
await role("link", { name: "Record payment" }).click();
await page.waitForURL(/receivables\?invoice=/);
await role("table", { name: "Allocation" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(1500);
log("2 preset:", await role("combobox", { name: "Customer" }).innerText(), "| amount:", await label("Amount").inputValue(), "| rows:", await allocRow());
log("  stats:", await stats());
await label("Amount").fill("25000");
await label("Amount").blur();
await page.waitForTimeout(400);
log("3 spread 25000:", await allocRow());
await role("button", { name: "Save payment" }).click();
log("4 no reference:", flat(await page.getByText("Bank payments need a reference").filter({ visible: true }).innerText()));
await label("Reference").fill("UTR778899");
await role("button", { name: "Save payment" }).click();
await confirmWith("Save payment");
await page.getByText(/ACC-PAY-.*received/).filter({ visible: true }).waitFor({ timeout: 30000 });
log("5 toast:", flat(await page.getByText(/ACC-PAY-.*received/).filter({ visible: true }).first().innerText()));
await page.waitForTimeout(1500);
log("  rows after:", await allocRow(), "| stats:", await stats());
log("  list:", (await role("table", { name: "Payments received" }).locator("tbody tr").allInnerTexts()).map(flat));
await page.screenshot({ path: "/pw/pay-recv.png", fullPage: true });

await page.goto(`${base}/sales/invoices/${a}`);
await page.getByText("Balance due").filter({ visible: true }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
log("6 invoice a:", await heading(), "| record payment:", await role("link", { name: "Record payment" }).count());
await page.goto(`${base}/sales/invoices/${b}`);
await page.getByText("Balance due").filter({ visible: true }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
log("  invoice b:", await heading(), "|", await cardText("Balance due"));

// cash for the rest of b, allocating by hand
await page.goto(`${base}/payments/receivables`);
await pick("Customer", "Sharma", /Sharma Traders/);
await role("table", { name: "Allocation" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(1000);
log("7 open for Sharma:", await allocRow());
await label(`Allocate, ${b}`).fill("1904");
await label(`Allocate, ${b}`).blur();
await role("combobox", { name: "Mode" }).click();
await role("option", { name: "Cash" }).click();
log("  amount follows:", await label("Amount").inputValue());
await role("button", { name: "Save payment" }).click();
await confirmWith("Save payment");
await page.getByText(/ACC-PAY-.*received/).filter({ visible: true }).first().waitFor({ timeout: 30000 });
await page.waitForTimeout(1500);
log("8 after cash:", await page.getByText("Nothing is due").filter({ visible: true }).count() ? "nothing due" : await allocRow());

// open the first payment and cancel it
await role("table", { name: "Payments received" }).locator("tbody tr").last().click();
await role("button", { name: "Cancel payment" }).waitFor({ timeout: 30000 });
log("9 payment:", await heading(), "|", await cardText("Details"), "|", await cardText("Allocation"));
await role("button", { name: "Cancel payment" }).click();
await confirmWith("Cancel payment");
await page.getByText("This payment is cancelled").filter({ visible: true }).waitFor({ timeout: 30000 });
log("10 cancelled:", await heading());
await page.goto(`${base}/sales/invoices/${a}`);
await page.getByText("Balance due").filter({ visible: true }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
log("11 invoice a after cancel:", await heading(), "|", await cardText("Balance due"));
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${base}/payments/receivables?invoice=${a}`);
await role("table", { name: "Allocation" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(1200);
log("12 mobile overflow:", await page.evaluate(() => document.documentElement.scrollWidth));
await page.screenshot({ path: "/pw/pay-recv-m.png", fullPage: true });
log("problems:", problems.length ? problems : "none");
await browser.close();

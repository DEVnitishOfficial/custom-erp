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


const rowsOf = async (name) => (await role("table", { name }).locator("tbody tr").allInnerTexts()).map(flat);
const stats = async () => flat(await page.locator("[data-slot=stat-grid]").filter({ visible: true }).innerText());
const today = new Date().toISOString().slice(0, 10).split("-").reverse().join("-");

await login("buy.e2e@example.com", "/buying/bills");
await page.waitForTimeout(2500);
log("1 buy user new bill:", await role("link", { name: "New bill" }).count());
const pr = (await (async () => { await page.goto(`${base}/buying/receipts`); await role("table", { name: "Goods receipt" }).waitFor({ timeout: 30000 }); await page.waitForTimeout(2000); return rowsOf("Goods receipt"); })()).find((r) => r.includes("Apex")).split(" ")[0];
await page.goto(`${base}/buying/receipts/${pr}`);
await role("button", { name: "Cancel receipt" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(1000);
log("  buy user create bill on receipt:", await role("link", { name: "Create bill" }).count());
await page.goto(`${base}/buying/orders`);
await role("table", { name: "Purchase orders" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(2000);
const po = (await rowsOf("Purchase orders")).find((r) => r.includes("Bright")).split(" ")[0];
await page.context().close();

await login("acct.e2e@example.com", `/buying/receipts/${pr}`);
await role("link", { name: "Create bill" }).click();
await page.waitForURL(/bills\/new\?receipt=/);
await role("button", { name: "Submit bill" }).waitFor({ timeout: 30000 });
await settled();
log("2 from receipt:", await heading(), "| rows:", await rowsOf("Items"), "| locked:", await role("combobox", { name: "Supplier" }).isDisabled());
log("  summary:", await cardText("Summary"), "| tds:", await cardText("Deducted from"));
await role("button", { name: "Submit bill" }).click();
log("3 checks:", flat(await page.getByText("Enter the number on the supplier").filter({ visible: true }).innerText()), "|", flat(await page.getByText("Enter the date on the supplier").filter({ visible: true }).innerText()));
await label("Supplier invoice no.").fill("APX-901");
await setDate("Bill date", today);
await role("button", { name: "Submit bill" }).click();
await confirmWith("Submit bill");
await role("button", { name: "Cancel bill" }).waitFor({ timeout: 30000 });
await page.waitForURL(/bills\/PINV/, { timeout: 30000 });
await page.waitForTimeout(800);
const billA = new URL(page.url()).pathname.split("/").pop();
log("4 submitted:", billA, await heading(), "|", await cardText("To pay"));

await page.goto(`${base}/buying/orders/${po}`);
await page.waitForTimeout(3000);
log("5a acct user on order:", flat(await page.locator("main").innerText()).slice(0, 160));
await page.context().close();
await login("buyacct.e2e@example.com", `/buying/orders/${po}`);
await role("link", { name: "Create bill" }).waitFor({ timeout: 30000 });
log("5 consult order buttons: bill", await role("link", { name: "Create bill" }).count(), "receive", await role("link", { name: "Receive goods" }).count());
await role("link", { name: "Create bill" }).click();
await page.waitForURL(/bills\/new\?order=/);
await role("button", { name: "Submit bill" }).waitFor({ timeout: 30000 });
await settled();
log("6 from order:", await heading(), "| rows:", await rowsOf("Items"));
log("  summary:", await cardText("Summary"));
log("  tds:", await rowsOf("TDS"));
await label("Supplier invoice no.").fill("BC/26/117");
await setDate("Bill date", today);
await role("button", { name: "Save as draft" }).click();
await page.waitForURL(/bills\/PINV/, { timeout: 30000 });
await role("button", { name: "Submit bill" }).waitFor({ timeout: 30000 });
await settled();
log("7 saved draft:", await heading(), "| tds after save:", await rowsOf("TDS"), "|", await cardText("Summary"));
await page.screenshot({ path: "/pw/bill-draft.png", fullPage: true });
await role("button", { name: "Submit bill" }).click();
await confirmWith("Submit bill");
await role("button", { name: "Cancel bill" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
const billB = new URL(page.url()).pathname.split("/").pop();
log("8 submitted:", billB, await heading(), "|", await cardText("To pay"));
await page.screenshot({ path: "/pw/bill-view.png", fullPage: true });

await role("link", { name: "Pay supplier" }).click();
await page.waitForURL(/payables\?bill=/);
await role("table", { name: "Allocation" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(1500);
log("9 payables:", await stats(), "| supplier:", await role("combobox", { name: "Supplier" }).innerText(), "| amount:", await label("Amount").inputValue(), "| rows:", await rowsOf("Allocation"));
await label("Reference").fill("NEFT55120");
await role("button", { name: "Save payment" }).click();
await confirmWith("Save payment");
await page.getByText(/ACC-PAY-.*paid/).filter({ visible: true }).waitFor({ timeout: 30000 });
log("10 toast:", flat(await page.getByText(/ACC-PAY-.*paid/).filter({ visible: true }).first().innerText()));
await page.waitForTimeout(1500);
log("  stats:", await stats(), "| payments:", await rowsOf("Payments made"));
await page.goto(`${base}/buying/bills`);
await role("table", { name: "Bills" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(2000);
log("11 bills:", await rowsOf("Bills"));
await page.screenshot({ path: "/pw/bill-list.png" });
await page.goto(`${base}/buying/orders/${po}`);
await page.getByText(/Received \d+% · Billed/).filter({ visible: true }).waitFor({ timeout: 30000 });
log("12 consult order:", await heading(), flat(await page.getByText(/Received \d+% · Billed/).filter({ visible: true }).innerText()));
await page.goto(`${base}/payments/payables`);
await page.waitForTimeout(2500);
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(800);
log("13 mobile overflow:", await page.evaluate(() => document.documentElement.scrollWidth));
log("problems:", problems.length ? problems : "none");
await browser.close();

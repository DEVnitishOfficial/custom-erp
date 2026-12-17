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
const today = "17-12-2026";
const last = () => new URL(page.url()).pathname.split("/").pop();
async function addRow(n, search, option, qty) {
  if (n > 1) await role("button", { name: "Add line" }).click();
  await pick(`Item, row ${n}`, search, option);
  await settled();
  await label(`Qty, row ${n}`).fill(String(qty));
  await label(`Qty, row ${n}`).blur();
  await settled();
}
async function pay(reference) {
  await role("table", { name: "Allocation" }).waitFor({ timeout: 30000 });
  await page.waitForTimeout(1500);
  const amount = await label("Amount").inputValue();
  await label("Reference").fill(reference);
  await role("button", { name: "Save payment" }).click();
  await confirmWith("Save payment");
  const toast = page.locator("[data-title]").filter({ hasText: /ACC-PAY-/ }).first();
  await toast.waitFor({ timeout: 30000 });
  return `${flat(await toast.innerText())} (amount field ${amount})`;
}


// S1 Sales User quotes 6 Study Tables to Kiran Retail (Maharashtra: IGST)
await login("sales.e2e@example.com", "/sales/quotations/new");
await role("button", { name: "Save as draft" }).waitFor({ timeout: 30000 });
await pick("Customer", "Kiran", /Kiran Retail/);
await settled();
await addRow(1, "STUDY", /STUDY-TABLE/, 6);
log("S1 quotation summary:", await cardText("Summary"));
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await role("link", { name: "Make sales order" }).waitFor({ timeout: 30000 });
const qtn = last();
log("   ", qtn, await heading());

// S2 order from the quotation, delivered from Finished Goods
await role("link", { name: "Make sales order" }).click();
await page.waitForURL(/orders\/new\?quotation=/);
await role("button", { name: "Save as draft" }).waitFor({ timeout: 30000 });
await settled();
await setDate("Deliver by", "24-12-2026");
await pick("Deliver from", "Finished", /Finished Goods/);
await settled();
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.waitForURL(/orders\/SAL-ORD/, { timeout: 30000 });
await role("link", { name: "Create delivery" }).waitFor({ timeout: 30000 });
const so = last();
log("S2 order:", so, await heading(), "|", await cardText("Summary"));

// S3 delivery
await role("link", { name: "Create delivery" }).click();
await role("button", { name: "Save and submit" }).waitFor({ timeout: 30000 });
await settled();
log("S3 delivery rows:", await rowsOf("Items"));
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.waitForURL(/delivery\/DN-/, { timeout: 30000 });
await role("button", { name: "Cancel delivery" }).waitFor({ timeout: 30000 });
const dn = last();
log("   ", dn, await heading());
await page.context().close();

// S4 Accounts User invoices the delivery and records the customer's payment
await login("acct.e2e@example.com", `/sales/delivery/${dn}`);
await role("link", { name: "Create invoice" }).click();
await page.waitForURL(/invoices\/new\?delivery=/);
await role("button", { name: "Save and submit" }).waitFor({ timeout: 30000 });
await settled();
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.getByText("Balance due").filter({ visible: true }).waitFor({ timeout: 30000 });
await page.waitForURL(/invoices\/SINV/, { timeout: 30000 });
await page.waitForTimeout(800);
const si = last();
log("S4 invoice:", si, await heading(), "|", await cardText("Balance due"));
const pdf = await page.evaluate(async (n) => { const r = await fetch(`/api/method/frappe.utils.print_format.download_pdf?doctype=Sales%20Invoice&name=${n}&format=GST%20Tax%20Invoice`); return `${r.status} ${r.headers.get("content-type")} ${(await r.arrayBuffer()).byteLength} bytes`; }, si);
log("    pdf:", pdf);
await role("link", { name: "Record payment" }).click();
log("S5 received:", await pay("UTR-KIRAN-7781"));
await page.waitForTimeout(1500);
log("    receivables:", await stats());
await page.goto(`${base}/sales/invoices/${si}`);
await page.getByText("Balance due").filter({ visible: true }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
log("S6 invoice now:", await heading());
await page.goto(`${base}/buying/receipts/PR-26-00001`);
await role("table", { name: "Items" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(1500);
log("S7 accounts user on receipt:", await heading(), "| rows:", await rowsOf("Items"));
await page.context().close();
await login("sales.e2e@example.com", `/sales/orders/${so}`);
await page.getByText(/Delivered \d+% · Billed/).filter({ visible: true }).waitFor({ timeout: 30000 });
log("S8 order:", await heading(), flat(await page.getByText(/Delivered \d+% · Billed/).filter({ visible: true }).innerText()));
log("problems:", problems.length ? problems : "none");
await browser.close();

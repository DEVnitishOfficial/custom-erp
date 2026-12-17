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

// B1 Purchase User orders raw materials from Apex
await login("buy.e2e@example.com", "/buying/orders/new");
await role("button", { name: "Save as draft" }).waitFor({ timeout: 30000 });
await pick("Supplier", "Apex", /Apex Furniture/);
await settled();
await addRow(1, "WOOD", /WOOD-TOP/, 10);
await addRow(2, "STEEL", /STEEL-LEG/, 40);
await addRow(3, "SCREW", /SCREW-KIT/, 10);
await setDate("Required by", "24-12-2026");
log("B1 PO summary:", await cardText("Summary"));
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.waitForURL(/orders\/PUR-ORD/, { timeout: 30000 });
await role("link", { name: "Receive goods" }).waitFor({ timeout: 30000 });
const po = last();
log("   ", po, await heading());

// B2 receive everything
await role("link", { name: "Receive goods" }).click();
await page.waitForURL(/receipts\/new\?order=/);
await role("button", { name: "Confirm receipt" }).waitFor({ timeout: 30000 });
await settled();
await label("Supplier challan").fill("APX-CH-3301");
await role("button", { name: "Confirm receipt" }).click();
await confirmWith("Confirm receipt");
await page.waitForURL(/receipts\/PR-/, { timeout: 30000 });
await role("button", { name: "Cancel receipt" }).waitFor({ timeout: 30000 });
const pr = last();
log("B2 receipt:", pr, await heading(), "| rows:", await rowsOf("Items"));
await page.context().close();

// B3 Accounts User bills the receipt and pays Apex
await login("acct.e2e@example.com", `/buying/receipts/${pr}`);
await role("link", { name: "Create bill" }).click();
await page.waitForURL(/bills\/new\?receipt=/);
await role("button", { name: "Submit bill" }).waitFor({ timeout: 30000 });
await settled();
await label("Supplier invoice no.").fill("APX/26/1001");
await setDate("Bill date", today);
await role("button", { name: "Submit bill" }).click();
await confirmWith("Submit bill");
await page.waitForURL(/bills\/PINV/, { timeout: 30000 });
await role("button", { name: "Cancel bill" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
const billApex = last();
log("B3 bill:", billApex, await heading(), "|", await cardText("Summary"));
await role("link", { name: "Pay supplier" }).click();
log("B4 paid Apex:", await pay("NEFT-APX-1001"));
await page.context().close();

// B5 a buyer with accounts rights orders consulting (factory layout), bills it from the order (TDS), pays
await login("buyacct.e2e@example.com", "/buying/orders/new");
await role("button", { name: "Save as draft" }).waitFor({ timeout: 30000 });
await pick("Supplier", "Bright", /Bright Consulting/);
await settled();
await addRow(1, "CONSULT", /CONSULT-HR/, 40);
await label("Rate, row 1").fill("1500");
await label("Rate, row 1").blur();
await settled();
await setDate("Required by", "24-12-2026");
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.waitForURL(/orders\/PUR-ORD/, { timeout: 30000 });
await role("link", { name: "Create bill" }).waitFor({ timeout: 30000 });
const po2 = last();
log("B5 consulting PO:", po2, await heading());
await role("link", { name: "Create bill" }).click();
await page.waitForURL(/bills\/new\?order=/);
await role("button", { name: "Submit bill" }).waitFor({ timeout: 30000 });
await settled();
await label("Supplier invoice no.").fill("BC/26/0442");
await setDate("Bill date", today);
log("    TDS:", await rowsOf("TDS"));
await role("button", { name: "Submit bill" }).click();
await confirmWith("Submit bill");
await page.waitForURL(/bills\/PINV/, { timeout: 30000 });
await role("button", { name: "Cancel bill" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
const billBright = last();
log("B6 bill:", billBright, await heading(), "|", await cardText("Summary"));
await role("link", { name: "Pay supplier" }).click();
log("B7 paid Bright:", await pay("NEFT-BC-0442"));
await page.waitForTimeout(1500);
log("B8 payables:", await stats());
log("problems:", problems.length ? problems : "none");
await browser.close();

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
const summary = async () => await cardText("Summary");

// Purchase Master Manager adds a supplier
await login("pmaster.e2e@example.com", "/buying/suppliers");
await role("table", { name: "Suppliers" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(2000);
log("1 suppliers:", await rowsOf("Suppliers"));
await role("button", { name: "Add supplier" }).first().click();
await label("Supplier name").fill("ZZ Gujarat Traders");
await label("GSTIN").fill("24AAFCZ1234K1ZB");
await role("textbox", { name: "GSTIN" }).blur();
await page.waitForTimeout(400);
log("  pan from gstin:", await label("PAN").inputValue());
await pick("TDS category", "Contractors (Others) - Company", /Contractors \(Others\) - Company/);
await page.getByRole("dialog").getByRole("button", { name: "Add supplier" }).click();
await page.getByText(/Supplier .* added/).first().waitFor({ timeout: 30000 });
await page.waitForTimeout(1500);
log("2 added:", (await rowsOf("Suppliers")).filter((r) => r.includes("ZZ Gujarat")));
await page.context().close();

// Purchase User: no add button; makes orders
await login("buy.e2e@example.com", "/buying/suppliers");
await role("table", { name: "Suppliers" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(1200);
log("3 buy user add button:", await role("button", { name: "Add supplier" }).count());
await page.goto(`${base}/buying/orders/new`);
await role("button", { name: "Save as draft" }).waitFor({ timeout: 30000 });
await pick("Supplier", "Apex", /Apex Furniture/);
await settled();
await pick("Item, row 1", "CHAIR", /CHAIR-ERGO/);
await settled();
await label("Qty, row 1").fill("10");
await label("Qty, row 1").blur();
await settled();
log("4 summary:", await summary(), "| party:", await cardText("Supplier"));
await role("button", { name: "Save and submit" }).click();
log("  missing date:", flat(await page.getByText("Choose the date the goods are needed by.").filter({ visible: true }).innerText()));
await setDate("Required by", "24-12-2026");
await role("button", { name: "Save as draft" }).click();
await page.waitForURL(/\/buying\/orders\/(?!new)/, { timeout: 30000 });
const po = new URL(page.url()).pathname.split("/").pop();
await page.reload();
await role("button", { name: "Save and submit" }).waitFor({ timeout: 30000 });
await settled();
log("5 draft:", po, await heading(), "| rate:", await label("Rate, row 1").inputValue(), "| required by:", await label("Required by").inputValue());
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await role("button", { name: "Put on hold" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(600);
log("6 submitted:", await heading(), "|", flat(await page.getByText(/Received \d+% · Billed/).filter({ visible: true }).innerText()));
await role("button", { name: "Put on hold" }).click();
await role("button", { name: "Resume order" }).waitFor({ timeout: 30000 });
log("7 hold:", await heading());
await role("button", { name: "Resume order" }).click();
await role("button", { name: "Put on hold" }).waitFor({ timeout: 30000 });
log("  resumed:", await heading());

// a service order from the consultant: IGST
await page.goto(`${base}/buying/orders/new`);
await role("button", { name: "Save as draft" }).waitFor({ timeout: 30000 });
await pick("Supplier", "Bright", /Bright Consulting/);
await settled();
await pick("Item, row 1", "CONSULT", /CONSULT-HR/);
await settled();
await label("Qty, row 1").fill("40");
await label("Qty, row 1").blur();
await settled();
await setDate("Required by", "31-12-2026");
log("8 consultant summary:", await summary());
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await role("button", { name: "Put on hold" }).waitFor({ timeout: 30000 });
log("  submitted:", await heading());

await page.goto(`${base}/buying/orders`);
await page.waitForTimeout(2500);
log("9 list:", await rowsOf("Purchase orders"), "| tabs:", (await role("tab").allInnerTexts()).map(flat).join(", "));
await label("Search purchase orders").fill("Apex");
await page.waitForTimeout(1500);
log("  search apex:", (await rowsOf("Purchase orders")).length);
await page.screenshot({ path: "/pw/po-list.png" });
await page.goto(`${base}/buying/orders/${po}`);
await role("button", { name: "Put on hold" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(600);
await page.screenshot({ path: "/pw/po-view.png", fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(800);
log("10 mobile overflow:", await page.evaluate(() => document.documentElement.scrollWidth));
log("problems:", problems.length ? problems : "none");
await browser.close();

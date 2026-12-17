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

// ── Sales user: order and delivery, no invoice buttons ──
await login("sales.e2e@example.com", "/sales/orders");
log("1 sales: Invoices in menu:", await page.getByRole("navigation").getByRole("link", { name: "Invoices" }).filter({ visible: true }).count());
await page.goto(`${base}/sales/orders/new`);
await pick("Customer", "Sharma", /Sharma Traders/);
await settled();
await pick("Item, row 1", "CHAIR", /CHAIR-ERGO/);
await settled();
await label("Qty, row 1").fill("4");
await label("Qty, row 1").blur();
await role("button", { name: "Add line" }).click();
await pick("Item, row 2", "SETUP", /SETUP-HR/);
await settled();
await label("Qty, row 2").fill("2");
await label("Qty, row 2").blur();
await settled();
await setDate("Deliver by", "22-12-2026");
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.waitForURL(/\/sales\/orders\/SAL-ORD/, { timeout: 20000 });
await role("link", { name: "Create delivery" }).waitFor({ timeout: 20000 });
const so = new URL(page.url()).pathname.split("/").pop();
log("2 order:", so, "| create invoice (sales user):", await role("link", { name: "Create invoice" }).count());
await role("link", { name: "Create delivery" }).click();
await role("button", { name: "Save and submit" }).waitFor({ timeout: 20000 });
await settled();
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.waitForURL(/\/sales\/delivery\/DN-/, { timeout: 20000 });
await role("button", { name: "Cancel delivery" }).waitFor({ timeout: 20000 });
const dn = new URL(page.url()).pathname.split("/").pop();
log("3 delivery:", dn, await heading(), "| create invoice (sales user):", await role("link", { name: "Create invoice" }).count());
await page.context().close();

// ── Accounts user: invoice the delivery ──
await login("acct.e2e@example.com");
log("4 accounts: new-invoice button:", await role("link", { name: "New invoice" }).count(), "| tabs:", (await role("tab").allInnerTexts()).map(flat).join(", "));
await page.goto(`${base}/sales/delivery/${dn}`);
await role("link", { name: "Create invoice" }).click();
await page.waitForURL(/\/sales\/invoices\/new\?delivery=/);
await role("button", { name: "Save as draft" }).waitFor({ timeout: 20000 });
await settled();
log("5 mapped invoice:", await heading(), "| customer locked:", await role("combobox", { name: "Customer" }).isDisabled(), "| stock switch:", await page.getByText("Goods leave stock with this invoice").filter({ visible: true }).count());
log("  summary:", await cardText("Summary"));
await role("button", { name: "Save as draft" }).click();
await page.waitForURL(/\/sales\/invoices\/(?!new)/, { timeout: 20000 });
const si = new URL(page.url()).pathname.split("/").pop();
await page.reload();
await role("button", { name: "Save and submit" }).waitFor({ timeout: 20000 });
await settled();
log("6 draft reloaded:", si, await heading());
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.getByText("Balance due").filter({ visible: true }).waitFor({ timeout: 20000 });
await page.waitForTimeout(800);
log("7 submitted:", await heading());
log("  balance:", await cardText("Balance due"));
log("  compliance:", await cardText("Compliance"));
log("  paper:", (await cardText("Tax invoice")).slice(0, 400));
const href = await role("link", { name: "Download PDF" }).getAttribute("href");
log("8 pdf:", await page.evaluate(async (u) => { const r = await fetch(u); const b = await r.arrayBuffer(); return [r.status, r.headers.get("content-type"), b.byteLength + " bytes"].join(" "); }, href));
await page.screenshot({ path: "/pw/si-view.png" });

await page.goto(`${base}/sales/orders/${so}`);
await page.getByText(/Delivered \d+% · Billed/).filter({ visible: true }).waitFor({ timeout: 20000 });
await page.waitForTimeout(800);
log("9 order now:", await heading(), "|", await page.getByText(/Delivered \d+% · Billed/).filter({ visible: true }).innerText(), "| create invoice:", await role("link", { name: "Create invoice" }).count());

// ── Accounts user: a direct invoice that takes stock ──
await page.goto(`${base}/sales/invoices/new`);
await role("button", { name: "Save as draft" }).waitFor({ timeout: 20000 });
await pick("Customer", "Nova", /Nova Systems/);
await settled();
await pick("Item, row 1", "KEYBOARD", /KEYBOARD-W/);
await settled();
await label("Qty, row 1").fill("60");
await label("Qty, row 1").blur();
await settled();
await page.getByText("Goods leave stock with this invoice").filter({ visible: true }).click();
await settled();
log("10 stock switch on:", (await page.getByText(/in stock/i).filter({ visible: true }).allInnerTexts()).map(flat));
await role("button", { name: "Save and submit" }).click();
log("  submit blocked:", flat(await role("alert").filter({ hasText: "Not enough stock" }).innerText()));
await label("Qty, row 1").fill("5");
await label("Qty, row 1").blur();
await settled();
await setDate("Due date", "31-12-2026");
log("11 summary:", await cardText("Summary"));
await role("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.getByText("Balance due").filter({ visible: true }).waitFor({ timeout: 20000 });
await page.waitForTimeout(800);
const si2 = new URL(page.url()).pathname.split("/").pop();
log("12 direct invoice:", si2, await heading(), "|", (await cardText("Tax invoice")).match(/Due date \d+ \w+ \d{4}/)?.[0]);
log("  cancel button (accounts user):", await role("button", { name: "Cancel invoice" }).count());
await page.context().close();
await login("mgr.e2e@example.com");
await page.goto(`${base}/sales/invoices/${si2}`);
await role("button", { name: "Cancel invoice" }).waitFor({ timeout: 20000 });
await role("button", { name: "Cancel invoice" }).click();
await confirmWith("Cancel invoice");
await page.getByText("This invoice is cancelled").filter({ visible: true }).waitFor({ timeout: 20000 });
log("13 cancelled:", await heading(), "|", await cardText("Balance due"));

await page.goto(`${base}/sales/invoices`);
await page.waitForTimeout(2500);
log("14 list:", (await role("table", { name: "Invoices" }).locator("tbody tr").allInnerTexts()).map(flat));
log("  tabs:", (await role("tab").allInnerTexts()).map(flat).join(", "));
await page.screenshot({ path: "/pw/si-list.png" });
await page.context().close();

// ── Sales user reads the invoice ──
await login("sales.e2e@example.com", "/sales/orders");
await page.goto(`${base}/sales/invoices/${si}`);
await page.getByText(`Could not open ${si}`).filter({ visible: true }).waitFor({ timeout: 20000 });
log("15 sales user on invoice:", flat(await role("alert").first().innerText()));
problems.splice(0, problems.length, ...problems.filter((p) => !p.startsWith("sales.e2e@example.com: Failed to load resource: the server responded with a status of 403")));

log("problems:", problems.length ? problems : "none");
await browser.close();

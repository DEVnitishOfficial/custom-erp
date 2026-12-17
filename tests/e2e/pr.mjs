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

await login("stock.e2e@example.com", "/buying/receipts");
await role("table", { name: "Expected goods" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(2000);
log("1 expected:", await rowsOf("Expected goods"), "| stock user new receipt:", await role("link", { name: "New receipt" }).count());
await page.goto(`${base}/buying/orders`);
await page.waitForTimeout(2000);
log("  stock user new order:", await role("link", { name: "New order" }).count());
const po = (await rowsOf("Purchase orders")).find((r) => r.includes("Apex")).split(" ")[0];
await page.goto(`${base}/buying/orders/${po}`);
await role("button", { name: "Orders" }).or(role("link", { name: "Orders" })).first().waitFor({ timeout: 30000 });
await page.waitForTimeout(1500);
log("  stock user receive button:", await role("link", { name: "Receive goods" }).count());
await page.context().close();
await login("buy.e2e@example.com", `/buying/orders/${po}`);
await role("link", { name: "Receive goods" }).click();
await page.waitForURL(/receipts\/new\?order=/);
await role("button", { name: "Confirm receipt" }).waitFor({ timeout: 30000 });
await settled();
log("2 mapped:", await heading(), "| rows:", await rowsOf("Items"), "| supplier locked:", await role("combobox", { name: "Supplier" }).isDisabled());
await label("Accepted, row 1").fill("8");
await label("Accepted, row 1").blur();
await label("Rejected, row 1").fill("2");
await label("Rejected, row 1").blur();
await settled();
await label("Supplier challan").fill("CH-4471");
log("3 partial:", await rowsOf("Items"), "|", await cardText("Summary"));
await role("button", { name: "Confirm receipt" }).click();
log("4 no rejected wh:", flat(await page.getByText("Rejected goods need a warehouse").filter({ visible: true }).innerText()));
await pick("Rejected goods go to", "Rejected", /Rejected Goods/);
await role("button", { name: "Confirm receipt" }).click();
await confirmWith("Confirm receipt");
await role("button", { name: "Cancel receipt" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
const pr = new URL(page.url()).pathname.split("/").pop();
log("5 submitted:", pr, await heading(), "| rows:", await rowsOf("Items"), "|", await cardText("Summary"));
await page.goto(`${base}/buying/orders/${po}`);
await page.getByText(/Received \d+% · Billed/).filter({ visible: true }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
log("6 order:", await heading(), "|", flat(await page.getByText(/Received \d+% · Billed/).filter({ visible: true }).innerText()), "| receive button:", await role("link", { name: "Receive goods" }).count());
await page.goto(`${base}/buying/receipts`);
await page.waitForTimeout(2500);
log("7 list:", await rowsOf("Goods receipt"), "| expected:", await rowsOf("Expected goods"));
await page.screenshot({ path: "/pw/pr-list.png" });
await page.goto(`${base}/buying/receipts/${pr}`);
await role("button", { name: "Cancel receipt" }).waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
await page.screenshot({ path: "/pw/pr-view.png", fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(800);
log("8 mobile overflow:", await page.evaluate(() => document.documentElement.scrollWidth));
log("problems:", problems.length ? problems : "none");
await browser.close();

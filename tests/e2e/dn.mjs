import { chromium } from "playwright";
const base = "http://localhost:8080";
const browser = await chromium.launch({ args: [`--host-resolver-rules=${process.env.MAP}`] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
page.setDefaultNavigationTimeout(90000);
const problems = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
page.on("dialog", (d) => d.accept());
const log = (...a) => console.log(...a);
const flat = (t) => t.replace(/\s+/g, " ").trim();
// Next.js keeps recently visited pages mounted but hidden: only look at what is shown.
const label = (name) => page.getByLabel(name).filter({ visible: true });
const role = (r, opts) => page.getByRole(r, opts).filter({ visible: true });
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
const stockNotes = async () => (await page.getByText(/in stock/i).filter({ visible: true }).allInnerTexts()).map(flat);
const items = async () => (await role("table", { name: "Items" }).locator("tbody tr").allInnerTexts()).map(flat);
async function setDate(name, value) {
  await label(name).fill(value);
  await label(name).press("Tab");
  await page.keyboard.press("Escape");
}
async function submitDialog(name) {
  await page.getByRole("alertdialog").getByRole("button", { name }).click();
}

await page.goto(`${base}/sales/delivery`);
await label("Email or user name").fill("sales.e2e@example.com");
await label("Password").fill("Sales-Test-2026!");
await role("button", { name: "Log in" }).click();
await page.waitForURL("**/sales/delivery");
await page.waitForTimeout(2500);
log("1 delivery page:", await page.getByText("Nothing to deliver").isVisible(), "| tabs:", (await role("tab").allInnerTexts()).map(flat).join(", "));

await page.goto(`${base}/sales/orders/new`);
await pick("Customer", "Kiran", /Kiran Retail/);
await settled();
await pick("Item, row 1", "CHAIR", /CHAIR-ERGO/);
await settled();
await label("Qty, row 1").fill("60");
await label("Qty, row 1").blur();
await role("button", { name: "Add line" }).click();
await pick("Item, row 2", "SETUP", /SETUP-HR/);
await settled();
await label("Qty, row 2").fill("2");
await label("Qty, row 2").blur();
await settled();
await setDate("Deliver by", "20-12-2026");
await role("button", { name: "Save and submit" }).click();
await submitDialog("Submit");
await page.waitForURL(/\/sales\/orders\/SAL-ORD/, { timeout: 20000 });
await role("link", { name: "Create delivery" }).waitFor({ timeout: 20000 });
const so = new URL(page.url()).pathname.split("/").pop();
log("2 order submitted:", so);

await role("link", { name: "Create delivery" }).click();
await page.waitForURL(/\/sales\/delivery\/new\?order=/);
await role("button", { name: "Save as draft" }).waitFor({ timeout: 20000 });
await settled();
log("3 mapped delivery:", await heading());
log("  rows:", await items());
log("  stock notes:", await stockNotes(), "| customer locked:", await role("combobox", { name: "Customer" }).isDisabled());

await role("button", { name: "Save and submit" }).click();
log("4 submit blocked:", flat(await role("alert").filter({ hasText: "Not enough stock" }).innerText()));

await label("Qty, row 1").fill("40");
await label("Qty, row 1").blur();
await settled();
log("5 qty 40:", await stockNotes(), "| input:", await label("Qty, row 1").inputValue());
await page.waitForTimeout(2000);
log("  2 s later:", await stockNotes(), "| input:", await label("Qty, row 1").inputValue());
await pick("Warehouse", "Finished", /Finished Goods/);
await settled();
log("6 Finished Goods:", await stockNotes());
await pick("Warehouse", "Stores", /Stores/);
await settled();
log("7 back to Stores:", await stockNotes());

await label("Transporter").fill("Speedy Logistics");
await label("Vehicle number").fill("dl01ab1234");

await role("button", { name: "Save as draft" }).click();
await page.waitForURL(/\/sales\/delivery\/DN-/, { timeout: 20000 });
const dn = new URL(page.url()).pathname.split("/").pop();
await page.reload();
await role("button", { name: "Save and submit" }).waitFor({ timeout: 20000 });
await settled();
log("9 saved and reloaded:", dn, "| stock:", await stockNotes(), "| vehicle:", await label("Vehicle number").inputValue(), "| transporter:", await label("Transporter").inputValue(), "| qty:", await label("Qty, row 1").inputValue());

await role("button", { name: "Save and submit" }).click();
await submitDialog("Submit");
await role("button", { name: "Cancel delivery" }).waitFor({ timeout: 20000 });
await page.waitForTimeout(800);
log("10 submitted:", await heading(), "|", flat(await page.getByText(/Billed \d+%/).filter({ visible: true }).innerText()));
log("  rows:", await items());

await page.goto(`${base}/sales/orders/${so}`);
await role("button", { name: "Put on hold" }).waitFor({ timeout: 20000 });
await page.waitForTimeout(800);
log("11 order after delivery:", await heading(), "|", await page.getByText(/Delivered \d+% · Billed/).filter({ visible: true }).innerText(), "| create delivery:", await role("link", { name: "Create delivery" }).count());

await page.goto(`${base}/sales/delivery`);
await page.waitForTimeout(2500);
log("12 pending:", (await role("table", { name: "Pending deliveries" }).locator("tbody tr").allInnerTexts()).map(flat));
log("  notes:", (await role("table", { name: "Delivery" }).locator("tbody tr").allInnerTexts()).map(flat));
await page.screenshot({ path: "/pw/dn-list.png" });

await role("table", { name: "Pending deliveries" }).locator("tbody tr").first().click();
await page.waitForURL(/\/sales\/delivery\/new\?order=/);
await role("button", { name: "Save as draft" }).waitFor({ timeout: 20000 });
await settled();
log("13 second delivery rows:", await items(), "| stock:", await stockNotes());
await setDate("Dispatch date", "15-12-2026");
await role("button", { name: "Save as draft" }).click();
await page.waitForURL(/\/sales\/delivery\/DN-/, { timeout: 20000 });
await page.reload();
await role("button", { name: "Save and submit" }).waitFor({ timeout: 20000 });
await settled();
log("14 back-dated draft, dispatch date:", await label("Dispatch date").inputValue());
await page.screenshot({ path: "/pw/dn-form.png" });

await page.goto(`${base}/sales/delivery/${dn}`);
await role("button", { name: "Cancel delivery" }).click();
await submitDialog("Cancel delivery");
await page.getByText("This delivery is cancelled").filter({ visible: true }).waitFor({ timeout: 20000 });
log("15 cancelled:", await heading());
await page.goto(`${base}/sales/orders/${so}`);
await role("button", { name: "Put on hold" }).waitFor({ timeout: 20000 });
await page.waitForTimeout(800);
log("16 order after cancel:", await heading(), "|", await page.getByText(/Delivered \d+% · Billed/).filter({ visible: true }).innerText());

log("problems:", problems.length ? problems : "none");
await browser.close();

import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:8080";
const browser = await chromium.launch({ args: process.env.MAP ? [`--host-resolver-rules=${process.env.MAP}`] : [] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultNavigationTimeout(90000);
const problems = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
page.on("dialog", (d) => d.accept());
const log = (...a) => console.log(...a);
const flat = (t) => t.replace(/\s+/g, " ").trim();

async function pick(label, search, option) {
  await page.getByRole("combobox", { name: label }).click();
  await page.keyboard.type(search);
  await page.getByRole("option", { name: option }).first().click();
}
const summary = async () => flat(await page.locator("[data-slot=card]").filter({ hasText: "Summary" }).first().innerText());
async function settled() {
  await page.waitForTimeout(600);
  await page.getByText("Recalculating…").waitFor({ state: "hidden", timeout: 15000 });
  await page.waitForTimeout(300);
}

await page.goto(`${base}/sales/quotations`);
await page.getByLabel("Email or user name").fill("sales.e2e@example.com");
await page.getByLabel("Password").fill("Sales-Test-2026!");
await page.getByRole("button", { name: "Log in" }).click();
await page.waitForURL("**/sales/quotations");
await page.waitForTimeout(1500);
const rows = async () => (await page.getByRole("table", { name: "Quotations" }).locator("tbody tr").allInnerTexts()).map(flat);
log("1 list rows:", await rows());
log("  tabs:", (await page.getByRole("tab").allInnerTexts()).map(flat).join(", "));
log("  breadcrumb:", flat(await page.getByRole("navigation", { name: "Breadcrumb" }).innerText()));

await page.getByRole("link", { name: "New quotation" }).first().click();
await page.waitForURL("**/sales/quotations/new");
await page.getByRole("button", { name: "Save as draft" }).waitFor();
log("2 new page, breadcrumb:", flat(await page.getByRole("navigation", { name: "Breadcrumb" }).innerText()));
await page.getByRole("button", { name: "Save as draft" }).click();
log("3 empty save errors:", await page.getByText("Choose a customer.").isVisible(), await page.getByText("Add at least one item.").isVisible());

await pick("Customer", "Sharma", /Sharma Traders/);
await settled();
await pick("Item, row 1", "CHAIR", /CHAIR-ERGO/);
await settled();
await page.getByLabel("Qty, row 1").fill("2");
await page.getByLabel("Qty, row 1").blur();
await settled();
await page.getByRole("button", { name: "Add line" }).click();
await pick("Item, row 2", "SETUP", /SETUP-HR/);
await settled();
await page.getByLabel("Qty, row 2").fill("3");
await page.getByLabel("Qty, row 2").blur();
await settled();
log("4 Sharma (Delhi) summary:", await summary());
log("  party card:", flat(await page.locator("[data-slot=card]").filter({ hasText: "GSTIN" }).last().innerText()));

await page.getByLabel("Rate, row 1").fill("8000");
await page.getByLabel("Rate, row 1").blur();
await settled();
await pick("Customer", "Kiran", /Kiran Retail/);
await settled();
log("5 Kiran (Maharashtra), rate 8000:", await summary());

await page.getByRole("button", { name: "Save as draft" }).click();
await page.waitForURL(/sales\/quotations\/SAL-QTN/, { timeout: 15000 });
await page.waitForTimeout(1500);
log("6 saved:", new URL(page.url()).pathname, "| heading:", flat(await page.getByRole("heading", { level: 1 }).innerText()));
log("  breadcrumb:", flat(await page.getByRole("navigation", { name: "Breadcrumb" }).innerText()));

await page.reload();
await page.getByRole("button", { name: "Save and submit" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(1000);
log("7 reloaded draft summary:", await summary());
await page.keyboard.press("Escape");

await page.getByRole("button", { name: "Save and submit" }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: "/pw/qtn-submit.png" });
await page.getByRole("alertdialog").getByRole("button", { name: "Submit" }).click();
await page.getByRole("button", { name: "Cancel quotation" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(1000);
log("8 submitted:", flat(await page.locator("header, [data-slot=page-header]").first().innerText()).slice(0, 120));
log("  read-only, no Qty input:", (await page.getByLabel("Qty, row 1").count()) === 0);

await page.getByRole("button", { name: "Cancel quotation" }).click();
await page.getByRole("alertdialog").getByRole("button", { name: "Cancel quotation" }).click();
await page.getByText("This quotation is cancelled").waitFor({ timeout: 15000 });
log("9 cancelled shown");

await page.getByRole("link", { name: "Quotations" }).first().click().catch(async () => page.getByRole("button", { name: "Quotations" }).first().click());
await page.waitForURL("**/sales/quotations");
await page.waitForTimeout(1500);
log("10 list rows:", await rows());
log("  tabs:", (await page.getByRole("tab").allInnerTexts()).map(flat).join(", "));
await page.getByLabel("Search quotations").fill("kiran");
await page.waitForTimeout(1200);
log("11 search kiran:", (await rows()).length, "rows");

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${base}/sales/quotations/new`);
await page.getByRole("button", { name: "Save as draft" }).waitFor();
await page.screenshot({ path: "/pw/qtn-mobile.png", fullPage: true });
await page.goto(`${base}/sales/quotations/NOPE-1`);
await page.waitForTimeout(2500);
log("12 missing quotation:", flat(await page.locator("main").innerText()).slice(0, 160));

log("problems:", problems.length ? problems : "none");
await browser.close();

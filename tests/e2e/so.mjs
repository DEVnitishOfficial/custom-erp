import { chromium } from "playwright";
const base = "http://localhost:8080";
const browser = await chromium.launch({ args: [`--host-resolver-rules=${process.env.MAP}`] });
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
const card = (title) => page.locator("[data-slot=card]").filter({ hasText: title }).first();
const summary = async () => flat(await card("Summary").innerText());
async function settled() {
  await page.waitForTimeout(600);
  await page.getByText("Recalculating…").waitFor({ state: "hidden", timeout: 15000 });
  await page.waitForTimeout(300);
}
const heading = async () => flat(await page.locator("[data-slot=page-header], header").filter({ has: page.getByRole("heading", { level: 1 }) }).first().innerText());
async function confirmWith(name) {
  await page.getByRole("alertdialog").getByRole("button", { name }).click();
}

await page.goto(`${base}/sales/orders`);
await page.getByLabel("Email or user name").fill("sales.e2e@example.com");
await page.getByLabel("Password").fill("Sales-Test-2026!");
await page.getByRole("button", { name: "Log in" }).click();
await page.waitForURL("**/sales/orders");
await page.waitForTimeout(1500);
log("1 orders empty:", await page.getByText("No orders yet").isVisible(), "| tabs:", (await page.getByRole("tab").allInnerTexts()).map(flat).join(", "));

// A submitted quotation to order from.
await page.goto(`${base}/sales/quotations/new`);
await pick("Customer", "Sharma", /Sharma Traders/);
await settled();
await pick("Item, row 1", "CHAIR", /CHAIR-ERGO/);
await settled();
await page.getByLabel("Qty, row 1").fill("2");
await page.getByLabel("Qty, row 1").blur();
await settled();
await page.getByRole("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.getByRole("link", { name: "Make sales order" }).waitFor({ timeout: 15000 });
const qtn = new URL(page.url()).pathname.split("/").pop();
log("2 quotation submitted:", qtn);

await page.getByRole("link", { name: "Make sales order" }).click();
await page.waitForURL(/\/sales\/orders\/new\?quotation=/);
await page.getByRole("button", { name: "Save as draft" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(800);
log("3 mapped order:", await heading());
log("  summary:", await summary());
log("  customer:", flat(await page.getByRole("combobox", { name: "Customer" }).innerText()), "| item:", flat(await page.getByRole("combobox", { name: "Item, row 1" }).innerText()));
log("  breadcrumb:", flat(await page.getByRole("navigation", { name: "Breadcrumb" }).innerText()));

await page.getByRole("button", { name: "Save as draft" }).click();
log("4 no delivery date:", await page.getByText("Choose a delivery date.").isVisible());
await page.getByLabel("Deliver by").fill("24-12-2026");
await page.getByLabel("Deliver by").press("Tab");
await page.keyboard.press("Escape");
await page.getByRole("button", { name: "Save as draft" }).click();
await page.waitForURL(/\/sales\/orders\/SAL-ORD/, { timeout: 15000 });
await page.waitForTimeout(1500);
const so = new URL(page.url()).pathname.split("/").pop();
log("5 saved:", so, "|", await heading());

await page.getByRole("button", { name: "Save and submit" }).click();
await confirmWith("Submit");
await page.getByRole("button", { name: "Put on hold" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(800);
log("6 submitted:", await heading());
log("  progress:", flat(await page.getByRole("list", { name: "Order progress" }).innerText()), "| current:", flat(await page.locator("[aria-current=step]").innerText()));
log("  text:", await page.getByText(/Delivered \d+% · Billed \d+%/).innerText());

await page.goto(`${base}/sales/quotations/${qtn}`);
await page.getByRole("button", { name: "Cancel quotation" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(800);
log("7 quotation now:", await heading(), "| make-order button:", await page.getByRole("link", { name: "Make sales order" }).count());

await page.goto(`${base}/sales/orders/${so}`);
await page.getByRole("button", { name: "Put on hold" }).click();
await page.getByRole("button", { name: "Resume order" }).waitFor({ timeout: 15000 });
log("8 on hold:", await heading(), "| alert:", await page.getByText("This order is on hold").isVisible());
await page.getByRole("button", { name: "Resume order" }).click();
await page.getByRole("button", { name: "Put on hold" }).waitFor({ timeout: 15000 });
log("9 resumed:", await heading());
await page.getByRole("button", { name: "Close", exact: true }).click();
await confirmWith("Close order");
await page.getByRole("button", { name: "Re-open order" }).waitFor({ timeout: 15000 });
log("10 closed:", await heading());
await page.getByRole("button", { name: "Re-open order" }).click();
await page.getByRole("button", { name: "Cancel order" }).waitFor({ timeout: 15000 });
log("11 re-opened:", await heading());
await page.getByRole("button", { name: "Cancel order" }).click();
await confirmWith("Cancel order");
await page.getByText("This order is cancelled").waitFor({ timeout: 15000 });
log("12 cancelled:", await heading());

await page.goto(`${base}/sales/quotations/${qtn}`);
await page.getByRole("button", { name: "Cancel quotation" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(800);
log("13 quotation after cancel:", await heading(), "| make-order button:", await page.getByRole("link", { name: "Make sales order" }).count());

// A blank order, out of state, another warehouse.
await page.goto(`${base}/sales/orders/new`);
await page.getByRole("button", { name: "Save as draft" }).waitFor();
await pick("Customer", "Nova", /Nova Systems/);
await settled();
await pick("Item, row 1", "LAPTOP", /LAPTOP-14/);
await settled();
await page.getByLabel("Deliver by").fill("30-12-2026");
await page.getByLabel("Deliver by").press("Tab");
await page.keyboard.press("Escape");
await pick("Deliver from", "Finished", /Finished Goods/);
log("14 Nova summary:", await summary());
await page.getByRole("button", { name: "Save as draft" }).click();
await page.waitForURL(/\/sales\/orders\/SAL-ORD/, { timeout: 15000 });
await page.reload();
await page.getByRole("button", { name: "Save and submit" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(1000);
log("15 reloaded:", await heading(), "| deliver from:", flat(await page.getByRole("combobox", { name: "Deliver from" }).innerText()), "| deliver by:", await page.getByLabel("Deliver by").inputValue());

await page.goto(`${base}/sales/orders`);
await page.waitForTimeout(2000);
log("16 list:", (await page.getByRole("table", { name: "Sales orders" }).locator("tbody tr").allInnerTexts()).map(flat));
log("  tabs:", (await page.getByRole("tab").allInnerTexts()).map(flat).join(", "));
await page.screenshot({ path: "/pw/so-list.png" });

await page.goto(`${base}/sales/orders/${so}`);
await page.getByText("This order is cancelled").waitFor({ timeout: 15000 });
await page.goto(`${base}/sales/orders/new?quotation=NOPE`);
await page.waitForTimeout(2500);
log("17 bad quotation:", flat(await page.locator("main").innerText()).slice(0, 160));

log("problems:", problems.length ? problems : "none");
await browser.close();

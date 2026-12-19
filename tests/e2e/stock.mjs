// Inventory (Lumen 26–28): Items, Warehouses, Stock ledger, as Item Manager, Stock User and Stock Manager.
//
// Two phases, with a stock transfer in between (made as stock.e2e by the backend helper):
//   node stock.mjs add     item.e2e adds an item and the warehouse "ZZ Pune depot";
//                          itemplus.e2e adds an item with a GST rate and a selling rate
//   bench --site dev.localhost execute custom_erp_backend.zz_e2e.transfer \
//     --args '["CHAIR-ERGO", 5, "Stores - TD", "ZZ Pune depot - TD"]'
//   node stock.mjs view    stock.e2e and stockmgr.e2e read items, warehouses and the ledger
// Before: zz_mkuser.make, and a reorder level of 60 on CHAIR-ERGO in Stores
// (zz_e2e.reorder --args '["CHAIR-ERGO", "Stores - TD", 60, 20]'), so it shows "Low stock".
import { chromium } from "playwright";

const base = "http://localhost:8080";
const phase = process.argv[2] ?? "view";
const browser = await chromium.launch({ args: [`--host-resolver-rules=${process.env.MAP}`] });
const problems = [];
let page;
const log = (...a) => console.log(...a);
const flat = (t) => t.replace(/\s+/g, " ").trim();
const label = (name) => page.getByLabel(name).filter({ visible: true });
const role = (r, opts) => page.getByRole(r, opts).filter({ visible: true });

// Waits until no API call has been running for half a second (covers the 300 ms search delay
// and queries that start after another one), and no table is loading.
let running = new Set();
let lastChange = Date.now();
async function settled() {
  const deadline = Date.now() + 60000;
  while (running.size || Date.now() - lastChange < 500) {
    if (Date.now() > deadline) throw new Error(`still loading: ${[...running].map((r) => r.url().slice(0, 120))}`);
    await page.waitForTimeout(50);
  }
  await page.waitForFunction(() => ![...document.querySelectorAll("table[aria-busy=true]")].some((t) => t.checkVisibility()));
}

async function login(email, path, width = 1280) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 }, acceptDownloads: true });
  page = await ctx.newPage();
  page.setDefaultNavigationTimeout(90000);
  running = new Set();
  const seen = new Set();
  page.on("request", (r) => {
    if (r.url().includes("/api/")) { running.add(r); seen.add(r); lastChange = Date.now(); }
  });
  const done = (r) => { if (seen.has(r)) { running.delete(r); lastChange = Date.now(); } };
  page.on("requestfinished", done);
  page.on("requestfailed", done);
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(`${email}: ${m.text().slice(0, 160)}`);
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  await page.goto(`${base}${path}`);
  await label("Email or user name").fill(email);
  await label("Password").fill("Sales-Test-2026!");
  await role("button", { name: "Log in" }).click();
  await page.waitForURL(`**${path}`);
  lastChange = Date.now();
  await settled();
}
async function pick(name, search, option) {
  await role("combobox", { name }).click();
  await page.keyboard.type(search);
  await role("option", { name: option }).first().click();
}
const rowsOf = async (name) => (await role("table", { name }).locator("tbody tr").allInnerTexts()).map(flat);
const menu = async () => flat(await page.getByRole("navigation", { name: "Main menu" }).first().innerText().catch(() => "?"));
const cards = async () => (await page.locator("[data-slot=card]").filter({ visible: true }).allInnerTexts()).map(flat);
async function waitRows(name) {
  await role("table", { name }).waitFor({ timeout: 60000 });
  lastChange = Date.now();
  await settled();
}

if (phase === "add") {
  // Item Manager: adds items and warehouses, but can't read stock (no Bin permission) or the ledger.
  await login("item.e2e@example.com", "/stock/items");
  await waitRows("Items");
  log("1 item manager menu:", await menu());
  log("  headers:", flat(await role("table", { name: "Items" }).locator("thead").innerText()));
  log("  rows:", await rowsOf("Items"));
  await role("button", { name: "Add item" }).first().click();
  const dialog = page.getByRole("dialog");
  log("  dialog fields:", flat(await dialog.innerText()).slice(0, 300));
  await dialog.getByRole("button", { name: "Add item" }).click();
  log("  empty submit:", flat(await dialog.innerText()).match(/Enter a code[^.]*\.|Enter the item's name\.|Pick an item group\./g));
  await label("Item code").fill("ZZ-STAND");
  await label("Item name").fill("ZZ Monitor Stand");
  await pick("Item group", "Products", /^Products/);
  await pick("HSN/SAC", "940320", /940320/);
  await dialog.getByRole("button", { name: "Add item" }).click();
  await page.waitForURL("**/stock/items/ZZ-STAND", { timeout: 30000 });
  lastChange = Date.now();
  await settled();
  log("2 item page:", flat(await role("heading", { level: 1 }).first().innerText()), "|", (await cards()).join(" || "));
  await page.screenshot({ path: "stock-item-new.png", fullPage: true });

  await page.goto(`${base}/stock/warehouses`);
  await page.locator("[data-slot=card]").filter({ visible: true }).first().waitFor({ timeout: 60000 });
  lastChange = Date.now();
  await settled();
  log("3 warehouses (item manager):", await cards());
  await role("button", { name: "Add warehouse" }).first().click();
  await settled();
  log("  default parent:", flat(await role("combobox", { name: "Under" }).innerText()));
  await label("Warehouse name").fill("ZZ Pune depot");
  await page.getByRole("dialog").getByRole("button", { name: "Add warehouse" }).click();
  await page.getByText(/Warehouse .* added/).first().waitFor({ timeout: 30000 });
  lastChange = Date.now();
  await settled();
  log("  after add:", (await cards()).map((c) => c.slice(0, 40)));

  // Item Manager who also sets prices and reads tax templates: both extra fields.
  await login("itemplus.e2e@example.com", "/stock/items");
  await waitRows("Items");
  await role("button", { name: "Add item" }).first().click();
  await label("Item code").fill("ZZ-LAMP");
  await label("Item name").fill("ZZ Desk Lamp");
  await pick("Item group", "Products", /^Products/);
  await pick("HSN/SAC", "940520", /940520|9405/);
  await pick("GST rate", "GST 12", /GST 12%/);
  await label("Selling rate").fill("1250");
  await page.getByRole("dialog").getByRole("button", { name: "Add item" }).click();
  await page.waitForURL("**/stock/items/ZZ-LAMP", { timeout: 30000 });
  lastChange = Date.now();
  await settled();
  log("3b priced item:", (await cards()).join(" || "));
  const prices = await page.evaluate(async () => {
    const q = new URLSearchParams({
      doctype: "Item Price",
      fields: JSON.stringify(["price_list", "price_list_rate", "currency"]),
      filters: JSON.stringify({ item_code: "ZZ-LAMP" }),
    });
    return (await (await fetch(`/api/method/frappe.client.get_list?${q}`)).json()).message;
  });
  log("  item price:", JSON.stringify(prices));
}

if (phase === "view") {
  // Stock User: stock figures, low stock, ledger; no add buttons.
  await login("stock.e2e@example.com", "/stock/items");
  await waitRows("Items");
  log("4 stock user menu:", await menu());
  log("  tabs:", flat(await role("tablist", { name: "Kind of item" }).innerText()));
  log("  add button:", await role("button", { name: "Add item" }).count());
  log("  rows:", await rowsOf("Items"));
  await page.screenshot({ path: "stock-items.png", fullPage: true });
  await label("Search items").fill("9403");
  lastChange = Date.now();
  await settled();
  log("  search 9403:", await rowsOf("Items"));
  await label("Search items").fill("");
  lastChange = Date.now();
  await settled();
  await role("tab", { name: /Services/ }).click();
  lastChange = Date.now();
  await settled();
  log("  services tab:", await rowsOf("Items"));
  await role("tab", { name: /All/ }).click();
  lastChange = Date.now();
  await settled();

  await role("row", { name: /Ergonomic Office Chair/ }).first().click();
  await page.waitForURL("**/stock/items/CHAIR-ERGO");
  await waitRows("Stock by warehouse");
  log("5 chair:", flat(await role("heading", { level: 1 }).first().innerText()), "|", flat(await page.locator("[data-slot=badge]").filter({ visible: true }).first().innerText()));
  log("  stats:", flat(await page.locator("dl").filter({ visible: true }).first().innerText()));
  log("  by warehouse:", await rowsOf("Stock by warehouse"));
  await page.screenshot({ path: "stock-item-chair.png", fullPage: true });

  // The button on the item page; the menu has a "Stock ledger" link too.
  await page.locator('a[href="/stock/ledger?item=CHAIR-ERGO"]').filter({ visible: true }).click();
  await page.waitForURL("**/stock/ledger?item=CHAIR-ERGO");
  await waitRows("Stock ledger");
  log("6 ledger (chair):", await rowsOf("Stock ledger"));
  const download = page.waitForEvent("download", { timeout: 15000 });
  await role("button", { name: "Export" }).click();
  const file = await download;
  log("  export:", file.suggestedFilename());
  await page.screenshot({ path: "stock-ledger.png", fullPage: true });

  // Through the menu, not a reload: the ledger stays mounted and must still take the new filter.
  await role("link", { name: "Warehouses" }).click();
  await page.waitForURL("**/stock/warehouses");
  await page.locator("[data-slot=card]").filter({ visible: true }).first().waitFor({ timeout: 60000 });
  lastChange = Date.now();
  await settled();
  log("7 warehouses:", await cards());
  log("  add button:", await role("button", { name: "Add warehouse" }).count());
  await page.screenshot({ path: "stock-warehouses.png", fullPage: true });
  await page.locator("[data-slot=card]").filter({ hasText: "ZZ Pune depot" }).getByRole("link", { name: "Stock ledger" }).click();
  await page.waitForURL("**/stock/ledger?warehouse=*");
  await waitRows("Stock ledger");
  log("8 ledger (pune):", await rowsOf("Stock ledger"));
  await pick("Item", "CHAIR", /CHAIR-ERGO/);
  lastChange = Date.now();
  await settled();
  log("  with the item too (opening row):", await rowsOf("Stock ledger"));

  // Mobile width.
  await login("stock.e2e@example.com", "/stock/items", 390);
  await waitRows("Items");
  log("9 mobile rows:", await rowsOf("Items"));
  await page.screenshot({ path: "stock-items-mobile.png", fullPage: true });

  // Stock Manager: reads items, warehouses and stock, but not the Stock Ledger report.
  await login("stockmgr.e2e@example.com", "/stock/items");
  await waitRows("Items");
  log("10 stock manager menu:", await menu());
  log("  rows:", (await rowsOf("Items")).slice(0, 3));

  // Item Manager: the menu (no ledger), and an item page without stock figures.
  await login("item.e2e@example.com", "/stock/items/CHAIR-ERGO");
  await page.getByText("Details").first().waitFor({ timeout: 60000 });
  lastChange = Date.now();
  await settled();
  log("11 item manager menu:", await menu());
  log("  chair page:", (await cards()).join(" || "), "| ledger button:", await page.locator('a[href*="/stock/ledger"]').filter({ visible: true }).count());
}

log("console problems:", problems.length ? problems : "none");
await browser.close();

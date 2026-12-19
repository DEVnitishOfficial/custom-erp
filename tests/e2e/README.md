# Browser test scripts (Playwright)

These scripts click through our screens in a real browser, as users who have only the standard ERPNext role for each job. They were used to check every screen before it was merged, and to run the end-to-end example described in [docs/12 – Status and handover](../../docs/12-status-and-handover.md#the-end-to-end-example).

They are **reference scripts, not a test suite yet**: they don't run in CI. Each one prints what it checked and ends with a list of browser console problems. Some steps fail on purpose to check an error message (a 404 or a 500 in the output can be expected; read the script).

Making them a proper suite (Playwright Test, fixtures, CI) is listed as open work in docs/12.

## What each script checks

| Script | Users | What it does |
| --- | --- | --- |
| `qtn.mjs` | sales | Quotation: create, GST from ERPNext, save, submit, cancel; list tabs; mobile width |
| `so.mjs` | sales | Sales Order from a quotation and blank: deliver-by date, warehouse, progress, hold, close, cancel |
| `dn.mjs` | sales | Delivery Note from an order: stock per row, partial delivery, cancel. **Needs the 50 CHAIR-ERGO of the sample opening stock**, so reset the data first |
| `si.mjs` | sales, acct, mgr | Sales Invoice from an order and a delivery: role rules (sales users can't see it), paper view, PDF, cancel only by Accounts Manager |
| `pay.mjs` | acct | Receivables: receive a payment against several invoices, record payment from an invoice, cancel |
| `po.mjs` | buy, pmaster | Suppliers (add only for Purchase Master Manager) and Purchase Orders |
| `pr.mjs` | buy, stock | Goods receipt: accepted and rejected quantities, rejected warehouse |
| `bill.mjs` | buy, acct, buyacct | Bills: no TDS below threshold, TDS 10% on consulting, bill no./date required, pay from the bill, Payables totals |
| `stock.mjs` | item, itemplus, stock, stockmgr | Inventory, in two phases (`add`, then `zz_e2e.transfer`, then `view`; see the top of the script): add an item and a warehouse, GST and selling rate by role, stock and low stock, ledger filters, opening row and export, mobile width |
| `reports.mjs` | acct, mgr, audit, buy, sales | Reports: every figure against the GL Entry and invoice tables, drill down, export, periods, net and gross, roles, mobile width. After the end-to-end example; needs `zz_e2e.unpaid` and `books.json` (see the top of the script) |
| `cycle-buy.mjs` | buy, acct, buyacct | The buying half of the end-to-end example (needs `zz_e2e.setup` first) |
| `cycle-sell.mjs` | sales, acct | The selling half of the example (needs `zz_e2e.manufacture` first) |

## Test users and example data (backend helpers)

`backend-helpers/` has two Python files that run inside our Frappe app. They are **not** part of the app: copy one into `custom_erp_backend/custom_erp_backend/` while you use it, then delete it again. Don't commit them to the backend repo.

- `zz_mkuser.py`
  - `make`: creates the local test users `sales.e2e@example.com`, `acct.e2e@…`, `mgr.e2e@…`, `buy.e2e@…`, `pmaster.e2e@…`, `stock.e2e@…`, `buyacct.e2e@…`, `mfg.e2e@…`, `item.e2e@…`, `itemplus.e2e@…`, `stockmgr.e2e@…` and `audit.e2e@…`, each with only its ERPNext roles. They share one dev-only password, set in the file and used by the scripts.
  - `drop`: cancels and deletes every document those users created, then deletes the users.
- `zz_e2e.py`
  - `setup`: raw materials (WOOD-TOP, STEEL-LEG, SCREW-KIT), the finished STUDY-TABLE and its BOM.
  - `manufacture`: a Work Order for 10 tables, then the material transfer and the manufacture, as `mfg.e2e`.
  - `report`: what the cycle posted: GL by account, trial balance, P&L, and stock ledger against the stock accounts.
  - `transfer`, `reorder`, `stock_balance`: for `stock.mjs`: move stock between warehouses, set a reorder level (0 removes it), and compare ERPNext's Stock Balance report with the Bins our screens read.
  - `unpaid`, `books`: for `reports.mjs`: unpaid invoices and bills of different ages, and the books read straight from the tables, as JSON.

Run them from your laptop terminal (dev container running):

```bash
APP=development/frappe-bench/apps/custom_erp_backend/custom_erp_backend
cp tests/e2e/backend-helpers/zz_mkuser.py $APP/
docker exec -w /workspace/development/frappe-bench custom-erp_devcontainer-frappe-1 \
  bench --site dev.localhost execute custom_erp_backend.zz_mkuser.make
# ... run the scripts ...
docker exec -w /workspace/development/frappe-bench custom-erp_devcontainer-frappe-1 \
  bench --site dev.localhost execute custom_erp_backend.zz_mkuser.drop
rm $APP/zz_mkuser.py
```

They expect the sample data (`custom_erp_backend.dev.sample_data.create`, see the README) on a site whose setup wizard is done.

## How to run a script

The scripts run in a throwaway Node container on the dev containers' network, so no browser or Node install is needed on your laptop. `localhost` inside it is pointed at the `proxy` container.

```bash
cd tests/e2e
docker run --rm --network custom-erp_devcontainer_default \
  -e "MAP=MAP localhost proxy" \
  -v "$PWD":/pw -v custom-erp-e2e-browsers:/root/.cache/ms-playwright -w /pw \
  node:24.24.0-bookworm-slim \
  sh -c 'npm ci --silent && npx playwright install --with-deps chromium-headless-shell >/dev/null && node qtn.mjs'
```

- The named volume `custom-erp-e2e-browsers` keeps the downloaded browser between runs.
- `node_modules/` and the screenshots (`*.png`) written to this folder are ignored by git. They are made by the container's root user. On Linux or WSL, remove them with `docker run --rm -v "$PWD":/pw node:24.24.0-bookworm-slim rm -rf /pw/node_modules` if `rm` refuses.
- The first time a page opens, `next dev` compiles it, which can take 30 seconds. If a script times out at the start, open the pages once with curl or a browser and run it again.
- Next.js keeps visited pages mounted but hidden, so every locator in the scripts uses `.filter({ visible: true })`. Keep doing that in new scripts.

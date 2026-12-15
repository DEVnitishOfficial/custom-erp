# 09 – ERPNext practice, Session 2: buying

**Goal:** buy the raw materials for the 100 bottles we promised in Session 1, and see exactly when stock and money move during buying.

**Who this is for:** team members new to ERPNext who have finished [Session 1](08-erpnext-practice-selling-session-1.md). Use the same test site; this session continues from where Session 1 ended.

**Versions used:** ERPNext v16 + India Compliance on a Frappe Cloud site. Code references point to the v16 source (`erpnext/...`).

> Document numbers in this guide (for example `PUR-ORD-2026-00001`, `PR-26-00001`) are the ones from our run. Yours may look different; that's fine.

---

## 0. Where Session 1 left us

| What | State |
| --- | --- |
| Sales Order | SAL-ORD-2026-00001, 100 × FG-001 @ ₹500, ₹59,000, **To Deliver and Bill**, delivery 27-12-2026 |
| Bottles in stock | 0 (100 only *reserved*) |
| Raw materials in stock | 0 |
| Money moved | ₹0 |

**The open problem:** we promised 100 bottles but have nothing to make them with.

### Why buying comes *after* selling here

ABC works **make-to-order**: like a cake shop that bakes a wedding cake only after the order is confirmed. The Sales Order tells us *what* and *how much* to buy, so we don't buy steel nobody needs.

You can see the shortage in **Stock → Reports → Stock Projected Qty** (filter FG-001):

| Actual | Reserved | Projected |
| --- | --- | --- |
| 0 | 100 | **−100** |

Projected Qty = Actual + Ordered + Requested + Planned − Reserved. A **negative** number means "we promised more than we have or have coming". Buying (this session) and manufacturing (Session 3) bring it back to 0.

(The other style, **make-to-stock**, buys and produces first and sells later from the shelf, like a bakery's daily bread. ERPNext supports both; the documents are the same, only the order changes.)

### The recipe we are buying for

One bottle needs 1 kg steel + 1 cap + 1 box. For 100 bottles:

| Item | Qty | Expected rate | Amount |
| --- | --- | --- | --- |
| RM-001 SS Sheet 304 | 100 Kg | ₹200 | ₹20,000 |
| RM-002 Bottle Cap | 100 Nos | ₹10 | ₹1,000 |
| RM-003 Packaging Box | 100 Nos | ₹15 | ₹1,500 |
| **Net total** | | | **₹22,500** |

---

## 1. The whole buying flow in one picture

```
 Material Request ─► Request for Quotation ─► Supplier Quotation ×2 ─► Comparison ─► Purchase Order
 "we need"           "please quote"           "here's our price"       pick cheaper   "we order"
                                                                                          │
                ┌─────────────────────────────────────────────────────────────────────────┘
                ▼
 Purchase Receipt ─────────► Purchase Invoice ─────────► Payment Entry
 goods arrive                supplier's bill             we pay
 STOCK +100 each             GST + amount owed           amount owed → 0
```

**Which documents touch stock or money?**

| Document | Stock Ledger | General Ledger |
| --- | --- | --- |
| Material Request | – | – |
| Request for Quotation | – | – |
| Supplier Quotation | – | – |
| Purchase Order | – | – |
| **Purchase Receipt** | ✅ +100 each | ✅ stock value |
| **Purchase Invoice** | – (Update Stock off) | ✅ GST + payable |
| **Payment Entry** | – | ✅ bank |

Everything before the Purchase Receipt is paperwork and planning. Planning numbers (Requested Qty, Ordered Qty) change, but nothing physical or financial does.

---

## 2. Material Request (MR): "we need these materials"

**What it is:** an internal note from the store or production team to the purchase team: "buy 100 kg steel, 100 caps and 100 boxes by 18 Dec."

**Terms:**
- **Purpose:** what the request is for. **Purchase** = buy from a supplier. (Others: Material Transfer, Material Issue, Manufacture.)
- **Required By:** the date we need the goods. It must be before the Sales Order delivery date (27-12-2026), leaving time to manufacture.
- **Requested Qty:** a planning number. On submit, it goes up by the MR quantity for each item in that warehouse.

**Steps:**
1. **Buying → Material Request → + Add Material Request.**
   (Alternative: from the Sales Order → **Create → Material Request**, mapper `erpnext/selling/doctype/sales_order/sales_order.py`, `make_material_request`. That works when the *sold* item itself is bought. Here we sell FG-001 but buy its raw materials, so we create the MR by hand.)
2. Fill in:

| Field | Value |
| --- | --- |
| Purpose | **Purchase** |
| Transaction Date | today |
| Required By | `18-12-2026` |
| Set Target Warehouse | **Stores - ABC** |
| Items | RM-001 × 100 Kg, RM-002 × 100 Nos, RM-003 × 100 Nos |

3. **Save → Submit.**

**What submit does** (`erpnext/stock/doctype/material_request/material_request.py`, `on_submit` → `update_requested_qty`): **Requested Qty** +100 for each item in Stores - ABC.

**Check:**
- MR status = **Pending**
- Stock Projected Qty for RM-001: Requested = 100, Projected = 100

---

## 3. Request for Quotation (RFQ): "please send us your price"

**What it is:** one request sent to several suppliers, asking each one to quote for the same items. It contains **no prices**; the suppliers give those.

**Terms:**
- **Suppliers table:** one row per supplier we ask. Each row has an email and a **Send Email** tick box.
- **Email Details section** (Subject, Message for Supplier): appears only **after a Save**, and only when at least one supplier row has Send Email ticked. It's optional.
- **Supplier portal:** a website page where a supplier can fill in their quote themselves.

**Steps:**
1. Open the MR → **Create → Request for Quotation**.
   (Mapper: `erpnext/stock/doctype/material_request/material_request.py`, `make_request_for_quotation`.)
2. Fill in:

| Field | Value |
| --- | --- |
| Suppliers | row 1: **Delhi Steel Traders**, row 2: **National Steel Suppliers** |
| Email ID per row | see the warning below |
| Items | copied from the MR (100 each, Stores - ABC) |
| Message for Supplier | optional, for example "Please quote your best price for delivery by 18-12-2026" |

3. **Save → Submit.**

> **⚠ Email warning.** On submit, every row with an email and **Send Email** ticked gets a real email. For a new email address ERPNext also creates a **Website User** (with a welcome email), a **Contact**, and links them as a supplier portal user (`request_for_quotation.py`, `send_to_supplier`, `update_supplier_contact`). On a test site, either untick **Send Email**, or use only your own addresses. An address that already belongs to a **System User** (for example your own login) is *not* linked to the supplier, so the portal page opens read-only for you. Either way, in this practice we enter the quotes by hand in the next step.

**Check:**
- RFQ status = **Submitted**
- Suppliers table: Quote Status = **Pending** for both

---

## 4. Supplier Quotations (SQ): the two offers

**What it is:** each supplier's answer: their price for our items. We enter both by hand, as if we copied them from the suppliers' emails.

**The two offers:**

| | Delhi Steel Traders (Delhi, 07) | National Steel Suppliers (Haryana, 06) |
| --- | --- | --- |
| RM-001 steel | ₹200 | ₹210 |
| RM-002 cap | ₹10 | ₹12 |
| RM-003 box | ₹15 | ₹16 |
| **Net total** | **₹22,500** | **₹23,800** |
| Tax template (auto) | Input GST **In-state** | Input GST **Out-state** |
| Tax | CGST 9% ₹2,025 + SGST 9% ₹2,025 | IGST 18% ₹4,284 |
| Grand total | ₹26,550 | ₹28,084 |

**Why different taxes?** GST depends on *where the goods move*:
- Delhi → Delhi (same state) = **In-State** → CGST + SGST (9% + 9%).
- Haryana → Delhi (another state) = **Out-State** → IGST 18%.

India Compliance compares the state codes in the supplier's and our company's addresses (07 vs 06) and picks the template.

**Terms:**
- **Input Tax (ITC, Input Tax Credit):** GST *we pay* on purchases. We can subtract it from the GST we collect on sales, so it's an **asset** account (`Input Tax CGST - ABC` sits under Tax Assets), not a cost.
- **Compare on Net Total, not Grand Total.** Because GST comes back to us as ITC, the real cost is the net total.

**Steps (do it twice, once per supplier):**
1. Open the RFQ → **Create → Supplier Quotation** → choose the supplier.
   (Mapper: `erpnext/buying/doctype/request_for_quotation/request_for_quotation.py`, `make_supplier_quotation_from_rfq`.)
2. Enter the rates from the table above. Check that the tax template filled itself in (In-state for Delhi, Out-state for National).
3. **Save → Submit.**

**What submit does** (`erpnext/buying/doctype/supplier_quotation/supplier_quotation.py`, `on_submit`): marks that supplier's row on the RFQ as **Received**.

**Check:**
- Two SQs, both **Submitted**: Delhi ₹26,550 and National ₹28,084
- RFQ Suppliers table: Quote Status = **Received** for both

---

## 5. Compare the offers

**What it is:** a report that puts both quotes side by side, so the purchase team can pick.

**Steps:**
1. **Buying → Reports → Supplier Quotation Comparison.**
2. Filters: Company = ABC Manufacturing, Request for Quotation = your RFQ. Try **Categorize by** "Item" and then "Supplier".

**Check:** Delhi Steel Traders is cheaper on every item (₹200 vs ₹210, ₹10 vs ₹12, ₹15 vs ₹16).

**Decision:** order from **Delhi Steel Traders**. (In real life you would also weigh delivery time, quality and payment terms, not just price.)

> The report creates nothing. It's only for reading.

---

## 6. Purchase Order (PO): "we order"

**What it is:** our official order to the supplier. Like the Sales Order on the selling side, it's a promise on both sides: they deliver, we pay.

**Terms:**
- **Ordered Qty:** a planning number. Goes up on submit, down when the goods are received.
- **% Received / % Billed:** how much of the PO has arrived and how much has been invoiced. Both start at 0.

**Steps:**
1. Open **Delhi Steel Traders' Supplier Quotation** → **Create → Purchase Order**.
   (Mapper: `erpnext/buying/doctype/supplier_quotation/supplier_quotation.py`, `make_purchase_order`. It also carries the link back to the Material Request rows.)
2. Fill or check:

| Field | Value |
| --- | --- |
| Supplier | Delhi Steel Traders |
| Required By | `18-12-2026` |
| Set Target Warehouse | **Stores - ABC** |
| Items | 100 × ₹200 / ₹10 / ₹15 |
| Taxes | Input GST In-state: CGST ₹2,025 + SGST ₹2,025 |
| Grand Total | **₹26,550** |

3. **Save → Submit.**

**What submit does** (`erpnext/buying/doctype/purchase_order/purchase_order.py`, `on_submit`):
1. `update_prevdoc_status`: MR → **Ordered**
2. `update_requested_qty`: Requested Qty back to 0
3. `update_ordered_qty`: Ordered Qty +100 for each item

**Check:**
- PO status = **To Receive and Bill**
- MR status = **Ordered**
- Stock Projected Qty for RM-001: Requested 0, **Ordered 100**, Projected 100

---

## 7. Purchase Receipt (PR): the goods arrive

**What it is:** the truck arrives, the store keeper counts the goods and puts them in Stores - ABC. **This is the first document in the story that moves stock and money.**

**Terms:**
- **Accepted / Rejected Qty:** you can reject damaged items. Today we accept all 100.
- **Supplier Delivery Note:** the challan number the driver hands over.
- **Valuation Rate:** what one unit is worth in our stock (₹200 / ₹10 / ₹15).
- **Stock Received But Not Billed (SRBNB):** a temporary "waiting" account. We *have* the goods, but the supplier's bill hasn't come yet.
- **Perpetual inventory:** every stock movement also posts to the General Ledger at the same moment. It's on by default for new companies.

**Steps:**
1. Open the PO → **Create → Purchase Receipt**.
   (Mapper: `erpnext/buying/doctype/purchase_order/purchase_order.py`, `make_purchase_receipt`.)
2. Fill or check:

| Field | Value |
| --- | --- |
| Posting Date | today |
| Supplier Delivery Note | `DST-DC-501` |
| Accepted Warehouse | **Stores - ABC** |
| Items | Received 100 / Accepted 100 / Rejected 0, for each row |
| Rates | ₹200 / ₹10 / ₹15 (from the PO) |
| Grand Total | ₹26,550 |

3. **Save → Submit.**

**What submit does** (`erpnext/stock/doctype/purchase_receipt/purchase_receipt.py`, `on_submit`):
1. `update_prevdoc_status`: PO % Received → 100
2. `update_stock_ledger`: **+100** of each item in Stores - ABC
3. `make_gl_entries`: the accounting entries below

**Accounting entries:**

```
Account                                   Debit      Credit
Stock In Hand - ABC                     22,500          —     ← our stock is worth more
Stock Received But Not Billed - ABC         —      22,500     ← "we owe for goods, bill pending"
```

**Where is the GST?** Not here. The GST rows are *"Total"* taxes, not *"Valuation"* taxes, so they don't add to the stock value. GST is booked on the Purchase Invoice. That's why the PR posts **₹22,500**, not ₹26,550.

**Check** (on the submitted PR, use the **View** menu at the top right):
- **View → Stock Ledger:** 3 rows, In Qty 100 each, Stores - ABC, incoming rate ₹200 / ₹10 / ₹15
- **View → Accounting Ledger:** the 2 rows above, ₹22,500 each, total debit = total credit
- PR status = **To Bill**
- PO status = **To Bill**, % Received = 100

**If the Accounting Ledger is empty:** check **Company → Stock and Manufacturing → Enable Perpetual Inventory**.

---

## 8. Purchase Invoice (PI): the supplier's bill

**What it is:** the supplier's tax invoice, entered in our system. It records **how much we owe** and **how much GST we can claim back**.

**Terms:**
- **Supplier Invoice No / Date:** the number and date printed on the supplier's bill. Needed for GST returns: the supplier reports the same number, and the GST portal matches the two.
- **Creditors - ABC:** the payable account, "money we owe suppliers".
- **Update Stock:** if ticked, the invoice also moves stock (used when there's no separate Purchase Receipt). We **leave it off**, because the PR already moved the stock.
- **Outstanding Amount:** how much of the invoice is still unpaid.

**Steps:**
1. Open the PR → **Create → Purchase Invoice**.
   (Mapper: `erpnext/stock/doctype/purchase_receipt/purchase_receipt.py`, `make_purchase_invoice`. You can also create it from the PO with `purchase_order.py`, `make_purchase_invoice`; either way the rows stay linked.)
2. Fill or check:

| Field | Value |
| --- | --- |
| Supplier | Delhi Steel Traders |
| Posting Date | today |
| **Supplier Invoice No** | `DST/INV/2026/101` |
| Supplier Invoice Date | today |
| Update Stock | ☐ unticked |
| Items | 100 × ₹200 / ₹10 / ₹15, Total ₹22,500 |
| Taxes | Input GST In-state: CGST ₹2,025 + SGST ₹2,025 |
| Grand Total | **₹26,550** |

3. **Save → Submit.**

**What submit does** (`erpnext/accounts/doctype/purchase_invoice/purchase_invoice.py`, `on_submit`):
1. `update_prevdoc_status`: PO % Billed → 100
2. `update_billing_status_in_pr`: PR % Billed → 100
3. `make_gl_entries`: built from `make_supplier_gl_entry`, `make_item_gl_entries` and `make_tax_gl_entries`

**Accounting entries:**

```
Account                                   Debit      Credit
Stock Received But Not Billed - ABC     22,500          —     ← waiting account cleared
Input Tax CGST - ABC                     2,025          —     ← GST we can claim back
Input Tax SGST - ABC                     2,025          —
Creditors - ABC (Delhi Steel Traders)       —      26,550     ← we owe the supplier
```

SRBNB was credited ₹22,500 at the PR and is now debited ₹22,500, so it's back to **0**. That's its whole job: bridge the gap between "goods arrived" and "bill arrived".

**Check:**
- PI status = **Unpaid** (or **Overdue** if the Due Date has passed)
- **View → Accounting Ledger:** the 4 rows above, total debit = total credit = ₹26,550
- PR status = **Completed**
- PO status = **Completed** (100% received, 100% billed)
- Optional: **Accounting → Reports → Accounts Payable** → Delhi Steel Traders, outstanding ₹26,550

> **Reading the General Ledger report:** the **Balance** column is a *running* total down the rows (for example −26,550 → −4,050 → −2,025 → 0). It's not each account's own balance. Ending at 0 proves debit = credit.

---

## 9. Payment Entry (PE): we pay the supplier

**What it is:** money leaves our bank account and goes to the supplier. After this we owe them nothing.

**Terms:**
- **Payment Type = Pay:** money goes **out** to a supplier. (**Receive** is used for money from customers, in Session 3.)
- **Account Paid From:** our bank (HDFC Bank - ABC). **Account Paid To:** Creditors - ABC.
- **Reference No / Date:** the bank's transaction number (for example the NEFT/UTR number). It's required when paying from a Bank account.
- **Allocated Amount:** how much of this payment is set against which invoice.

**Steps:**
1. Open the PI → **Create → Payment**.
   (Mapper: `erpnext/accounts/doctype/payment_entry/payment_entry.py`, `get_payment_entry`.)
2. Fill or check:

| Field | Value |
| --- | --- |
| Payment Type | **Pay** |
| Party Type / Party | Supplier / Delhi Steel Traders |
| Mode of Payment | any bank mode, for example Wire Transfer |
| Account Paid From | **HDFC Bank - ABC** |
| Account Paid To | Creditors - ABC |
| Paid Amount | **₹26,550** |
| Reference No / Date | `NEFT-0001` / today |
| References table | the PI, Outstanding ₹26,550, **Allocated ₹26,550** |

3. **Save → Submit.**

**What submit does** (`erpnext/accounts/doctype/payment_entry/payment_entry.py`, `on_submit`):
1. `make_gl_entries`: party row (Creditors) and bank row (HDFC Bank)
2. `update_outstanding_amounts`: PI outstanding ₹26,550 → **₹0**

**Accounting entries:**

```
Account                                   Debit      Credit
Creditors - ABC (Delhi Steel Traders)   26,550          —     ← we no longer owe them
HDFC Bank - ABC                              —      26,550     ← money leaves the bank
```

**Check:**
- PE status = **Submitted**, Payment Type **Pay**
- **View → Accounting Ledger:** the 2 rows above
- PI status = **Paid**
- Accounts Payable report: Delhi Steel Traders no longer appears

> HDFC Bank now shows **−₹26,550**, because we never put opening money in the bank. On a test site that's fine. On a real site you would post an opening balance first.

---

## 10. End of Session 2: where we stand

```
MR ──► RFQ ──► SQ ×2 ──► compare ──► PO ──► PR ──────────────► PI ───────────────► PE
need   ask     offers    pick Delhi  order  goods arrive        bill arrives         pay
                                            Dr Stock    22,500  Dr SRBNB    22,500   Dr Creditors 26,550
                                            Cr SRBNB    22,500  Dr ITC       4,050   Cr Bank      26,550
                                                                Cr Creditors 26,550
```

**Document status:**

| Document | Status |
| --- | --- |
| Material Request | Ordered |
| Request for Quotation | Submitted (both quotes Received) |
| Supplier Quotations | Submitted (Delhi chosen) |
| Purchase Order | Completed |
| Purchase Receipt | Completed |
| Purchase Invoice | Paid |
| Payment Entry | Submitted |

**Balances left in the books** (SRBNB and Creditors are back to 0):

| Account | Balance | Meaning |
| --- | --- | --- |
| Stock In Hand - ABC | Dr ₹22,500 | raw materials in Stores |
| Input Tax CGST + SGST - ABC | Dr ₹4,050 | GST we can claim back |
| HDFC Bank - ABC | Cr ₹26,550 | money paid out |

**Stock:**

| Item | Stores - ABC | Value |
| --- | --- | --- |
| RM-001 SS Sheet 304 | 100 Kg | ₹20,000 |
| RM-002 Bottle Cap | 100 Nos | ₹1,000 |
| RM-003 Packaging Box | 100 Nos | ₹1,500 |
| FG-001 SS Water Bottle 1L | 0 | – |

**Still open:** we have the materials but still no bottles. **Session 3 (Manufacturing)** turns them into 100 bottles, delivers them to XYZ Retail Store, and bills them.

---

## 11. Common traps (summary)

| Trap | What to do |
| --- | --- |
| "Message for Supplier" missing on the RFQ | It's in the **Email Details** section, which appears after a Save when a supplier row has **Send Email** ticked. It's optional |
| RFQ sends real emails and creates website users | On a test site, untick **Send Email** or use only your own addresses |
| Supplier portal opens read-only for your own email | Your login is a System User, so it isn't linked to the supplier. Enter Supplier Quotations by hand |
| Comparing suppliers on Grand Total | Compare on **Net Total**: the GST comes back as Input Tax Credit |
| Wrong GST type (IGST instead of CGST + SGST, or the reverse) | Check the **state** in the supplier's address and in the company address |
| Expecting stock or money to move at the MR, RFQ, SQ or PO | They don't. Stock and money first move at the **Purchase Receipt** |
| PR posts ₹22,500, not ₹26,550 | Correct: GST is booked at the Purchase Invoice |
| Ticking **Update Stock** on a PI made from a PR | Leave it off, or the stock is counted twice |
| Missing Supplier Invoice No | Fill it in: GST returns match on it |
| Negative bank balance after paying | Expected on a test site with no opening balance |

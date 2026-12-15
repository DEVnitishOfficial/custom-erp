# 10 – ERPNext practice, Session 3: manufacturing, delivery and billing

**Goal:** turn the raw materials from Session 2 into 100 bottles, deliver them to the customer, bill them (with an e-Way Bill and an e-Invoice in sandbox mode), and receive the payment. By the end, the whole business story from Session 1 is closed.

**Who this is for:** team members new to ERPNext who have finished [Session 1](08-erpnext-practice-selling-session-1.md) and [Session 2](09-erpnext-practice-buying-session-2.md). Use the same test site; this session continues from where Session 2 ended.

**Versions used:** ERPNext v16 + India Compliance on a Frappe Cloud site. Code references point to the v16 source (`erpnext/...`, `india_compliance/...`).

> Document numbers in this guide (for example `MFG-WO-2026-00001`, `DN-26-00001`) are the ones from our run. Yours may look different; that's fine.

---

## 0. Where Session 2 left us

| What | State |
| --- | --- |
| Sales Order | SAL-ORD-2026-00001, 100 × FG-001 @ ₹500, ₹59,000, **To Deliver and Bill** |
| Raw materials in Stores - ABC | 100 kg steel, 100 caps, 100 boxes, worth ₹22,500 |
| Bottles in stock | 0 |
| Supplier | fully paid (₹26,550) |

**The open problem:** we have the materials but no bottles, and the customer is waiting.

---

## 1. The whole flow in one picture

```
 BOM ──► Work Order ──► Material Transfer ──► Manufacture ──► Delivery Note ──► Sales Invoice ──► Payment Entry
 recipe  "make 100"     Stores → WIP          WIP → Finished   bottles leave     bill the          customer pays
                                                Goods                            customer
                                                                                 (+ e-Way Bill
                                                                                  + e-Invoice)
```

**The three warehouses** are like three rooms in the factory:

```
 Stores - ABC  ──(transfer)──►  Work In Progress - ABC  ──(manufacture)──►  Finished Goods - ABC  ──(deliver)──►  customer
 raw materials                  on the shop floor                           bottles ready to ship
```

**Which documents touch stock or money?**

| Document | Stock Ledger | General Ledger |
| --- | --- | --- |
| BOM | – | – |
| Work Order | – (planning numbers only) | – |
| Stock Entry: Material Transfer for Manufacture | ✅ Stores −100, WIP +100 | – (same account on both sides) |
| Stock Entry: Manufacture | ✅ raw materials −100, bottles +100 | – (same account on both sides) |
| **Delivery Note** | ✅ bottles −100 | ✅ Cost of Goods Sold |
| **Sales Invoice** | – (Update Stock off) | ✅ Sales, Output GST, Debtors |
| **Payment Entry (Receive)** | – | ✅ Bank |

---

## 2. BOM (Bill of Materials): the recipe

**What it is:** the list of what goes into **one** bottle, like a recipe card: 1 cake = 2 eggs + 200 g flour.

**Terms:**
- **Is Default:** the default BOM is picked automatically when you make a Work Order for the item.
- **Rate Of Materials Based On:** where each material's cost comes from. **Valuation Rate** = what's actually in our stock (₹200 / ₹10 / ₹15 from the Purchase Receipt).
- **With Operations:** adds machine steps (cutting, welding) and their costs. We leave it **off** to keep things simple.
- **Secondary Items** (new in v16): things that come out of production *alongside* the main product. Each row has a type: **Scrap** (steel offcuts), **By-Product**, **Co-Product** or **Additional Finished Good**. We have none.

**Our recipe:**

| Raw material | Qty for 1 bottle | Rate | Amount |
| --- | --- | --- | --- |
| RM-001 SS Sheet 304 | 1 Kg | ₹200 | ₹200 |
| RM-002 Bottle Cap | 1 Nos | ₹10 | ₹10 |
| RM-003 Packaging Box | 1 Nos | ₹15 | ₹15 |
| **Cost of 1 bottle** | | | **₹225** |

We sell at ₹500 and make at ₹225, so the margin is ₹275 per bottle.

**Steps:**
1. **Manufacturing → BOM → + Add BOM.**
2. **Production Item** tab:

| Field | Value |
| --- | --- |
| Item to Manufacture | **FG-001** SS Water Bottle 1L |
| Quantity (Output Qty) | **1** |
| % Cost Allocation / % Process Loss | 100 / 0 (leave as they are) |
| Finished Goods based Operating Cost | ☐ unticked |
| Components | the 3 rows above, Qty 1 each. UOM and Rate fill themselves when you pick the item |
| Secondary Items | leave empty |

3. **BOM Configuration** tab:

| Field | Value |
| --- | --- |
| Company | ABC Manufacturing |
| Is Active / Is Default | ✅ / ✅ |
| With Operations | ☐ unticked |
| Rate Of Materials Based On | **Valuation Rate** |

4. **Save.** On the **Costing** tab, check that the total cost is **₹225**. Then **Submit**.

**What the code does** (`erpnext/manufacturing/doctype/bom/bom.py`):
- `autoname`: names it `BOM-FG-001-001`
- `set_bom_material_details` and `get_rm_rate`: fill each row's UOM and rate
- `calculate_cost` → `calculate_rm_cost`: adds up the ₹225
- `on_submit` → `manage_default_bom`: makes it FG-001's default BOM

**Check:**
- BOM list: **BOM-FG-001-001**, status **Default**, Is Active ✅, Is Default ✅, Total Cost **₹225**
- Item FG-001: the Default BOM field shows `BOM-FG-001-001`

> A BOM moves **no** stock and **no** money. It's only the recipe.

---

## 3. Work Order (WO): "make 100 bottles"

**What it is:** a production instruction: which item, how many, using which BOM, and which warehouses.

**Terms:**
- **Work-in-Progress Warehouse:** where the materials sit while being worked on.
- **Target Warehouse:** where the finished bottles go.
- **Skip Material Transfer to WIP Warehouse:** if ticked, the separate transfer step is skipped. We leave it **unticked**, so we can see each step.
- **Use Multi-Level BOM:** if a component had its own BOM (a sub-assembly), its raw materials would be planned too. Ours are all bought items, so it changes nothing here.
- **Planned Qty** (finished good) and **Reserved for Production** (raw materials): planning numbers that go up on submit.

**Steps:**
1. Open the Sales Order → **Create → Work Order**. A dialog lists FG-001 × 100 with BOM-FG-001-001 → **Create**.
   (Code: `erpnext/selling/doctype/sales_order/sales_order.py`, `make_work_orders`. It creates the WO as a **draft**, already linked to the Sales Order.)
2. Open the draft WO (**Manufacturing → Work Order**) and check:

| Field | Value |
| --- | --- |
| Company | ABC Manufacturing |
| Item To Manufacture | FG-001 |
| BOM No | BOM-FG-001-001 |
| Qty To Manufacture | **100** |
| Sales Order | SAL-ORD-2026-00001 |
| Work-in-Progress Warehouse | **Work In Progress - ABC** |
| Target Warehouse | **Finished Goods - ABC** |
| Skip Material Transfer to WIP Warehouse | ☐ unticked |
| Required Items | RM-001 100, RM-002 100, RM-003 100, Source Warehouse **Stores - ABC** |

   If a warehouse is empty, fill it in by hand. (The defaults come from **Manufacturing Settings**.)

3. **Save → Submit.**

**What submit does** (`erpnext/manufacturing/doctype/work_order/work_order.py`, `on_submit`):
1. `update_work_order_qty_in_sales_orders`: the Sales Order knows 100 are being produced
2. `update_reserved_qty_for_production`: raw materials reserved for this WO
3. `update_planned_qty`: FG-001 Planned Qty +100
4. `create_job_card`: nothing here, because the BOM has no operations

**Check:**
- WO status = **Not Started**
- Required Items: Transferred 0, Consumed 0
- Buttons at the top: **Start**, Create Pick List, Material Request
- Optional: **Stock Projected Qty** for FG-001: Reserved 100, Planned 100, Projected **0**. The −100 shortage from Session 1 is now covered.

> Still no stock and no money moves. The WO is a plan.

---

## 4. Material Transfer for Manufacture: Stores → shop floor

**What it is:** the store keeper hands the materials to production. They move from **Stores - ABC** to **Work In Progress - ABC**.

**Terms:**
- **Stock Entry:** the general document for moving stock *inside* the company. Its **Purpose** (Stock Entry Type) says what kind of move it is.
- **Material Transfer for Manufacture:** the purpose for "issue materials to a Work Order".

**Steps:**
1. On the WO, click **Start**.
2. The dialog asks for the quantity to transfer. Keep **100** → **Create**.
   (Code: `erpnext/manufacturing/doctype/work_order/work_order.py`, `make_stock_entry`, purpose "Material Transfer for Manufacture".)
3. A draft Stock Entry opens. Check:

| Field | Value |
| --- | --- |
| Stock Entry Type | **Material Transfer for Manufacture** |
| Work Order | MFG-WO-2026-00001 |
| Items | RM-001 100 Kg, RM-002 100, RM-003 100 |
| Source → Target | **Stores - ABC** → **Work In Progress - ABC** |
| Basic Rate | ₹200 / ₹10 / ₹15 |

4. **Save → Submit.**

**What submit does** (`erpnext/stock/doctype/stock_entry/stock_entry.py`, `on_submit`):
1. `update_stock_ledger`: Stores −100, WIP +100 for each item
2. `update_work_order`: WO Material Transferred = 100, status → **In Process**
3. `make_gl_entries`: **no rows**. Stores and WIP use the same account (**Stock In Hand - ABC**), so the debit and credit cancel out when the entries are merged (`erpnext/accounts/general_ledger.py`, `process_gl_map`). The stock is still worth ₹22,500; it's just in a different room.

**Check** (on the Stock Entry, **View → Stock Ledger**): 6 rows.

| Item | Warehouse | In | Out | Balance |
| --- | --- | --- | --- | --- |
| RM-001 / 002 / 003 | Stores - ABC | – | 100 each | 0 |
| RM-001 / 002 / 003 | Work In Progress - ABC | 100 each | – | 100 each |

The Stores rows show an Incoming Rate of ₹0. That's normal: goods going **out** have no incoming rate. The WIP rows carry the rates ₹200 / ₹10 / ₹15.

Also check: WO status = **In Process**, and the **Start** button has become **Finish**.

---

## 5. Manufacture: raw materials become 100 bottles

**What it is:** production is done. One Stock Entry **consumes** the raw materials from WIP and **produces** the finished bottles into Finished Goods.

```
 Work In Progress - ABC                               Finished Goods - ABC
 100 kg steel  ┐
 100 caps      ├── consumed ──► 🏭 ──► produced ──►  100 × FG-001 @ ₹225 = ₹22,500
 100 boxes     ┘   (₹22,500)
```

**Terms:**
- **Manufacture** (Stock Entry purpose): one document that does both the consumption and the production.
- **Is Finished Item:** the row for the product being made. Its rate is calculated by the code, not typed in.
- **Finished good rate:** (cost of materials consumed + any additional costs) ÷ qty made = 22,500 ÷ 100 = **₹225**. That's the same as the BOM, but this time it's calculated from the actual stock.

**Steps:**
1. On the WO, click **Finish**.
2. The dialog asks for the quantity to manufacture. Keep **100** → **Create**.
   (Same function, `make_stock_entry`, purpose "Manufacture".)
3. A draft Stock Entry opens. Check:

| Row | Item | Qty | From → To | Rate |
| --- | --- | --- | --- | --- |
| 1 | RM-001 | 100 Kg | Work In Progress → – | ₹200 |
| 2 | RM-002 | 100 | Work In Progress → – | ₹10 |
| 3 | RM-003 | 100 | Work In Progress → – | ₹15 |
| 4 | **FG-001** (Is Finished Item ✅) | **100** | – → **Finished Goods - ABC** | **₹225** |

4. **Save → Submit.**

**What the code does** (`erpnext/stock/doctype/stock_entry/stock_entry.py`):
- `set_basic_rate`: sets the rates of the outgoing raw materials, then of the finished good
- `get_basic_rate_for_manufactured_item`: FG rate = cost of materials consumed ÷ qty = ₹225
- `on_submit` → `update_work_order`: WO Manufactured Qty = 100, status → **Completed**. It also records Produced Qty on the Sales Order row (`work_order.py`, `update_work_order_qty`).
- GL: again **no rows**. WIP and Finished Goods both use Stock In Hand - ABC. The value changes form (materials → bottles), not amount.

**Check** (**View → Stock Ledger**): 4 rows.

| Item | Warehouse | In | Out | Balance | Rate |
| --- | --- | --- | --- | --- | --- |
| RM-001 / 002 / 003 | Work In Progress - ABC | – | 100 each | 0 | ₹200 / ₹10 / ₹15 |
| FG-001 | Finished Goods - ABC | **100** | – | 100 | **₹225** |

Also check:
- WO status = **Completed**
- Stock Entry list: two entries, **Material Transfer for Manufacture** and **Manufacture**, both Submitted
- Optional: Stock Projected Qty for FG-001: Actual **100**, Reserved 100, Projected 0

---

## 6. Delivery Note (DN): the bottles leave for the customer

**What it is:** proof that the goods **physically left** for the customer. It's the selling twin of the Purchase Receipt.

**Terms:**
- **Cost of Goods Sold (COGS):** what the goods we sold **cost us** (100 × ₹225). It's an expense account. Later, Sales − COGS = gross profit.
- **Reserved Qty:** the 100 bottles reserved by the Sales Order are released, because they're now delivered.

**Steps:**
1. Open the Sales Order → **Create → Delivery Note**.
   (Mapper: `erpnext/selling/doctype/sales_order/sales_order.py`, `make_delivery_note`.)
2. Fill or check:

| Field | Value |
| --- | --- |
| Customer | XYZ Retail Store |
| Posting Date | today |
| Set Source Warehouse | **Finished Goods - ABC** |
| Items | FG-001 × 100 @ ₹500 (the selling rate, from the SO) |
| Taxes | Output GST In-state: CGST ₹4,500 + SGST ₹4,500 |
| Grand Total | ₹59,000 (shown, but only the ₹22,500 *cost* goes to the GL) |
| Transporter Info | optional |

3. **Save → Submit.**

**What submit does** (`erpnext/stock/doctype/delivery_note/delivery_note.py`, `on_submit`):
1. `update_prevdoc_status`: SO % Delivered → 100
2. `check_credit_limit`: checks the customer's credit limit (none set)
3. `update_stock_ledger`: FG-001 −100 in Finished Goods; Reserved Qty −100
4. `make_gl_entries`: the entries below

**Accounting entries:**

```
Account                                   Debit      Credit
Cost of Goods Sold - ABC                22,500          —     ← expense: cost of the bottles sold
Stock In Hand - ABC                          —      22,500     ← stock value goes down
```

As with the Purchase Receipt, there's no GST and no customer amount here. Those come on the Sales Invoice.

**Check:**
- DN status = **To Bill**
- **View → Stock Ledger:** FG-001, Out 100, Finished Goods - ABC, balance 0, outgoing rate ₹225, value change **−₹22,500**
- **View → Accounting Ledger:** the 2 rows above
- SO status = **To Bill** (100% delivered, 0% billed)

---

## 7. Sales Invoice (SI): we bill the customer

**What it is:** our tax invoice to the customer. It records **income**, the **GST we owe the government**, and the **money the customer owes us**. It's the selling twin of the Purchase Invoice.

**Terms:**
- **Debtors - ABC:** the receivable account, "money customers owe us".
- **Sales - ABC:** the income account.
- **Output Tax (CGST / SGST):** GST we **collected**, which we must pay to the government. It's a **liability**.
- **Net GST payable:** Output GST ₹9,000 − Input GST ₹4,050 (from Session 2) = **₹4,950**. That's how Input Tax Credit works.

> **Before you submit, read section 8.** On our site, India Compliance tries to **generate an e-Way Bill automatically** when the invoice is submitted. Turn on **sandbox mode** first (section 8, step 1) so a test site never calls the live government portal.

**Steps:**
1. Open the DN → **Create → Sales Invoice**.
   (Mapper: `erpnext/stock/doctype/delivery_note/delivery_note.py`, `make_sales_invoice`. You can also create it from the SO; either way the rows stay linked.)
2. Fill or check:

| Field | Value |
| --- | --- |
| Customer | XYZ Retail Store |
| Posting Date / Payment Due Date | today / today (or later, for credit terms) |
| Update Stock | ☐ unticked (the DN already moved the stock) |
| Items | FG-001 × 100 @ ₹500 = ₹50,000, linked to the DN and SO |
| Taxes | Output GST In-state: CGST ₹4,500 + SGST ₹4,500 |
| Grand Total | **₹59,000** |

3. **Save → Submit.**

**What submit does** (`erpnext/accounts/doctype/sales_invoice/sales_invoice.py`, `on_submit`):
1. `update_prevdoc_status`: SO % Billed → 100
2. `update_billing_status_in_dn`: DN % Billed → 100
3. `check_credit_limit`
4. `make_gl_entries`: built from `make_customer_gl_entry`, `make_item_gl_entries` and `make_tax_gl_entries`

**Accounting entries:**

```
Account                                   Debit      Credit
Debtors - ABC (XYZ Retail Store)        59,000          —     ← the customer owes us
Sales - ABC                                  —      50,000     ← income
Output Tax CGST - ABC                        —       4,500     ← GST we owe the government
Output Tax SGST - ABC                        —       4,500
```

**Check:**
- SI status = **Unpaid**
- **View → Accounting Ledger:** the 4 rows above, debit = credit = ₹59,000
- DN status = **Completed**; SO status = **Completed**
- Optional: **Selling → Reports → Accounts Receivable**: XYZ Retail Store, ₹59,000 outstanding
- Optional: **Selling → Reports → Gross Profit**: selling ₹50,000, buying ₹22,500, gross profit **₹27,500**

**The warning we saw:** *"e-Waybill auto-generation failed with error: Vehicle Number is required to generate e-Waybill for supply via Road."* The invoice **was** submitted; only the automatic e-Way Bill failed. Our own system stopped it before any API call (`india_compliance/gst_india/utils/transaction_data.py`). We then generated the e-Way Bill by hand (section 8).

---

## 8. e-Way Bill and e-Invoice (sandbox mode)

### 8.1 What they are

They are **two different things**:

| | **e-Way Bill** | **e-Invoice** |
| --- | --- | --- |
| What it is | A **transport permit** for moving goods | The **invoice** registered with the government |
| Question it answers | "Can this truck carry these goods?" | "Is this bill genuine?" |
| Issued by | NIC e-Way Bill portal | IRP (Invoice Registration Portal) |
| What you get | **e-Way Bill No.** (12 digits) + validity | **IRN** (64 characters), Ack No., Ack Date, a signed **QR code** |
| When it's needed | Goods worth over **₹50,000** moving by vehicle | B2B invoices, only if the company's yearly turnover is over **₹5 crore** |
| Key inputs | Invoice details + **vehicle no. / transporter, distance** | Seller and buyer GSTINs, items, HSN codes, tax |
| Default on our site | **On**, and auto-generated on submit | **Off** |

**Analogy:** the e-Invoice is the bill **stamped by the tax office**. The e-Way Bill is the **pass the truck driver carries** at checkpoints.

### 8.2 Why sandbox mode

Our GSTINs are made up. A live request would go to the real government portal and be rejected, and on a real company it would create a **legal document**. India Compliance's **Sandbox Mode** sends requests to the government's **test** server and swaps in official test GSTINs by itself:

| | Test GSTINs used in sandbox mode | Code |
| --- | --- | --- |
| e-Way Bill | company `05AAACG2115R1ZN`, other party `05AAACG2140A1ZL` | `gst_india/utils/e_waybill.py` (`get_transaction_data`), `gst_india/api_classes/nic/e_waybill.py` |
| e-Invoice | `02AMBPG7773M002` (seller); our run's buyer showed `36AMBPG7773M002` | `gst_india/api_classes/nic/e_invoice.py` |

So the printed e-Way Bill and e-Invoice show **these test GSTINs, not ours**. That's expected.

### 8.3 Generate the e-Way Bill

1. **GST Settings** → **General** tab → **API** section → tick **Use API in Sandbox Mode?** → Save.
   (Side effect: "Autofill Party Information based on GSTIN" doesn't work in sandbox. Keep sandbox **on** for the whole test site.)
2. Open the Sales Invoice → **e-Waybill** button (top right) → **Generate**.
3. Fill in the dialog:

| Field | Value |
| --- | --- |
| Mode of Transport | Road |
| GST Vehicle Type | Regular |
| Vehicle No | `DL01AB1234` |
| Distance (in km) | `15` (both parties are in Delhi) |
| Transporter | leave empty (our own vehicle) |

4. **Generate.** A short message says *"GST API request was made in Sandbox Mode"*.

**Check:**
- The SI shows **e-Waybill No.** (ours: 341010933743) with the note "Generated in Sandbox Mode"
- An `e-Waybill_….pdf` is attached to the SI (the "Attach e-Waybill Print After Generation" setting). India Compliance makes this PDF from the e-Waybill Log (`gst_india/utils/e_waybill.py`, `attach_e_waybill_pdf`).
- The sidebar shows the badge **GST APIs in Sandbox Mode**
- **e-Waybill Log** list: one row for this SI

### 8.4 Generate the e-Invoice

The **e-Invoice** button on the SI appears only when **both** of these are set (`gst_india/client_scripts/e_invoice_actions.js`, `is_e_invoice_applicable` and `is_valid_e_invoice_applicability_date`):

1. **GST Settings** → **General** tab → **e-Invoice** section:

| Field | Value |
| --- | --- |
| Enable e-Invoicing | ✅ |
| e-Invoice Applicable From | `01-04-2026` (on or before the invoice date) |
| Apply e-Invoice for Selected Companies | ☐ |

2. **Save**, then **reload the Sales Invoice page** (Ctrl+Shift+R). The form loads GST Settings only when it opens, so the button won't appear without a reload.
3. On the SI: **e-Invoice → Generate**.

**If you see "Applicability Status" instead of "Generate":** click it. It lists what's missing (for example, "Company GSTIN and Billing Address GSTIN cannot be same").

**Check:**
- The SI shows **IRN**, **Ack No.** and **Ack Date**
- **e-Invoice Log** list: one row for this SI, with **Is Generated in Sandbox Mode** ✅ and the **Invoice Data** JSON

### 8.5 Why the e-Invoice is JSON, not a PDF

The government doesn't send back a PDF for an e-Invoice. It returns **signed JSON**: IRN, Ack No., Ack Date, `SignedInvoice` and `SignedQRCode`. The e-Invoice Log stores this raw record for checking and audits.

The document you send to the customer is **your own Sales Invoice print, with the IRN and QR code added**:

1. Open the SI → **🖨 Print**.
2. **Print Format** = **e-Invoice** (India Compliance's format; **GST Tax Invoice** also shows the IRN).
3. The print shows the **IRN**, **Ack No.**, **Ack Date**, **Category** (B2B), the **e-Waybill No.** and the **QR code**. A customer or tax officer scans the QR code to check the invoice is genuine.
4. **PDF** button → download.

> Once an IRN is issued, the invoice can't be edited. It can only be cancelled within 24 hours (the e-Invoice **Cancel** button, or the "Automatically Cancel e-Invoice on Invoice Cancellation" setting).

---

## 9. Payment Entry (Receive): the customer pays

**What it is:** XYZ Retail Store transfers ₹59,000 into our bank. After this they owe us nothing, and the story is complete.

**Terms:**
- **Payment Type = Receive:** money comes **in** from a customer (the mirror of **Pay** in Session 2).
- **Account Paid From:** Debtors - ABC. **Account Paid To:** HDFC Bank - ABC.
- **Cheque/Reference No:** the bank transaction number (for example the UTR number). It's required for a Bank account.

**Steps:**
1. Open the SI → **Create → Payment**.
   (Mapper: `erpnext/accounts/doctype/payment_entry/payment_entry.py`, `get_payment_entry`. It picks **Receive** because the source is a Sales Invoice.)
2. Fill or check:

| Field | Value |
| --- | --- |
| Payment Type | **Receive** |
| Party Type / Party | Customer / XYZ Retail Store (the contact fills itself in) |
| Mode of Payment | Wire Transfer |
| Account Paid From | Debtors - ABC |
| Account Paid To | **HDFC Bank - ABC** |
| Paid Amount | **₹59,000** |
| Cheque/Reference No / Date | `UTR-XYZ-0001` / today |
| References table | the SI, Outstanding ₹59,000, **Allocated ₹59,000** |

3. **Save → Submit.**

**What submit does** (`payment_entry.py`, `on_submit`):
1. `make_gl_entries`: the entries below
2. `update_outstanding_amounts`: SI outstanding → ₹0

**Accounting entries:**

```
Account                                   Debit      Credit
HDFC Bank - ABC                         59,000          —     ← money comes into the bank
Debtors - ABC (XYZ Retail Store)             —      59,000     ← the customer no longer owes us
```

**Check:**
- PE status = **Submitted**, Payment Type **Receive**
- SI status = **Paid**
- Accounts Receivable report: XYZ Retail Store no longer appears

---

## 10. End of Session 3: where we stand

**The whole story, Sessions 1 to 3:**

```
SELLING   Lead → Opportunity → Customer → Quotation → Sales Order (promise 100 bottles)
BUYING    MR → RFQ → SQ ×2 → PO → Purchase Receipt → Purchase Invoice → Pay supplier
MAKING    BOM → Work Order → Transfer → Manufacture (100 bottles @ ₹225)
SHIPPING  Delivery Note → Sales Invoice (+ e-Way Bill + e-Invoice) → Receive from customer
```

**Document status:**

| Document | Status |
| --- | --- |
| Sales Order | Completed |
| BOM | Default |
| Work Order | Completed |
| Stock Entries (Transfer, Manufacture) | Submitted |
| Delivery Note | Completed |
| Sales Invoice | Paid (with e-Way Bill and e-Invoice, sandbox) |
| Payment Entry (Receive) | Submitted |

**Balances left in the books:**

| Account | Balance | Meaning |
| --- | --- | --- |
| Sales - ABC | Cr ₹50,000 | income |
| Cost of Goods Sold - ABC | Dr ₹22,500 | cost of the bottles sold |
| **→ Gross profit** | **₹27,500** | |
| Output Tax CGST + SGST - ABC | Cr ₹9,000 | GST collected from the customer |
| Input Tax CGST + SGST - ABC | Dr ₹4,050 | GST paid to the supplier (ITC) |
| **→ GST owed to the government** | **₹4,950** | |
| HDFC Bank - ABC | **Dr ₹32,450** | −26,550 paid + 59,000 received = profit 27,500 + GST still to pay 4,950 |
| Stock In Hand, Debtors, Creditors, SRBNB | 0 | everything bought was used, sold and settled |

**Stock:** every warehouse is back to 0, because everything we bought was made into bottles and delivered.

**Next: Session 4 (accounting check):** Trial Balance, Profit and Loss, Balance Sheet, and the GST reports (GSTR-1, GSTR-3B).

---

## 11. Common traps (summary)

| Trap | What to do |
| --- | --- |
| BOM fields (Is Default, Rate Of Materials Based On) not on the first tab | They're on the **BOM Configuration** tab |
| Not sure what to put in Secondary Items | Leave it empty unless production has scrap, by-products or co-products |
| BOM rate shows ₹0 | The item has no stock valuation yet: finish the Purchase Receipt first (Session 2), or change "Rate Of Materials Based On" |
| Work Order warehouses empty | Fill them in by hand, or set the defaults in **Manufacturing Settings** |
| "Skip Material Transfer to WIP Warehouse" ticked | Untick it for this practice; otherwise the Start/transfer step disappears |
| Expecting GL entries for the transfer and manufacture entries | None: Stores, WIP and Finished Goods all use Stock In Hand, so the entries cancel out |
| Stores rows in the Stock Ledger show Incoming Rate ₹0 | Normal for goods going out |
| Delivery Note posts ₹22,500, not ₹59,000 | Correct: the DN books the **cost** (COGS). Sales and GST come on the Sales Invoice |
| Ticking **Update Stock** on a Sales Invoice made from a DN | Leave it off, or the stock goes out twice |
| "e-Waybill auto-generation failed: Vehicle Number is required" | The invoice is still submitted. Turn on sandbox mode and generate the e-Way Bill by hand with a vehicle number |
| Generating e-Way Bills or e-Invoices on a test site without sandbox mode | Always turn on **Use API in Sandbox Mode?** first |
| No e-Invoice button on the Sales Invoice | Enable e-Invoicing, set **e-Invoice Applicable From**, then reload the page |
| The e-Invoice is "only JSON" | Print the SI with the **e-Invoice** print format to get the PDF with the QR code |
| Test GSTINs (05AAACG…, 02AMBPG…) on the e-Way Bill or e-Invoice | Expected in sandbox mode |

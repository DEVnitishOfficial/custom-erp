# 11 – ERPNext practice, Session 4: checking the accounts and GST

**Goal:** after the whole business story is done, read the books the way an accountant would: check that everything balances, see the profit, see what we own and owe, and see what goes into the GST returns.

**Who this is for:** team members new to ERPNext who have finished [Session 1](08-erpnext-practice-selling-session-1.md), [Session 2](09-erpnext-practice-buying-session-2.md) and [Session 3](10-erpnext-practice-manufacturing-session-3.md). Use the same test site. This session only **reads** reports; it creates nothing except two GST report records.

**Versions used:** ERPNext v16 + India Compliance on a Frappe Cloud site. Code references point to the v16 source (`erpnext/...`, `india_compliance/...`).

---

## 0. Where Session 3 left us

Every document in the story is closed:

| Document | Status |
| --- | --- |
| Sales Order | Completed |
| Purchase Order / Receipt / Invoice | Completed / Completed / Paid |
| Work Order | Completed |
| Delivery Note | Completed |
| Sales Invoice | Paid (with e-Way Bill and e-Invoice in sandbox mode) |

All four reports and both GST returns below should agree with these numbers:

| | Amount |
| --- | --- |
| Sales | ₹50,000 |
| Cost of Goods Sold | ₹22,500 |
| Profit | **₹27,500** |
| GST collected (Output) | ₹9,000 |
| GST paid on purchases (Input, ITC) | ₹4,050 |
| GST to pay the government | **₹4,950** |
| Bank balance | **₹32,450** |

---

## 1. The reports in one picture

```
 Trial Balance  ── "do all the books add up?"           every account, debit = credit
      │
      ├── Profit and Loss ── "did we make money?"       Income − Expenses = Profit
      │
      └── Balance Sheet  ── "what do we own and owe?"   Assets = Liabilities + Equity (+ Profit)

 GSTR-3B ── monthly GST totals: collected − claimed = to pay
 GSTR-1  ── every sales invoice, so the buyer can claim the GST
```

**Only six documents ever posted to the General Ledger** in the whole story. Everything the reports show comes from these:

| Document | Session | Amount | Entry |
| --- | --- | --- | --- |
| Purchase Receipt | 2 | 22,500 | Dr Stock In Hand / Cr Stock Received But Not Billed |
| Purchase Invoice | 2 | 26,550 | Dr SRBNB 22,500 + Input GST 4,050 / Cr Creditors 26,550 |
| Payment Entry (Pay) | 2 | 26,550 | Dr Creditors / Cr HDFC Bank |
| Delivery Note | 3 | 22,500 | Dr Cost of Goods Sold / Cr Stock In Hand |
| Sales Invoice | 3 | 59,000 | Dr Debtors 59,000 / Cr Sales 50,000 + Output GST 9,000 |
| Payment Entry (Receive) | 3 | 59,000 | Dr HDFC Bank / Cr Debtors |
| **Total** | | **2,16,100** | |

Lead, Opportunity, Quotation, Sales Order, Material Request, RFQ, Supplier Quotation, Purchase Order, BOM and Work Order are planning and paperwork. The two Stock Entries (transfer and manufacture) moved stock between warehouses that all use the same account, so they posted nothing.

---

## 2. Trial Balance: "do all the books add up?"

**What it is:** a list of **every account** with its opening balance, the debit and credit movement in the period, and the closing balance. If total debit = total credit, every document was balanced.

**Terms:**
- **Movement vs closing:** an account can move a lot and still close at 0. For example, Debtors: Dr 59,000 (Sales Invoice), Cr 59,000 (payment), closing 0.
- **Group account:** a parent in the account tree (such as *Current Assets*). Its row is the sum of its children.

**Steps:**
1. **Accounting → Reports → Trial Balance.**
2. Filters:

| Filter | Value |
| --- | --- |
| Company | ABC Manufacturing |
| Fiscal Year | 2026-2027 |
| From Date / To Date | 01-04-2026 / today |
| Show zero values | ☐ unticked |

**What you should see (leaf accounts):**

| Account | Debit | Credit | Closing |
| --- | --- | --- | --- |
| HDFC Bank - ABC | 59,000 | 26,550 | **Dr 32,450** |
| Stock In Hand - ABC | 22,500 | 22,500 | 0 |
| Debtors - ABC | 59,000 | 59,000 | 0 |
| Input Tax CGST - ABC | 2,025 | – | **Dr 2,025** |
| Input Tax SGST - ABC | 2,025 | – | **Dr 2,025** |
| Creditors - ABC | 26,550 | 26,550 | 0 |
| Stock Received But Not Billed - ABC | 22,500 | 22,500 | 0 |
| Output Tax CGST - ABC | – | 4,500 | **Cr 4,500** |
| Output Tax SGST - ABC | – | 4,500 | **Cr 4,500** |
| Sales - ABC | – | 50,000 | **Cr 50,000** |
| Cost of Goods Sold - ABC | 22,500 | – | **Dr 22,500** |

**Total row:**

| Opening Dr / Cr | Debit | Credit | Closing Dr | Closing Cr |
| --- | --- | --- | --- | --- |
| 0 / 0 | **2,16,100** | **2,16,100** | **59,000** | **59,000** |

**Check:**
- Debit total = credit total (2,16,100), the total of the six documents in section 1
- Closing Dr = Closing Cr: 32,450 + 4,050 + 22,500 = 59,000 = 9,000 + 50,000

**Code** (`erpnext/accounts/report/trial_balance/trial_balance.py`):
- `execute`: the entry point
- `get_data`: loads the accounts and GL entries for the period
- `get_opening_balances`: balances from before the From Date (all 0 for a new company)
- `calculate_values`: adds up debit and credit per account
- `accumulate_values_into_parents`: rolls the children up into group rows
- `calculate_total_row`: the Total row

---

## 3. Profit and Loss: "did we make money?"

**What it is:** only the **Income** and **Expense** accounts. Income − Expenses = **Net Profit**.

**Terms:**
- **Income:** money earned by selling (Sales ₹50,000).
- **Expense:** the cost of earning it (Cost of Goods Sold ₹22,500).
- **Periodicity:** how the columns are split (Monthly, Quarterly, Half-Yearly, Yearly).
- **GST is not income or expense.** The GST we collected and paid belongs to the government, so it appears only in the Balance Sheet.

**Steps:**
1. **Accounting → Reports → Profit and Loss.**
2. Filters:

| Filter | Value |
| --- | --- |
| Company | ABC Manufacturing |
| Filter Based On | Fiscal Year |
| Start Year / End Year | 2026-2027 / 2026-2027 |
| Periodicity | **Yearly** |

**What you should see:**

Summary cards:

| Total Income This Year | Total Expense This Year | Profit This Year |
| --- | --- | --- |
| ₹50,000 | ₹22,500 | **₹27,500** |

The table:

```
Income
  Direct Income
    Sales                       50,000
Total Income (Credit)           50,000

Expenses
  Direct Expenses
    Stock Expenses
      Cost of Goods Sold        22,500
Total Expense (Debit)           22,500

Profit for the year             27,500   (55% of sales)
```

A chart shows Income, Expense and Net Profit/Loss bars for 2026-2027.

Try **Periodicity = Monthly**: everything lands in the December 2026 column, because all our documents are dated December.

**Code** (`erpnext/accounts/report/profit_and_loss_statement/profit_and_loss_statement.py`):
- `execute`: the entry point
- `get_period_list` and `get_data` in `erpnext/accounts/report/financial_statements.py`: build the columns and load the Income and Expense accounts
- `get_net_profit_loss`: Income − Expense
- `get_report_summary`: the cards at the top
- `get_chart_data`: the chart

---

## 4. Balance Sheet: "what do we own and what do we owe?"

**What it is:** a snapshot of everything the company **owns** (Assets) and how it's **funded**: what we owe (Liabilities) plus the owner's share (Equity).

**The golden rule:**

```
Assets = Liabilities + Equity
```

**Terms:**
- **Assets:** what we own (bank money, GST we can claim back, stock, customer dues).
- **Liabilities:** what we owe others (suppliers, GST to the government).
- **Equity:** the owner's capital. The owner put in none, so it's 0 here.
- **Provisional Profit / Loss:** this year's profit, **not yet closed** into Equity. ERPNext adds it as a separate line so the sheet balances during the year. At year end, a **Period Closing Voucher** moves it into Equity for good.

**Steps:**
1. **Accounting → Reports → Balance Sheet.**
2. Same filters as the P&L: ABC Manufacturing, Fiscal Year 2026-2027 to 2026-2027, Periodicity **Yearly**.

**What you should see:**

Summary cards:

| Total Asset | Total Liability | Total Equity | Provisional Profit / Loss (Credit) |
| --- | --- | --- | --- |
| ₹36,500 | ₹9,000 | ₹0 | **₹27,500** |

The table:

```
Application of Funds (Assets)
  Current Assets
    Bank Accounts
      HDFC Bank                    32,450
    Tax Assets
      Input Tax CGST                2,025
      Input Tax SGST                2,025
Total Asset (Debit)                36,500

Source of Funds (Liabilities)
  Current Liabilities
    Duties and Taxes
      Output Tax CGST               4,500
      Output Tax SGST               4,500
Total Liability (Credit)            9,000

Equity                                  0
Provisional Profit / Loss (Credit) 27,500
Total (Credit)                     36,500   = Total Asset
```

Stock, Debtors and Creditors are 0, so they're hidden unless you tick **Show zero values**.

**Check:** 36,500 = 9,000 + 0 + 27,500.

**Reading it in plain words:**

| Line | Story |
| --- | --- |
| Bank 32,450 | the cash we have now |
| Tax Assets 4,050 | GST paid to the supplier that we can claim back |
| Output GST 9,000 | GST collected from the customer that we must pay the government |
| Provisional profit 27,500 | what the owner earned |

So of the 36,500 we hold, 9,000 isn't ours (it's the government's) and 27,500 is profit. At GST time, 9,000 − 4,050 = **₹4,950** goes from the bank to the government (section 5). The bank balance is exactly profit + GST still to pay: 27,500 + 4,950 = 32,450.

**Code** (`erpnext/accounts/report/balance_sheet/balance_sheet.py`):
- `execute`: loads Asset, Liability and Equity with `financial_statements.py`, `get_data`
- `get_provisional_profit_loss`: Assets − Liabilities − Equity = the unclosed profit
- `set_provisional_profit_loss_labels`: names the row "Provisional Profit / Loss (Credit)"
- `check_opening_balance`: warns if the opening balances don't match
- `get_report_summary`: the cards at the top

> If the chart area is empty, that's only a display issue. Check the cards and the table.

---

## 5. GSTR-3B: the monthly GST summary

**What it is:** the **summary** return a GST-registered company files every month (or quarter). It has totals only, no invoice list, and the tax is **paid** with it: *GST collected − GST we can claim = GST we pay*.

**Terms:**
- **Table 3.1 – Outward supplies:** our sales and the GST on them.
- **Table 4 – Eligible ITC:** the GST on purchases that we can claim.
- **Filter By:**
  - **ITC Claim Period** (the default) counts ITC only once it's marked as claimed, usually after matching purchases with the supplier's GSTR-2B in the **Purchase Reconciliation Tool**. We haven't done that, so ITC would show **0**.
  - **Posting Date** counts purchases by their invoice date. **Use this** for the practice.

**Steps:**
1. **GST India → GSTR 3B Report → + Add GSTR 3B Report.**
2. Fill in:

| Field | Value |
| --- | --- |
| Company | ABC Manufacturing |
| Company GSTIN | `07ABCCA1234A1ZI` |
| Year | 2026 |
| Month or Quarter | **December** |
| Filter By | **Posting Date** |
| Enqueue Report | ☐ (generate it now) |

3. **Save.** The report is calculated on save (`india_compliance/gst_india/doctype/gstr_3b_report/gstr_3b_report.py`, `validate` → `get_data`). You can only make one report per GSTIN and month; to recalculate, click **Regenerate**.

**What you should see** (the **GSTR3B-Form** below the fields; the name is like `GSTR3B-December-2026-07ABCCA1234A1ZI`, status **Not Filed**):

**3.1 Outward supplies:**

| Nature of supplies | Taxable value | Integrated Tax | Central Tax | State/UT Tax |
| --- | --- | --- | --- | --- |
| (a) Outward taxable supplies | **50,000** | 0 | **4,500** | **4,500** |

CGST + SGST and no IGST, because the sale was inside Delhi (In-State).

**4. Eligible ITC:**

| Details | IGST | CGST | SGST |
| --- | --- | --- | --- |
| (A)(5) All other ITC | 0 | **2,025** | **2,025** |
| (C) Net ITC available | 0 | **2,025** | **2,025** |

**Tax to pay** (not printed on the form; this is how payment works on the portal):

| | CGST | SGST | Total |
| --- | --- | --- | --- |
| Output tax | 4,500 | 4,500 | 9,000 |
| − ITC | 2,025 | 2,025 | 4,050 |
| **= Pay in cash** | **2,475** | **2,475** | **₹4,950** |

**Downloads:** the **Download** menu gives the JSON (the file uploaded to the GST portal), Excel and PDF (`gstr_3b_report.py`, `make_json`, `download_gstr3b_as_excel`, `download_gstr3b_as_pdf`).

> Practice only: **don't upload or file anything.** Our GSTIN is made up.

**If table 4 shows 0:** Filter By is still "ITC Claim Period". Change it to Posting Date and click **Regenerate**.

---

## 6. GSTR-1: the sales invoice details

**What it is:** GSTR-3B has only totals. **GSTR-1** lists **every sales invoice**, grouped into sections. The government uses it to fill the **buyer's** GSTR-2B, which is how the customer gets to claim the GST we charged them.

```
 We file GSTR-1 ──► GST portal ──► XYZ's GSTR-2B shows "ABC billed you ₹9,000 GST" ──► XYZ claims ITC
```

**Terms:**
- **B2B:** sales to **registered** businesses (with a GSTIN). Our invoice goes here.
- **B2C (Large / Others):** sales to unregistered buyers or consumers.
- **HSN Summary:** sales totals per HSN code.
- **Documents Issued:** how many invoices were issued in each number series.
- **Books / File tabs:** **Books** = data from *our* ERPNext. Comparing with and filing to the GST portal needs GST portal login credentials.

**Safe on a test site:** with no GST portal credentials set, India Compliance builds **only the Books data** and sends nothing to the portal (`india_compliance/gst_india/doctype/gst_return_log/generate_gstr_1.py`, `generate_gstr1_data` → `generate_only_books_data`). A warning about missing credentials is expected.

**Steps:**
1. **GST India → GSTR-1.**
2. Fill in:

| Field | Value |
| --- | --- |
| Company | ABC Manufacturing |
| Company GSTIN | `07ABCCA1234A1ZI` |
| Year | 2026 |
| Month/Quarter | **December** |
| Filing Preference | Monthly |

3. Click **Generate**, then open the **Books** tab.

**What you should see:**

Cards at the top, **Net Output GST Liability (Credit − Debit)**:

| IGST | CGST | SGST | CESS |
| --- | --- | --- | --- |
| 0 | 4,500 | 4,500 | 0 |

These are the balances of the **Output** GST accounts for the month, *before* ITC (`india_compliance/gst_india/doctype/gstr_1/gstr_1.py`, `get_net_gst_liability`). The amount actually payable after ITC (₹4,950) comes from GSTR-3B.

**Summary of Books:**

| Description | Total Docs | Taxable Value | IGST | CGST | SGST |
| --- | --- | --- | --- | --- | --- |
| B2B, SEZ, DE → B2B Regular | 1 | 50,000 | 0 | 4,500 | 4,500 |
| Document Issued | 1 | – | – | – | – |
| HSN Summary → HSN Summary - B2B | 1 | 50,000 | 0 | 4,500 | 4,500 |
| **Total Liability** | 1 | **50,000** | 0 | **4,500** | **4,500** |

Switch **Summary → Detailed** (top right) to see the B2B row: customer GSTIN `07XYZCR5678B1ZQ`, invoice SINV-26-00001, 15-12-2026, Place of Supply 07-Delhi, rate 18%, invoice value 59,000. (These are our own test values. The sandbox GSTINs from Session 3 went only to the e-Way Bill and e-Invoice APIs.) The HSN row shows 732393, NOS, qty 100.

> Practice only: **don't** click Upload, File or Mark as Filed.

**GSTR-1 and GSTR-3B must agree:**

| | GSTR-1 (details) | GSTR-3B 3.1(a) (totals) |
| --- | --- | --- |
| Taxable value | 50,000 | 50,000 |
| CGST / SGST | 4,500 / 4,500 | 4,500 / 4,500 |

The GST department checks that the two match.

---

## 7. End of the practical: the whole story

```
SELLING   Lead → Opportunity → Customer → Quotation → Sales Order (promise 100 bottles)
BUYING    MR → RFQ → SQ ×2 → PO → Purchase Receipt → Purchase Invoice → Pay supplier
MAKING    BOM → Work Order → Transfer → Manufacture (100 bottles @ ₹225)
SHIPPING  Delivery Note → Sales Invoice (+ e-Way Bill + e-Invoice) → Receive from customer
CHECKING  Trial Balance → Profit and Loss → Balance Sheet → GSTR-3B → GSTR-1
```

| Session | What we did | Result |
| --- | --- | --- |
| 1. Selling | company + GST setup, Lead → Sales Order | promised 100 bottles, ₹59,000 |
| 2. Buying | MR → RFQ → 2 SQs → PO → PR → PI → Pay | materials in stock, supplier paid ₹26,550 |
| 3. Manufacturing | BOM → WO → Transfer → Manufacture → DN → SI → Receive | 100 bottles made, delivered and paid for |
| 4. Accounting | Trial Balance, P&L, Balance Sheet, GSTR-3B, GSTR-1 | profit **₹27,500**, GST payable **₹4,950**, bank **₹32,450** |

**What we did not do** (good next exercises):
- Pay the ₹4,950 GST (a Journal Entry or Payment Entry to the government's GST account)
- Close the year with a **Period Closing Voucher**, so the profit moves into Equity
- Post an **opening balance** for the bank (owner's capital)
- Match purchases in the **Purchase Reconciliation Tool**, so GSTR-3B works with "ITC Claim Period"

---

## 8. Common traps (summary)

| Trap | What to do |
| --- | --- |
| Trial Balance debit and credit look "too big" (2,16,100) | That's the total **movement** of all six documents. Compare the **Closing** columns too (59,000 = 59,000) |
| Accounts with a lot of movement but 0 closing | Normal for bridge accounts: Debtors, Creditors, SRBNB, Stock In Hand |
| Looking for GST in the Profit and Loss | It isn't income or expense. It's in the Balance Sheet (Tax Assets and Duties and Taxes) |
| Balance Sheet "doesn't balance" without the profit line | The profit for the year shows as **Provisional Profit / Loss** until the year is closed |
| Balance Sheet chart is empty | Display only; read the cards and the table |
| GSTR-3B table 4 (ITC) shows 0 | Set **Filter By = Posting Date** and click Regenerate |
| "GSTR-3B Report already exists" | One report per GSTIN and month: open the existing one and Regenerate |
| GSTR-1 cards show 4,500 + 4,500, not 4,950 | The cards are output GST *before* ITC. The net payable is in GSTR-3B |
| Warning about missing GST credentials in GSTR-1 | Expected on a test site: only Books data is built |
| Upload / File / Mark as Filed buttons | Never on a test site with made-up GSTINs |

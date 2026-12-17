# custom-erp documentation

This folder explains **what we are building, how it fits together, and why we made each choice**. To install and run the project, see the [README at the repo root](../README.md).

| Document | Read it to learn |
| --- | --- |
| [01 – Overview](01-overview.md) | What the product is, the Phase 1 and Phase 2 goals, and the ground rules |
| [02 – Architecture](02-architecture.md) | The two repositories, the containers, how a request travels, and the planned production layout |
| [03 – Development environment](03-dev-environment.md) | The dev container in detail: services, ports, volumes, the installer, pinned versions, and where the files came from |
| [04 – Backend app](04-backend-app.md) | Our Frappe app `custom_erp_backend`: what goes in it, its APIs, and how to add new ones |
| [05 – Frontend](05-frontend.md) | The Next.js app: structure, the design system and Lumen tokens, and how login, sessions and CSRF work |
| [06 – Decisions](06-decisions.md) | Every decision so far, with its reason and the alternatives we rejected |
| [07 – Git workflow](07-git-workflow.md) | Branches, pull requests, commit identity, and merge order between the two repos |
| [08 – ERPNext practice, Session 1](08-erpnext-practice-selling-session-1.md) | A hands-on run on a test site: company and GST setup, items, suppliers, then Lead → Opportunity → Customer → Quotation → Sales Order, with what each step does to money and stock |
| [09 – ERPNext practice, Session 2](09-erpnext-practice-buying-session-2.md) | The buying flow on the same test site: Material Request → RFQ → Supplier Quotations → Purchase Order → Purchase Receipt → Purchase Invoice → Payment, with the stock and accounting entries at each step |
| [10 – ERPNext practice, Session 3](10-erpnext-practice-manufacturing-session-3.md) | Manufacturing and delivery on the same test site: BOM → Work Order → Material Transfer → Manufacture → Delivery Note → Sales Invoice (with e-Way Bill and e-Invoice in sandbox mode) → customer Payment, with the books at the end |
| [11 – ERPNext practice, Session 4](11-erpnext-practice-accounting-session-4.md) | Reading the books after the whole story: Trial Balance, Profit and Loss, Balance Sheet, GSTR-3B and GSTR-1, with the expected numbers and how they tie together |
| [12 – Status and handover](12-status-and-handover.md) | **Start here if you are taking over:** what is finished, the Lumen screens one by one, the end-to-end example, what is left module by module and how to build the next screen |
| [13 – Context for Claude](13-context-for-claude.md) | The file to give Claude Code (or copy to `CLAUDE.md`) so it can resume the work: rules, layout, commands, patterns, traps |

Also in this folder: [`design/lumen-screens/`](design/lumen-screens/), the 39 Lumen screen designs as one HTML file each (open in a browser). The browser test scripts are in [`tests/e2e/`](../tests/e2e/README.md).

## Words used in these documents

| Word | Meaning |
| --- | --- |
| **Frappe** | The Python web framework ERPNext is built on. It provides users, permissions, the database layer, the REST API and the Desk UI. |
| **ERPNext** | The ERP application (selling, buying, stock, accounts, ...) built on Frappe. |
| **India Compliance** | A Frappe app for Indian GST, e-invoice, e-way bill, GSTR-1 and TDS. |
| **App** | A Frappe package of code (for example `erpnext`). Apps are installed into a bench, then onto a site. |
| **Bench** | Both the command-line tool (`bench`) and the folder it manages (`frappe-bench/`), which holds the apps and the sites. |
| **Site** | One database plus its settings. Our dev site is `dev.localhost`. |
| **DocType** | Frappe's definition of a document type, such as Sales Order: its fields, permissions and Python logic. |
| **Desk** | Frappe's built-in admin UI at `/desk`. |
| **Dev container** | A Docker container that VS Code works inside, with all tools preinstalled. |
| **Lumen** | Our UI design (39 screens): Inter font, plum and rose colours. |
| **O2C / P2P** | Order to cash (selling) and procure to pay (buying). |

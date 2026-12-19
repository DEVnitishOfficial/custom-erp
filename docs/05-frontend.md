# 05 – Frontend: Next.js in `web/`

## Stack

| | |
| --- | --- |
| Framework | Next.js 16.5.1, App Router, TypeScript |
| UI | React 19.3, Tailwind CSS 4 |
| Package manager | npm |
| Runs in | the `web` container (`node:24.24.0-bookworm-slim`), dev server on port 3000, reached through the proxy at **http://localhost:8080** |

## Folder structure

```
web/
├── src/
│   ├── app/
│   │   ├── layout.tsx            page frame, Inter font
│   │   ├── globals.css           Lumen design tokens (every colour, size, corner, shadow)
│   │   ├── (app)/                every signed-in page; "(app)" is not part of the URL
│   │   │   ├── layout.tsx        wraps the pages in AppFrame
│   │   │   ├── app-frame.tsx     session check, app shell, user menu, useSession()
│   │   │   ├── navigation.tsx    the menu, with the roles that see each entry
│   │   │   ├── page.tsx          "/": home
│   │   │   ├── sales/
│   │   │   │   ├── customers/    Customers list + add dialog (the list pattern)
│   │   │   │   ├── quotations/   list, new/, [name]/ and the quotation form (the document form pattern)
│   │   │   │   ├── orders/       sales orders: list, new/ (?quotation=), [name]/, the order form
│   │   │   │   ├── delivery/     pending deliveries + delivery notes: list, new/ (?order=), [name]/, the delivery form
│   │   │   │   └── invoices/     sales invoices: list, new/ (?order= or ?delivery=), [name]/, the invoice form and paper view
│   │   │   ├── buying/
│   │   │   │   ├── suppliers/    Suppliers list (GSTIN, TDS, payable) + add dialog
│   │   │   │   ├── orders/       purchase orders: list, new/, [name]/, the order form
│   │   │   │   ├── receipts/     expected goods + goods receipts: list, new/ (?order=), [name]/, the receipt form
│   │   │   │   └── bills/        purchase bills with TDS: list, new/ (?receipt= or ?order=), [name]/, the bill form
│   │   │   ├── _transaction/     shared by every sales and buying document: list page, loader, draft hook, actions, items, summary, roles, voucher links
│   │   │   ├── payments/
│   │   │   │   ├── receivables/  what customers owe + receive a payment (?invoice= from "Record payment")
│   │   │   │   ├── payables/     what we owe suppliers + pay a supplier (?bill= from "Pay supplier")
│   │   │   │   ├── [name]/       one payment: details, allocation, cancel
│   │   │   │   └── _payment/     shared by Receivables and Payables: the payment form, the payments list, sides
│   │   │   ├── stock/
│   │   │   │   ├── items/        Items list + add dialog, [name]/ (details, stock by warehouse)
│   │   │   │   ├── warehouses/   a card per warehouse + add dialog
│   │   │   │   ├── ledger/       ERPNext's Stock Ledger report (?item=, ?warehouse=)
│   │   │   │   └── _stock/       shared: types, stock status
│   │   │   ├── reports/
│   │   │   │   ├── page.tsx      a card for each report the user may open
│   │   │   │   ├── profit-and-loss/, balance-sheet/, trial-balance/, receivables/, payables/
│   │   │   │   ├── general-ledger/  (?account=, ?from=, ?to=, ?party_type=, ?party=)
│   │   │   │   └── _reports/     the list of reports (titles, roles), period filter, statement, ageing
│   │   │   └── [...slug]/        placeholder for every menu page without a screen yet
│   │   ├── login/page.tsx        "/login": login (Lumen screen 7)
│   │   └── design-system/        "/design-system" (+ /shell, /setup): preview of the design system (development only)
│   ├── proxy.ts                  quick login check before a page is sent (see "The app frame")
│   ├── components/
│   │   └── brand/                our design system (see below)
│   │       ├── index.ts          the only import path for screens
│   │       ├── tokens/           typography, tones, focus, motion, sizes, layers
│   │       ├── primitives/       Button, Input, Select, Dialog, Menu, Tabs, Toast, Calendar...
│   │       ├── fields/           FormField, LinkField, DateField, CurrencyField, GstinField...
│   │       ├── data/             DataTable, StatusPill, StatusTabs, ItemsTable, TotalsPanel...
│   │       └── layout/           AppShell, Sidebar, TopBar, Page, PageHeader, Card, FocusShell...
│   └── lib/
│       ├── csv.ts                downloadCsv: "Export" buttons
│       ├── cn.ts                 joins Tailwind classes, knows our token names
│       ├── format.ts             Indian numbers (₹1,23,456.00) and dates (dd-mm-yyyy)
│       ├── gstin.ts              GSTIN check, same rules as India Compliance
│       ├── frappe.ts             low-level calls to Frappe: errors, CSRF token, session, login
│       ├── frappe-docs.ts        ERPNext documents: getList, getCount, getDoc, saveDoc, submitDoc...
│       ├── queries.ts            React hooks: useDocList, useDoc, useSaveDoc... (TanStack Query)
│       └── use-debounced-value.ts  wait for the user to stop typing before searching
├── public/                       static files
├── next.config.ts
├── eslint.config.mjs
├── tsconfig.json
└── package.json
```

## Design system (`src/components/brand/`)

Every screen is built from one set of tokens and components, so fonts, fields, hover, focus, popups and statuses look and behave the same everywhere. The idea follows the `brand/` folder of our juumeai frontend: Radix for behaviour (keyboard, focus, screen readers), `class-variance-authority` for variants, Tailwind for the look. The look is Lumen's.

It was built in five steps, one branch and pull request each:

| Step | Layer | Contents | Status |
| --- | --- | --- | --- |
| 1 | `tokens/` | CSS tokens in `globals.css`, class maps, `cn()`, the `/design-system` preview page | done |
| 2 | `primitives/` | Button, Input, Select, Checkbox, Switch, Dialog, Sheet, Popover, DropdownMenu, Tooltip, Tabs, Toast, Skeleton, Badge | done |
| 3 | `fields/` | FormField (label, hint, error), LinkField, DateField, CurrencyField, GSTINField | done |
| 4 | `data/` | DataTable, StatusPill (ERPNext status → tone), StatusTabs, FilterBar, BulkActionBar, EmptyState, ItemsTable, TotalsPanel | done |
| 5 | `layout/` | AppShell, Sidebar, TopBar, Breadcrumb, Page, PageHeader, Card, StatGrid, ProgressSteps, FocusShell | done |

### Rules

1. **Screens import from `@/components/brand` only**, never from a file inside it.
2. **No raw colours or pixel sizes in screens.** If something is missing, add a token in `globals.css`.
3. **Join classes with `cn()`** from `src/lib/cn.ts`, so a caller's `className` wins over a component's default (`cn("h-10", "h-7.5")` → `h-7.5`).
4. **Every interactive element shows the focus ring** (`focusRing`) for keyboard users.
5. **Statuses use a tone**, never their own colours.
6. **Write classes out in full.** Tailwind only generates classes it finds as complete words in the code: `bg-brand` works, `` `bg-${colour}` `` doesn't.

### Tokens

All values are in `src/app/globals.css` (`@theme`) and become Tailwind classes. They were measured from the 39 Lumen screens. Where Lumen used two values for the same meaning (two greens for "Paid"), we kept one.

| Group | Tokens | Example classes |
| --- | --- | --- |
| Text | ink `#1C1420`, ink-strong `#241129`, ink-soft `#3F3745`, muted `#4A404F`, subtle `#6B6070`, placeholder `#B7AEBB` | `text-ink`, `text-subtle` |
| Lines | line `#DDD7E0`, line-soft `#ECE8EE` | `border-line`, `divide-line-soft` |
| Surfaces | surface `#FFFFFF`, surface-alt `#F9F8FA` (page), surface-raised `#FBFAFC` (table header), surface-muted `#F4F1F6`, sidebar `#241129` | `bg-surface-alt` |
| Brand (rose) | brand `#BE3455`, brand-dark `#9F1239`, brand-darker `#7A1030`, brand-light `#FB7F9B`, brand-soft `#FECDD6`, brand-tint `#FFF1F3` (selected row) | `bg-brand`, `hover:bg-brand-dark` |
| Lilac | lilac-700 `#7C4D8B`, lilac-400 `#B39BB8`, lilac-300 `#C9B8CE`, lilac-200 `#DCCFE0` | `text-lilac-200` |
| Status | success `#067647` / bg `#ECFDF3` / line `#ABEFC6`; warning `#93370D` / `#FFFAEB` / `#FEDF89`; danger `#B42318` / `#FEF3F2` / `#FECDCA` | `bg-success-bg text-success` |
| Text sizes | caption 11, small 12, label 12.5, body 13, nav 13.5, section 14, lead 17, title 22, stat 24 (px, each with its line height) | `text-body`, `text-title` |
| Corners | input 8, nav 10, card 12, pill 99 (px) | `rounded-input`, `rounded-card` |
| Shadows | card, control, primary, popover, overlay | `shadow-card` |
| Motion | `ease-standard` curve; durations in `motion` | `ease-standard` |

On top of these, `src/components/brand/tokens/` has ready class strings:

| Export | What it is |
| --- | --- |
| `typography` | Text styles by role: `page-title`, `stat`, `lead`, `section-title`, `body`, `body-strong`, `body-muted`, `label`, `small`, `caps`, `caption` |
| `tones` | Status colours by meaning: `neutral`, `brand`, `success`, `warning`, `danger`; each has `soft`, `outline` and `dot` |
| `focusRing` | Keyboard focus ring: `default`, `field` (inputs), `inverse` (dark sidebar) |
| `motion` | `fast` (hover and focus colours, 150 ms), `base` (panels and dialogs, 200 ms) |
| `controlSize` | `md` = 40 px (default), `sm` = 30 px, so buttons and inputs in one row line up |
| `fieldState` | Shared input styles: `base`, `hover`, `invalid` (`aria-invalid`), `disabled` |
| `layer` | Stacking order: sticky, sidebar, overlay, modal, dropdown (above dialogs, for fields inside them), toast, tooltip |

Also set globally: digits have equal width (`tabular-nums`) so amounts line up, thin lilac scrollbars, and no animations when the operating system asks for reduced motion.

### Primitives

The basic building blocks, in `src/components/brand/primitives/`. Behaviour (keyboard, focus trapping, Escape to close, screen-reader labels) comes from [Radix](https://www.radix-ui.com/primitives) (`radix-ui` 1.8.4), icons from `lucide-react`, toasts from `sonner`, the calendar from `react-day-picker`, the searchable list from `cmdk`.

| Component | Use it for | Notes |
| --- | --- | --- |
| `Button` | Every action | Variants: `primary` (one per screen), `secondary`, `ghost`, `danger`, `link`. Sizes: `md` 40 px, `sm` 30 px, `icon`, `icon-sm`. `loading` shows a spinner and disables it. `asChild` styles a Next.js `<Link>` as a button. |
| `Heading`, `Text` | All text | Pick the tag for structure, the `variant` for the look |
| `Input`, `Textarea` | Typed values | `leading`/`trailing` put an icon or unit inside (`₹`, `%`, `km`). Errors: `aria-invalid`. Numbers: `className="text-right"` |
| `Label` | Field labels | `required` shows the star; the field itself must be `required` too |
| `Select` | A fixed list of options (ERPNext Select fields) | For searching records (Customer, Item) use LinkField (step 3) |
| `Checkbox`, `RadioGroup`, `Switch` | Choices | `checked="indeterminate"` for "select all" when only some rows are selected. Switch = a setting that applies at once |
| `Tabs` | Status tabs on lists, sections of a document | `count` shows the number badge |
| `Badge` | Small labels, statuses | Pick a `tone`; `dot` for statuses |
| `Avatar` | People (round), organisations (square) | Initials when there is no picture |
| `Skeleton`, `Spinner` | Loading | Prefer Skeleton for tables and cards, so the page doesn't jump |
| `Alert`, `ErrorAlert` | Messages inside the page | `Alert` with a `tone`, `title` and `action`. `ErrorAlert error={...}` shows Frappe's own messages after a failed save or load, and nothing when there is no error |
| `Separator` | A line between groups | |
| `Dialog` | A task on top of the page ("Generate e-Way Bill") | Sizes `sm`/`md`/`lg`; parts: Header, Title, Description, Body (scrolls), Footer |
| `AlertDialog` | A question that must be answered ("Cancel this invoice?") | Doesn't close on an outside click; `AlertDialogAction tone="danger"` |
| `Sheet` | A side panel from the right (filters, preview) | Sizes `md`/`lg` |
| `Popover` | A small panel next to a button (date range, quick filter) | |
| `DropdownMenu` | A list of actions ("Create ▾", a row's "⋯") | Items can be `tone="danger"`, checkboxes, radios, sub-menus, shortcuts |
| `Tooltip` | A hint on hover or focus | Required on every icon-only button. Never the only place for important information |
| `Calendar` | A month calendar (weeks start on Monday) | Used inside DateField |
| `toast` | A short message after an action | `toast.success/error/warning/promise`. Errors that block the user go in the form instead |

`BrandProvider` (in `src/app/layout.tsx`) is mounted once: it sets the tooltip delay and places the toast area.

**Open and close animations** are tokens in `globals.css` too (`animate-pop-in`, `animate-content-in`, `animate-sheet-in` and their `-out` pairs), so every popup moves the same way. They turn off with the operating system's "reduce motion" setting.

### Form fields

In `src/components/brand/fields/`. Every field is **controlled**: you give it `value` and `onValueChange`, and it gives back the value **in ERPNext's format**, ready to send.

| Component | ERPNext field type | Value | Notes |
| --- | --- | --- | --- |
| `FormField` | – | – | The frame: label, field, hint or error. Passes `id`, `aria-describedby`, `aria-invalid` and `aria-required` to the field inside, so screen readers read the label and the error |
| `FieldGrid` | Section columns | – | 1 column on phones, 2–4 from medium screens up |
| `LinkField` | Link | record name, `string \| null` | Searches as you type through Frappe's own `frappe.desk.search.search_link` (`frappe/desk/search.py`), so the DocType's search fields, `filters` and the user's permissions apply, like Desk |
| `Combobox` | Select with many options | `string \| null` | A fixed list you can search (states, UOMs). LinkField is built on it |
| `DateField` | Date | `"YYYY-MM-DD" \| null` | Shown as dd-mm-yyyy. Type 15-12-2026, 15/12/26, 15122026, or pick from the calendar (button or Alt + ↓). `min`/`max` |
| `NumberField` | Int, Float, Percent | `number \| null` | Indian grouping (1,23,456.50) when you leave the field, plain while typing. `precision`, `unit` (%, kg), `min`/`max` |
| `CurrencyField` | Currency | `number \| null` | NumberField with the currency symbol (₹ by default) |
| `GstinField` | GSTIN (India Compliance) | `string` | Upper case, 15 characters, green tick when valid |

**Rules for forms:**
- Field errors go in `FormField error=...`, next to the field. Toasts are for the result of an action.
- The browser checks only for quick feedback. **ERPNext validates again on save**, and its message is shown.
- **No totals or tax maths in the browser.** A field may show a simple preview (qty × rate), but totals, GST and TDS come from ERPNext.
- Default values (today's date, the company) come from ERPNext's new document, not from the browser clock: the server and the browser can be in different time zones.

**Helpers in `src/lib/`:**
- `format.ts`: `formatNumber`, `formatCurrency`, `formatDate` (input / short / long), `parseNumber`, `parseDateInput`, `roundTo`. The date format is fixed to dd-mm-yyyy (ERPNext's Indian default) for now; later it comes from the site's System Settings.
- `gstin.ts`: `checkGstin()` returns the state, PAN and GST category, or the reason it is invalid. The rules (length, check digit, formats, state codes) are copied from India Compliance v16.12.0 (`gst_india/utils/__init__.py`, `validate_gstin_check_digit`; `gst_india/constants/__init__.py`). We tested it against India Compliance's own function on the dev bench with the GSTINs from the practice sessions.

### Data components

In `src/components/brand/data/`. Together they make Lumen's list page (status tabs, search, table, paging) and the items part of a document.

| Component | Use it for | Notes |
| --- | --- | --- |
| `DataTable` | Every list | White card, light header, 52 px rows. Columns: `key`, `header`, `cell`, `align: "right"` for amounts, `sortable`, `hideOnMobile`. Checkbox selection (select-all on the page, with the "some selected" state), `onRowClick` (click, or Enter on a focused row), skeleton rows on first load, dimmed rows on reload, an error row, an `empty` slot and a `footer` row for totals |
| `StatusPill` | Any ERPNext status | Picks the tone from the status (see below). `label` adds a prefix ("e-Invoice: Generated") |
| `StatusTabs` | The tabs above a list | `tabs` with counts; the screen filters the list |
| `SearchInput` | The list's search box | Clear button and Escape. Debounce in the screen before asking ERPNext |
| `FilterBar` | The row above the table | Filters on the left, actions (Export) on the right |
| `BulkActionBar` | Replaces the FilterBar while rows are selected | "3 selected", Clear, actions |
| `Pagination` | Under a list | "1–20 of 135", Previous/Next, rows per page. ERPNext pages with `limit_start` / `limit_page_length`; the total comes from `frappe.client.get_count` |
| `EmptyState` | No rows | Two cases: "no data yet" (with the create action) and "no matches" (with "Clear filters") |
| `ItemsTable` | A document's child table (Items, Taxes) | Numbered rows, add and remove, each column renders its own field (LinkField, NumberField, CurrencyField). The new row's first field gets the focus |
| `TotalsPanel` | Net total, taxes, grand total, in words | `emphasis` for the final line, `muted` for tax lines, `loading` while ERPNext recalculates |
| `Amount` | Any money value | ₹1,23,456.00, digits aligned |

**Sorting, filtering and paging are done by ERPNext**, not in the browser: the components show the state (`sort`, `page`, the active tab) and report changes, and the screen asks ERPNext again (`frappe.client.get_list` with `order_by`, `filters`, `limit_start`, `limit_page_length`). The demo on the preview page does it in the browser only because it has no server.

**Status tones.** Every status in ERPNext v16 and India Compliance (taken from the `status` options of 15 DocTypes, plus `einvoice_status` and `e_waybill_status`) is mapped once, by meaning, in `data/status-pill.tsx`:

| Tone | Meaning | Examples |
| --- | --- | --- |
| success | done | Paid, Completed, Ordered, Received, Delivered, Generated |
| warning | partly done, or waiting | Partly Paid, Partially Ordered, Partly Billed, Pending, On Hold, Auto-Retry |
| danger | late or failed | Overdue, Failed, Stopped |
| brand | open work in the flow | Open, Submitted, To Deliver and Bill, To Bill, To Receive, Not Started, In Process |
| neutral | not active | Draft, Unpaid, Cancelled, Closed, Lost, Expired, Return, Not Applicable |

Lumen decides where it shows a status (an Unpaid invoice is neutral: it isn't late yet). Desk's own colours are not consistent (Closed is green on a Sales Order, Draft is red on invoices), so we don't copy them. An unknown status is neutral.

### Layout

In `src/components/brand/layout/`. These give every screen the same frame. Lumen has two kinds of frame: the **app shell** for signed-in work, and the **focus shell** for single tasks without the app menu (log in, choose organisation, setup wizard).

```
 App shell                                      Focus shell
┌──────────┬────────────────────────────────┐   ┌──────────┬──────────────────────────┐
│ Org ▾    │ ☰  Sales / Invoices   [Search] │   │ ■ name   │                          │
│          ├────────────────────────────────┤   │          │   ┌──────────────────┐   │
│ Home     │ Title  (status)      [Actions] │   │ ✓ Step 1 │   │ Step 2 of 6      │   │
│ SALES    │ ┌──────┬──────┬──────┬──────┐  │   │ ● Step 2 │   │ Title            │   │
│  Orders  │ │ Stat │ Stat │ Stat │ Stat │  │   │ ○ Step 3 │   │ fields           │   │
│  Invoices│ └──────┴──────┴──────┴──────┘  │   │          │   ├──────────────────┤   │
│ ...      │ ┌─ Card ───────────┐ ┌─ Card ┐ │   │          │   │ Back    Continue │   │
│ User     │ └──────────────────┘ └───────┘ │   │ note     │   └──────────────────┘   │
└──────────┴────────────────────────────────┘   └──────────┴──────────────────────────┘
```

| Component | Use it for | Notes |
| --- | --- | --- |
| `AppShell` | The frame of every signed-in screen | `sidebar`, `topbar`, children. On desktop (lg, 1024 px and up) the sidebar stays in place while the page scrolls. Below that it is hidden and opens as a drawer from the menu button; the drawer closes on Escape, on the backdrop and on any link. "Skip to content" is the first Tab stop |
| `Sidebar` | The dark menu | The menu is data: `nav` = groups (`label`, `items`), items have `icon` (an element: `<House />`), `count`, `children`. The active link follows the URL; the longest matching link wins, so `/sales/quotations/SAL-QTN-0001` marks Quotations. Children show while their parent is active. **Filter `nav` by the user's roles** before passing it |
| `SidebarOrgSwitcher`, `SidebarUser` | Top and bottom of the sidebar | The ERPNext Company and the signed-in user. With children they open a menu (switch company; profile, log out) |
| `TopBar` | The white bar above the page | Breadcrumb on the left, search and buttons on the right, sticky. Includes the menu button on small screens |
| `TopBarSearch` | "Search or jump to" | A button that opens the search (the command palette comes with the screens); Ctrl+K or ⌘K from anywhere; an icon on phones |
| `Breadcrumb` | Where the page sits | `items` of `{ label, href? }`; the last is the current page. Phones show only the last |
| `Page` | The page body | Centred, at most 1200 px (`max-w-page`), 20 px between blocks. `width="narrow"` (768 px) for settings |
| `PageHeader` | Title row | The only h1, a description, `status` next to the title (a `StatusPill` on documents), `actions` on the right |
| `PageSection` | A titled block not in one card | "All orders" above a list |
| `PageColumns` | Main column plus side column | 2 : 1 on desktop, stacked below lg. `stickyAside` keeps totals in view beside a long form |
| `Card`, `CardHeader`, `CardBody`, `CardFooter` | Most content | `CardBody flush` for edge-to-edge tables and lists; the footer is the grey band for buttons |
| `CardList`, `CardListItem` | Rows in a card | Lumen's "Action required": title, meta line, an action or amount on the right |
| `DescriptionList` | Label and value pairs on a document | Billed to · Invoice date · Due date |
| `StatGrid`, `Stat` | Dashboard numbers | One box split by lines; `note` with a tone (danger "past due", warning "due this week"); `loading` |
| `ProgressSteps` | A document's place in its flow | Quoted ✓ → Confirmed → Delivered → Invoiced → Paid. The screen works out `current` from ERPNext fields (`status`, `per_delivered`, `per_billed`) |
| `FocusShell`, `ProductMark`, `WizardSteps`, `FocusPanel` | Log in, choose organisation, setup wizard | Dark panel with the steps (only done steps are links, so none is skipped), one centred card. `FocusPanel` with `onSubmit` is a form, so Enter submits. Below lg the panel shrinks to the product name |

`Page`, `PageHeader`, `Card`, `StatGrid` and `ProgressSteps` have no browser code, so server components can use them. `AppShell`, `Sidebar` and `TopBar` are client components.

### The preview page

Open **http://localhost:8080/design-system** to see every token, with its live value read from `globals.css`, and every component in all its states, with working popups and toasts, plus a sample quotation form with every field, Lumen's invoice list built from the data components, an items table with totals, every ERPNext status, and the layout pieces. Two full-page previews open from the Layout section: **/design-system/shell** (sidebar, top bar, a dashboard and a sales order; make the window narrow to see the drawer) and **/design-system/setup** (the setup wizard frame). Log in first so the ERPNext searches return records. Press Tab to see the focus ring. The page exists only in development (`npm run dev`); a production build answers 404.

## Calling Frappe: the data layer

Screens never call `fetch()` or write `useEffect` to load data. There are three layers, each in `src/lib/`:

```
 screen (React)      useDocList / useDoc / useSaveDoc ...     queries.ts       cache, loading, refresh after changes
        │
        ▼
 ERPNext documents   getList / getDoc / saveDoc / submitDoc   frappe-docs.ts   one function per Frappe API
        │
        ▼
 Frappe calls        frappeGet / frappePost                   frappe.ts        CSRF token, errors, server messages
        │  /api/method/...  (relative URL → Caddy → Frappe, with the sid cookie)
        ▼
 Frappe: frappe.client.get_list, get_count, get, save, submit, cancel, delete; frappe.model.mapper.make_mapped_doc
```

Always use **relative URLs** (`/api/method/...`), never `http://localhost:8000`: the relative URL keeps the request on the same address, so the browser sends the session cookie. Decision: [D23](06-decisions.md#d23--data-layer-frappes-own-apis-with-tanstack-query).

### Hooks (`queries.ts`), what screens use

| Hook | Use | Notes |
| --- | --- | --- |
| `useDocList(params)` | A list page | `rows`, `total` (for Pagination), `isLoading` (first load), `isFetching` (any load; old rows stay while the next page loads), `error`, `refetch`. Params: `doctype`, `fields`, `filters`, `orFilters` (search across fields), `orderBy`, `start`, `pageLength` |
| `useDocCount(params)` | One count | |
| `useDocCounts(doctype, filtersList, orFilters)` | Counts on status tabs | One count per filter set, in the same order |
| `useDocSum(doctype, field, filters)` | A total, e.g. what customers owe | Reloads with the DocType's lists |
| `useDocSumsBy(doctype, field, groupBy, filters)`, `useDocCountsBy(doctype, groupBy, filters)` | A total or a count per value, e.g. stock value per warehouse | One grouped query |
| `useReport(name, filters)` | One of ERPNext's script reports, e.g. "Stock Ledger" | `data.columns`, `data.result`, `data.total` (Frappe's total row), `data.summary` (headline figures), `data.message`. Not refreshed by saves on other screens |
| `useDoc(doctype, name)` | A document page | The whole document with child tables |
| `useSaveDoc(doctype)` | Create or update | `save.mutate(doc, { onSuccess })`, `save.isPending`, `save.error`. Send the document as Frappe returned it, including `modified` |
| `useSubmitDoc`, `useCancelDoc`, `useDeleteDoc` | Document actions | |
| `useDocMethod(doctype, method)` | Another whitelisted action on one document | `mutate({ name, ...args })` calls the method, then loads the document again. Example: Sales Order hold/close with `erpnext.selling.doctype.sales_order.sales_order.update_status` |
| `useMappedDoc(method, source)` | The next document in a chain | Unsaved, made by `make_mapped_doc` once per visit, not cached |

After any change, the returned document goes into the cache (its page shows it at once) and every list and count of that DocType reloads. When the change also updates other DocTypes on the server, pass them: `useSaveDoc("Sales Order", { related: ["Quotation"] })` (submitting an order sets its quotation to "Ordered").

**Cache rules** (`(app)/query-provider.tsx`): data is fresh for 30 seconds, then reloads quietly when you come back to the page or the tab. Validation, permission and not-found errors are not retried; network and server errors are retried once. A 403 makes the app check the session once, and an expired session goes to `/login`.

### Document functions (`frappe-docs.ts`)

| Function | Frappe API |
| --- | --- |
| `getList`, `getCount` | `frappe.client.get_list`, `frappe.client.get_count` (with `orFilters`, the count uses `get_list` with `{"COUNT": "*"}`: Frappe v16 rejects `count(name)` written as text) |
| `getSum(doctype, field, filters)` | `frappe.client.get_list` with `{"SUM": field, "as": "total"}` |
| `getSumsBy`, `getCountsBy` | The same with `group_by` |
| `runReport(name, filters)` | `frappe.desk.query_report.run`. Filters in the report's own format (v16: `item_code` and `warehouse` of the Stock Ledger are lists). Frappe's own total row comes as a plain list at the end; it is returned apart, as `total`. Prepared reports (Stock Balance) are not supported yet |
| `getDoc`, `getValue` | `frappe.client.get`, `frappe.client.get_value` |
| `saveDoc` | `frappe.client.save`: creates when there is no name, updates otherwise |
| `submitDoc`, `cancelDoc`, `deleteDoc` | `frappe.client.submit`, `cancel`, `delete` |
| `makeMappedDoc(method, source)` | `frappe.model.mapper.make_mapped_doc`: the next document in a chain (Sales Order → Delivery Note), filled but not saved, like Desk's "Create" button |
| `prepareDoc(doc, partyChanged)` | Our `custom_erp_backend.api.transaction.prepare`: fills and calculates a sales or buying document without saving it (see "Sales document forms") |
| `preparePayment({ allocations, paidAmount, modeOfPayment, postingDate })` | Our `custom_erp_backend.api.payment.prepare_payment`: a Payment Entry for one party's invoices, built by ERPNext, not saved (see "Payments") |

To list a child table (for example "Item Reorder"), pass `parent: "Item"`: Frappe checks read permission on the parent.

Filters are Frappe's: `[["status", "=", "Unpaid"], ["posting_date", ">=", "2026-12-01"]]` or `{ customer: "Nova Systems" }`.

### Errors and messages (`frappe.ts`)

Every error from Frappe becomes a `FrappeError` with `status`, `type` (Frappe's exception class) and `messages` (Frappe's own words, HTML removed). Measured on our dev site:

| Case | Status | `type` | Message |
| --- | --- | --- | --- |
| Required field empty | 417 | `MandatoryError` | Customer Name is mandatory |
| India Compliance check | 417 | `ValidationError` | Invalid GSTIN! The check digit validation has failed... |
| Saving an old copy | 417 | `TimestampMismatchError` | ... has been modified after you have opened it. Please refresh... |
| No permission | 403 | `PermissionError` | User ... does not have doctype access via role permission for document Sales Invoice |
| Not logged in | 403 | `PermissionError` | You are not permitted to access this resource. Login to access |
| POST without CSRF token | 400 | | |

- **Show errors with `<ErrorAlert error={...} />`** above the form or list. Frappe's messages name the field by its label, not its fieldname, so they are not attached to single fields.
- **Check in the browser what the user can fix there** (a required name, a valid GSTIN) and show it on the field with `FormField error`. Everything else is ERPNext's job.
- **Messages with a successful answer** (`msgprint` warnings, notes) appear as toasts automatically.
- The **CSRF token** is stored once by the app frame; `frappePost` sends it.

### The reference screen: Sales → Customers

`src/app/(app)/sales/customers/` is the first real screen and the pattern for list screens: status tabs with counts, a search over name and GSTIN (debounced 300 ms, sent as `orFilters`), sorting, paging, the empty states, and an "Add customer" dialog that checks the name and GSTIN in the browser, guesses the GST category from the GSTIN, and shows ERPNext's errors with `ErrorAlert`. ERPNext adds " - 1" to a repeated customer name, so the list shows the record name when it differs.

### Sales document forms: Quotations, Sales Orders, Delivery Notes, Sales Invoices

`src/app/(app)/sales/quotations/`, `orders/`, `delivery/` and `invoices/` follow one pattern: a list page, `new/`, and `[name]/` for an existing one, both showing the same form (`QuotationForm`, `SalesOrderForm`, `DeliveryNoteForm`, `SalesInvoiceForm`). Decision: [D24](06-decisions.md#d24--sales-forms-are-calculated-by-erpnext-on-the-server-without-saving).

```
 user picks customer / item / qty / rate
   │
   ▼
 useTransactionDraft.change(...)       the form shows the change at once
   │  400 ms after the last change
   ▼
 prepareDoc(doc, partyChanged)  ──►  backend prepare: ERPNext fills prices, addresses,
   │                                   GST (CGST+SGST or IGST), totals, amount in words
   ▼
 the draft takes ERPNext's values      an older answer is dropped if the user typed again
   │
   ▼
 Save as draft → frappe.client.save    Save and submit → save, then frappe.client.submit
```

The shared parts are in `src/app/(app)/_transaction/`, used by selling and buying alike (they were under `sales/` until buying came; [D28](06-decisions.md#d28--one-set-of-document-parts-for-selling-and-buying)).

- **`_transaction/use-transaction-draft.ts`**: holds the document being edited. `change(update, { party, recalculate })` updates it; `party: true` (customer changed) asks ERPNext for the customer's addresses, place of supply and tax template; `recalculate: false` is for fields that change no amount (valid till, terms). Each item row has a `__key` so React keeps the right inputs while rows come back from the server; it is removed before sending. The browser warns before leaving a page with unsaved changes.
- **`_transaction/transaction-list.tsx`**: the whole list page from a few settings (DocType, path, tabs, columns): status tabs with counts, search over number and customer (`partyNameField="supplier_name"` for buying), sort, paging, empty states.
- **`_transaction/document-loader.tsx`**: loads one document for `[name]/`, with the skeleton and ERPNext's error (not found, no permission).
- **`_transaction/document-actions.tsx`**: `useDocumentActions` (Save as draft, Save and submit, Cancel, with toasts and the move from `/new` to `/NAME`) and `useConfirm` (one confirm dialog per form).
- **`_transaction/parts.tsx`**: `TransactionItems` (the items table: item search, qty with its unit, rate, amount from ERPNext, the item's GST rate), `TransactionSummary` (subtotal, each tax row, rounding, total, amount in words, and the action buttons; the rows come from `totalsRows(doc)`, which the invoice paper uses too), `PartyCard` (billing address, GSTIN, place of supply; `kind="supplier"` for buying documents). `TransactionItems itemFilters={PURCHASE_ITEMS}` offers purchase items instead of sales items.
- **`_transaction/roles.ts`**: which roles see which buttons, for doctypes where ERPNext's own permissions differ by role (`INVOICE_ROLES`, `INVOICE_CANCEL_ROLES`, `SUPPLIER_CREATE_ROLES`, `PURCHASE_ROLES`, `RECEIPT_ROLES`, `BILL_ROLES`, `hasAnyRole(session, roles)`). It only keeps the screen tidy; Frappe still checks every call. `TransactionList canCreate={false}` hides "New …". See [D26](06-decisions.md#d26--invoice-buttons-follow-erpnexts-role-permissions-a-submitted-invoice-shows-as-paper).
- **The browser checks** only that there is a customer and at least one item with a quantity. Everything else (prices, taxes, HSN codes, mandatory fields) is ERPNext's, shown with `ErrorAlert`.
- **After submit** the form is read-only. A cancelled document shows a note; ERPNext's "Amend" comes later.
- **POSTs when a page opens need the session first**: Frappe refuses a POST without the CSRF token, which arrives with the session. `DocumentLoader` waits for `useSession()`, and the `new/` pages pass `session ? source : null` to `useMappedDoc`. Without this, opening such a page directly (a link or a reload) fails with "Invalid Request".
- **The next document in a chain** opens as an unsaved form from a URL: an open quotation's "Make sales order" goes to `/sales/orders/new?quotation=NAME`, where `useMappedDoc` asks ERPNext's `make_sales_order` for the order (customer, items, prices, taxes, each row linked to its quotation row). Nothing is saved until the user saves. See [D25](06-decisions.md#d25--the-next-document-in-a-chain-opens-as-an-unsaved-form-from-a-url).

**Quotation:** tabs All, Draft, Open (Open and Replied), Ordered (Ordered and Partially Ordered), Lost, Expired. A submitted quotation offers "Cancel quotation" and, while Open, Replied or Partially Ordered, "Make sales order".

**Sales Order** (Lumen screen 14):
- Fields: customer, customer's PO number, order date, **Deliver by** (required; copied to every row, because ERPNext sets the order's date to the latest row date on save), **Deliver from** (optional warehouse, copied to every row like Desk; empty means the item's or the company's default warehouse).
- After submit: Lumen's progress strip (Quoted → Confirmed → Delivered → Invoiced) with "Delivered 0% · Billed 0%", and the actions Put on hold / Resume, Close / Re-open (ERPNext's `update_status`) and Cancel order. Submitting or cancelling an order refreshes its quotation (Ordered / Open again).
- **Create delivery** (top right, as in Lumen) on submitted orders with goods still to deliver.
- List: Lumen's columns (Order, Customer, Date, Deliver by, Value, Delivery, Billing). ERPNext's combined status ("To Deliver and Bill") is not shown; a draft, cancelled, on-hold or closed order shows that status in the Delivery column. Tabs: All, Draft, To deliver, To bill, Completed, On hold.

**Delivery Note** (Lumen screen 15, "Dispatch goods"):
- `/sales/delivery` starts with **Pending deliveries**: submitted orders with goods still to deliver, the due date first (Pending, Partly Delivered or Overdue). A click opens `/sales/delivery/new?order=NAME`, made by ERPNext's `make_delivery_note`: only what is still to deliver, each row linked to its order row. Below it, the delivery notes: tabs All, Draft, To bill, Completed, Cancelled.
- Fields: customer (locked when the rows come from an order), **dispatch date** (another date than today sets `set_posting_time`, otherwise ERPNext posts at the moment of saving), **warehouse** (copied to every row; ERPNext then reads the stock there), transporter name and vehicle number (for the e-way bill later), instructions.
- Each row shows **"In stock 48"** under the quantity (`TransactionItems showStock`), red ("Only 10 in stock") when the row asks for more. Submitting is stopped in the browser then; ERPNext would refuse it anyway. Lower a quantity to deliver part now and the rest later: the next delivery from the order offers what is left. The form asks ERPNext once when it opens (`prepareOnLoad`), so a saved draft shows today's stock.
- The transporter is a name, not a link to a Supplier: sales users can't search suppliers.
- Submitting takes the goods out of stock and updates the order (Delivered %); cancelling puts them back.
- **Create invoice** (top right) on submitted delivery notes still to bill, for accounts users.

**Sales Invoice** (Lumen screens 16 and 17):
- **Who:** ERPNext gives Sales Invoice to Accounts User (read, create, submit) and Accounts Manager (also cancel). Sales roles have no access at all, so Invoices is in their menu only for accounts roles, and "Create invoice" on orders and deliveries shows only for them. Accounts User doesn't see "Cancel invoice".
- **Where from:** "Create invoice" on a submitted order (To Deliver and Bill, To Bill) opens `/sales/invoices/new?order=NAME` (ERPNext's `sales_order.make_sales_invoice`); on a delivery note (To Bill, Partially Billed) `/sales/invoices/new?delivery=NAME` (`delivery_note.make_sales_invoice`). Only what is still to bill comes over, each row linked to its order or delivery row. "New invoice" on the list starts a blank one.
- Fields: customer (locked when the rows come from an order or a delivery), customer's PO number, **invoice date** (another date than today sets `set_posting_time`), **due date** (not before the invoice date; ERPNext's mapping sets it to the invoice date when the customer has no payment terms), terms.
- **"Goods leave stock with this invoice"** (`update_stock`): for goods sent without a delivery note. On, it shows a Warehouse field and "In stock" under each row, and blocks submitting a row with too little stock, like a delivery note. It is hidden when the rows come from a delivery note: that delivery already took the goods.
- Lower a quantity to bill part now and the rest later; the order or delivery offers the rest next time.
- **A submitted invoice is shown as paper** (screen 17), not as a read-only form: company and GSTIN, "Tax invoice" and number, billed to (address, GSTIN or "Unregistered"), invoice and due dates, place of supply, the items with HSN and GST rate, the totals, and the IRN when there is one. Beside it: **Balance due** (outstanding amount, "₹X received of ₹Y", status) and **Compliance** (e-invoice and e-way bill status from India Compliance).
- **Download PDF** opens Frappe's `download_pdf` for the "GST Tax Invoice" print format (India Compliance) in a new tab. It is a plain link: the browser sends the session cookie, and a GET needs no CSRF token.
- Submitting posts the sale to the accounts and updates the order and delivery (Billed %). Cancelling (Accounts Manager) reverses it; ERPNext refuses to cancel an invoice with payments against it.
- List: Lumen's columns (Invoice, Customer, Date, Due, Amount, Balance, Payment, E-invoice). Tabs: All, Draft, Unpaid (Unpaid, Partly Paid and their "Discounted" forms), Overdue, Paid, Cancelled.
- **Record payment** (beside the balance) opens Receivables with this invoice allocated.
- Not yet: Send on WhatsApp, Send reminder, Export, credit notes (returns), generating the e-invoice IRN and e-way bill (India Compliance's own buttons, later).

### Buying: Suppliers and Purchase Orders

**Suppliers** (`buying/suppliers/`, Lumen screen 20): name and group, GSTIN, TDS category (India Compliance's names without the PAN-type suffix: "Professional Fees"), **Payable** (the supplier's outstanding purchase bills, one grouped sum for the page: `useDocSumsBy("Purchase Invoice", "outstanding_amount", "supplier", …)`) and status. **Add supplier** is shown only to Purchase Master Manager, the one role ERPNext lets create suppliers: name, type, group, GSTIN (checked like India Compliance does), PAN (taken from the GSTIN, or typed; needed for TDS) and the TDS category. India Compliance chooses in-state or out-of-state GST from the GSTIN, so no address is needed to start.

**Purchase Order** (`buying/orders/`, Lumen screen 22), the sales order pattern with the supplier:
- Fields: supplier, order date, **Required by** (`schedule_date`, copied to every row like Desk), **Receive into** (optional warehouse, copied to every row), items from the Standard Buying price list, terms. `prepare` fills the supplier's GSTIN and address and the input GST template (CGST + SGST in Delhi, IGST from other states).
- After submit: Ordered → Received → Billed with "Received 0% · Billed 0%", and Put on hold / Resume, Close / Re-open (ERPNext's `purchase_order.update_status`), Cancel order.
- List: Order, Supplier, Expected, Value, Received · billed, Status. Tabs: All, Draft, To receive, To bill, Completed, Cancelled.
- Purchase User and Purchase Manager create and submit orders; other roles read them.
- **Receive goods** (top right) on submitted orders with goods still to come.

**Goods receipt** (Purchase Receipt, `buying/receipts/`, Lumen screen 23):
- `/buying/receipts` starts with **Expected goods**: submitted orders with goods still to arrive, the earliest expected first. A click opens `/buying/receipts/new?order=NAME`, made by ERPNext's `make_purchase_receipt`: what is still to receive, each row linked to its order row. Below it, the receipts: tabs All, Draft, To bill, Completed, Cancelled.
- Fields: supplier (locked when the rows come from an order), supplier challan (`supplier_delivery_note`), receipt date (another date than today sets `set_posting_time`), warehouse for accepted goods, and **Rejected goods go to** (`rejected_warehouse`, required when anything is rejected).
- Items: Ordered (still expected from the order: its quantity minus what other receipts brought), **Accepted** (`qty`), **Rejected** (`rejected_qty`) and Complete or Partial. ERPNext requires received = accepted + rejected, and fills `received_qty` only when it is empty, so the form sets it on every change, as Desk's script does. Prices come from the order; the amounts are in the summary.
- **Confirm receipt** submits it: accepted goods go into the warehouse, rejected goods into the rejected warehouse, and the order's Received % goes up (ERPNext counts rejected goods as received). **Cancel receipt** reverses it.
- Only **Purchase User** makes receipts here. ERPNext also lets Stock User and Stock Manager create them, but making one reads the supplier's Address, which those roles can only read for addresses they own, so it fails for them in Desk too. See [D29](06-decisions.md#d29--goods-receipts-follow-what-standard-permissions-allow).
- **Create bill** (top right) on a submitted receipt that is not fully billed, for the accounts roles. Accounts users can open receipts but not orders, so for them the Ordered column is empty (`ORDER_READ_ROLES`).

**Bills** (Purchase Invoice, `buying/bills/`, Lumen screen 24):
- `/buying/bills`: tabs All, Draft, Unpaid, Overdue, Paid, Cancelled; columns Bill, Supplier, Supplier no., Date, Due, TDS, Net payable, To pay, Status.
- A bill is usually made from a goods receipt (`/buying/bills/new?receipt=NAME`, ERPNext's `purchase_receipt.make_purchase_invoice`) or, for services that have no receipt, from the order (`?order=NAME`, `purchase_order.make_purchase_invoice`). The supplier is then locked.
- Fields: supplier, **supplier invoice no.** (`bill_no`) and **bill date** (`bill_date`), both required here because the GST input credit needs them; posting date (another date than today sets `set_posting_time`); due date.
- **TDS while you type:** the backend `prepare` runs India Compliance's TDS calculation on every change. The **TDS** card shows the section, rate, tax base and amount (`tax_withholding_entries`), or why there is none (the supplier has no section, or this year's bills are still below the threshold). The summary reads Invoice value → GST → Gross invoice → TDS → **Net payable**; the TDS is ERPNext's "Deduct" tax row on the TDS Payable account.
- **Submit bill** posts the purchase, GST input and TDS. A submitted bill shows **To pay** with **Pay supplier** (opens Payables with the bill allocated) and **Cancel bill**.
- Accounts User and Accounts Manager make bills; Purchase User only reads them. Accounts User can read receipts but not orders, so with standard permissions accountants bill from receipts; "Create bill" on an order shows only to someone with both a purchase and an accounts role. See [D30](06-decisions.md#d30--bills-are-made-from-receipts-tds-is-india-compliances).
- ERPNext counts service rows as "to receive" too: an order for services stays **To Receive** after it is billed, until it is received or closed.

### Payments: Receivables and Payables

`src/app/(app)/payments/` (Lumen screen 18). Menu: Payments → Receivables, Payables (accounts roles; ERPNext gives Payment Entry to Accounts User and Accounts Manager). Decision: [D27](06-decisions.md#d27--payments-are-built-by-erpnext-from-the-invoices-they-settle).

- **Totals** at the top: Outstanding (all submitted sales invoices' `outstanding_amount`), Overdue (the part past the due date), Unallocated (advances: `unallocated_amount` of submitted "Receive" payments). They use `useDocSum`, a `SUM` through `frappe.client.get_list`.
- **Receive payment** (`_payment/payment-card.tsx`, shared with Payables): customer, amount, mode of payment, reference (UTR or cheque number; required for bank modes, as ERPNext requires it), payment date, and the customer's open invoices, oldest due first. Typing an amount allocates it to the oldest invoices first; each allocation can be changed by hand, and then the amount follows the allocations. More than the allocations stays unallocated, as an advance.
- **Save payment**: `preparePayment` (our backend builds the Payment Entry with ERPNext's `get_payment_entry`), then `saveDoc` and `submitDoc`. The invoices' outstanding amounts and statuses (Paid, Partly Paid) are ERPNext's, refreshed after the save.
- **"Record payment"** on a submitted invoice with a balance opens `/payments/receivables?invoice=NAME`: the customer is chosen and that invoice is allocated in full.
- **Payments received**: the list of "Receive" payments; a click opens `/payments/NAME` with the details, the invoices it settled and **Cancel payment** (the invoices are open again).
- **Payables** (`/payments/payables`, Lumen screen 25) is the same page for the other side (`PAY` in `_payment/sides.ts`): totals Payables (open bills' `outstanding_amount`, net of TDS), Due this week (due in 7 days or overdue) and TDS held (`taxes_and_charges_deducted` of submitted bills); **Pay supplier** against the supplier's open bills; **Payments made**. "Pay supplier" on a bill opens `?bill=NAME`.

### Inventory: Items, Warehouses, Stock ledger

`src/app/(app)/stock/` (Lumen screens 26–28). `/stock` opens Items. Decision: [D31](06-decisions.md#d31--inventory-shows-erpnexts-own-stock-figures).

- **Items** (`/stock/items`): name, code and group, HSN/SAC, unit, stock in all warehouses and a status: In stock, Low stock, Out of stock, Service or Disabled. Tabs are kinds of item (All, Stock items, Services, Disabled); the search covers name, code and HSN/SAC.
- **One item** (`/stock/items/NAME`): totals (in stock, value, reserved for sales orders, on order from suppliers), details, and one row per warehouse with the projected quantity and reorder level.
- **Add item** (Item Manager): code, name, group, unit, HSN/SAC, keep stock or not. **GST rate** shows only to roles that read Item Tax Templates, **Selling rate** only to Sales Master Manager (ERPNext makes the Item Price from it).
- **Warehouses** (`/stock/warehouses`): a card per warehouse of the company: items in stock, stock value, and pending dispatch (items reserved for sales orders). **Add warehouse** (Item Manager) puts it under the company's top group unless another is picked.
- **Stock ledger** (`/stock/ledger`): ERPNext's "Stock Ledger" report for a period (default: the last 30 days), an item and a warehouse; newest first; the balance is per item and warehouse. With both an item and a warehouse, ERPNext adds the opening balance. **Export** downloads all rows of the period as CSV, oldest first. Vouchers link to our screens when we have one and the role may open it.

| | Items, Warehouses | Stock figures | Stock ledger | Add |
| --- | --- | --- | --- | --- |
| Stock User | yes | yes | yes | no |
| Stock Manager | yes | yes | no | no |
| Item Manager | yes | no | no | yes |
| Accounts Manager | not in the menu | no | yes | no |

### Reports

`src/app/(app)/reports/` (Lumen screen 35). Each screen runs one of ERPNext's own reports with Desk's default filters and shows what it returns. Decision: [D32](06-decisions.md#d32--reports-are-erpnexts-own-shown-in-our-design).

| Screen | ERPNext report | Filters |
| --- | --- | --- |
| `/reports/profit-and-loss` | Profit and Loss Statement | fiscal year, dates, one column or by half-year, quarter, month |
| `/reports/balance-sheet` | Balance Sheet | the same |
| `/reports/trial-balance` | Trial Balance | fiscal year, dates, net or gross balances |
| `/reports/general-ledger` | General Ledger | dates, account (a group too), customer or supplier |
| `/reports/receivables` | Accounts Receivable | as on date, customer |
| `/reports/payables` | Accounts Payable | as on date, supplier |

- **The list of reports** is in `_reports/reports.ts`: title, description, path and roles. The hub, the menu entry and the breadcrumb read it. Add a report there.
- **Period:** `usePeriod()` starts with the whole fiscal year that contains the server's today, as Desk does. The dates stay inside the year, because ERPNext moves dates outside it.
- **Drill down:** an account opens its general ledger for the same period; a customer or supplier in an ageing report opens theirs; a voucher opens our screen when there is one (`_transaction/vouchers.ts`).
- **Trial balance, net or gross:** with "Net balances" (Desk's default) ERPNext sets debits off against credits inside each group, so the Total row adds the main groups' net balances and is smaller than the sum of the accounts. "Gross balances" shows everything debited and credited.
- **Ageing** is by due date: Not due, 0–30, 31–60, 61–90, 91–120 and over 120 days. A payment not matched to an invoice shows as a negative amount.
- **Export** downloads the report as CSV with plain numbers.
- **Wide tables:** `pinned: true` on a DataTable column keeps it in view while the others scroll sideways.

| | Profit and loss, Balance sheet, Trial balance, General ledger | Receivables | Payables |
| --- | --- | --- | --- |
| Accounts User, Accounts Manager | yes | yes | yes |
| Auditor | yes (no customer or supplier filter) | no | yes |
| Purchase User | no | no | no (see D32) |

### Low-level helpers

| Helper | Use |
| --- | --- |
| `frappeGet(method, params)` | Any whitelisted method with GET. Objects and arrays in `params` are sent as JSON |
| `frappePost(method, data)` | Any whitelisted method with POST, with the CSRF token |
| `login(usr, pwd)`, `logout()` | `POST /api/method/login`, `/logout` |
| `getSessionInfo()` | Who is logged in (our backend API). Inside app pages, use `useSession()` instead |

## How login, the session and CSRF work

```
 Browser (Next.js page)                 proxy :8080            Frappe
 ──────────────────────                 ───────────            ──────
 1. POST /api/method/login  {usr, pwd}  ───────────────────►  checks the password
                                        ◄───────────────────  Set-Cookie: sid=... (HttpOnly)
 2. GET  /api/method/custom_erp_backend.api.session.get_session_info
         (cookie sent automatically)    ───────────────────►  finds the session
                                        ◄───────────────────  {user, full_name, roles, company, today, csrf_token, ...}
 3. POST /api/method/logout
         header X-Frappe-CSRF-Token     ───────────────────►  token matches → logged out
```

1. **Login.** The login page sends the user name and password. Frappe answers with the `sid` cookie. The cookie is **HttpOnly**: JavaScript cannot read it, the browser just sends it.
2. **Session check.** The app frame calls `getSessionInfo()` once. A logged-in user gets their name, roles, company and the session's **CSRF token**; pages read it with `useSession()`.
3. **Changing data.** Every POST, PUT or DELETE from a logged-in user must carry the token in `X-Frappe-CSRF-Token`. Without it, Frappe answers 400 "Invalid Request". This protects users against other websites sending requests in their name.

After login, the login page returns to the page in `?redirect-to=` (same-site paths only). Our proxy check sets it too: opening `/sales/invoices` while logged out goes to `/login?redirect-to=/sales/invoices`. Desk uses this: opening `/desk` while logged out goes to `/login?redirect-to=/desk`, our login page, and back to Desk.

## The app frame

Every signed-in page is in `src/app/(app)/` and gets the Lumen frame (sidebar, top bar) from `AppFrame`. Decision: [D22](06-decisions.md#d22--the-app-frame-checks-the-login-in-the-browser-the-menu-follows-roles).

```
 Browser opens /sales/invoices
   │
   ▼
 src/proxy.ts ── no sid cookie, or sid=Guest ──► 307 /login?redirect-to=/sales/invoices
   │ cookie present
   ▼
 page sent (static) ─► AppFrame asks get_session_info
                          ├─ Guest (expired session) ─► /login?redirect-to=...
                          ├─ Website User ───────────► "This account can't use the app"
                          ├─ server down ────────────► "The server is not answering" + Try again
                          └─ System User ────────────► sidebar with the menu for their roles
```

- **The menu** is in `(app)/navigation.tsx`. Each entry lists the ERPNext roles that see it; a parent shows when one of its children does. Example: a user with only Sales User sees Home, Sales (Overview, Quotations, Orders, Delivery, Customers); Invoices is for Accounts User and Accounts Manager, because ERPNext gives sales roles no access to Sales Invoice. Hiding a menu entry is not security: Frappe checks permissions on every call.
- **The user menu** (bottom of the sidebar): Log out, and "Open ERPNext Desk" for System Managers.
- **`useSession()`** gives a page the user, roles, company, currency, `today` and `csrf_token`. It is `null` for a moment while Frappe answers; show `<PageSkeleton />` then. The frame always renders the page, so its static parts appear at once and Next.js can prefetch it.
- **Placeholder pages.** Every menu link without a screen shows "This screen is being built" (`(app)/[...slug]/page.tsx`). A real screen added at, for example, `(app)/sales/invoices/page.tsx` takes over that URL by itself. An unknown URL shows the 404 page (the status is 200, because the check runs in streamed content).
- **Pages with a name in the URL** (`/sales/quotations/[name]`) are known only at request time. The sidebar and breadcrumb read the URL, so each is wrapped in its own `<Suspense>` in the frame; read `params` inside `<Suspense>` in the page too, or `next build` fails with "URL data outside of `<Suspense>`".
- **Today's date** comes from the server (`session.today`), in the server's time zone. Never use the browser clock for posting or due dates.

## Commands

Run them inside the dev container, in `/workspace/web`:

```bash
npm install          # after package.json changes
npm run lint         # ESLint
npx tsc --noEmit     # type check
npm run build        # production build check
```

The dev server (`npm run dev`) starts by itself in the `web` container. To see its output, run `docker logs -f custom-erp_devcontainer-web-1` outside the container.

## Next.js 16.5 notes

- `next.config.ts` has `cacheComponents: true` and `partialPrefetching: true` (the create-next-app 16.5 defaults).
- Next.js 16.5 writes an `AGENTS.md` file (instructions for AI coding tools) on every `next dev`. We turned that off with `agentRules: false` and `experimental.agentUpgrade: false`.
- With Cache Components, Next.js keeps recently visited pages mounted but hidden (React `<Activity>`), so going back is instant and keeps their state. Browser tests must look only at visible elements (Playwright: `.filter({ visible: true })`), or they find the hidden page's fields too.
- The bundled Next.js docs are in `node_modules/next/dist/docs/`. Check them when an API behaves differently from older Next.js versions.

## What comes next

- The app frame is done (login, session, menu by role, placeholders).
- The design system is complete (steps 1–5). Decisions: [D17](06-decisions.md#d17--our-own-design-system-on-radix-and-tailwind) to [D20](06-decisions.md#d20--one-app-shell-the-menu-is-data-filtered-by-role).
- The data layer is done, with Sales → Customers as the reference screen.
- Selling, step 1: Quotations (list, form, save, submit, cancel), the pattern for every sales document.
- Selling, step 2: Sales Orders (from a quotation or blank, delivery date and warehouse, progress, hold, close, cancel).
- Selling, step 3: Delivery (pending deliveries, delivery notes from an order or blank, stock per row, partial delivery, cancel).
- Selling, step 4: Sales Invoices (from an order, a delivery or blank, optional stock update, paper view, PDF, balance, compliance, cancel by Accounts Manager).
- Payments, step 1: Receivables (totals, receive a payment against several invoices, record payment from an invoice, cancel a payment).
- Buying, step 1: Suppliers (GSTIN, TDS, payable, add) and Purchase Orders (supplier GST, required-by date, progress, hold, close, cancel).
- Buying, step 2: Goods receipt (expected goods, accepted and rejected quantities, rejected warehouse, cancel).
- Buying, step 3: Bills with TDS (from a receipt, an order or blank; TDS shown while typing) and Payables (pay suppliers against bills).
- Inventory: Items, Warehouses and the Stock ledger report.
- Reports: Profit and loss, Balance sheet, Trial balance, General ledger, Receivables and Payables ageing.
- Not built in Phase 1 screens yet: Requisitions (Material Request), Sales and Buying overviews, the home dashboard, GST and TDS, Settings, the onboarding wizard. The menu shows them as placeholders. The plan for each is in [12 – Status and handover](12-status-and-handover.md#what-is-left-module-by-module).
- Screens are built the hybrid way: key screens hand-designed, the rest drawn from ERPNext's form definitions. See [D21](06-decisions.md#d21--screens-are-built-the-hybrid-way).

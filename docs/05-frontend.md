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
│   │   ├── page.tsx              "/": development check page (session status)
│   │   ├── login/page.tsx        "/login": login form
│   │   └── design-system/        "/design-system": preview of every token (development only)
│   ├── components/
│   │   └── brand/                our design system (see below)
│   │       ├── index.ts          the only import path for screens
│   │       ├── tokens/           typography, tones, focus, motion, sizes, layers
│   │       ├── primitives/       Button, Input, Select, Dialog, Menu, Tabs, Toast, Calendar...
│   │       ├── fields/           FormField, LinkField, DateField, CurrencyField, GstinField...
│   │       └── data/             DataTable, StatusPill, StatusTabs, ItemsTable, TotalsPanel...
│   └── lib/
│       ├── cn.ts                 joins Tailwind classes, knows our token names
│       ├── format.ts             Indian numbers (₹1,23,456.00) and dates (dd-mm-yyyy)
│       ├── gstin.ts              GSTIN check, same rules as India Compliance
│       └── frappe.ts             helper for calling Frappe
├── public/                       static files
├── next.config.ts
├── eslint.config.mjs
├── tsconfig.json
└── package.json
```

## Design system (`src/components/brand/`)

Every screen is built from one set of tokens and components, so fonts, fields, hover, focus, popups and statuses look and behave the same everywhere. The idea follows the `brand/` folder of our juumeai frontend: Radix for behaviour (keyboard, focus, screen readers), `class-variance-authority` for variants, Tailwind for the look. The look is Lumen's.

It is built in steps on the branch `feat/design-system`:

| Step | Layer | Contents | Status |
| --- | --- | --- | --- |
| 1 | `tokens/` | CSS tokens in `globals.css`, class maps, `cn()`, the `/design-system` preview page | done |
| 2 | `primitives/` | Button, Input, Select, Checkbox, Switch, Dialog, Sheet, Popover, DropdownMenu, Tooltip, Tabs, Toast, Skeleton, Badge | done |
| 3 | `fields/` | FormField (label, hint, error), LinkField, DateField, CurrencyField, GSTINField | done |
| 4 | `data/` | DataTable, StatusPill (ERPNext status → tone), StatusTabs, FilterBar, BulkActionBar, EmptyState, ItemsTable, TotalsPanel | done |
| 5 | `layout/` | AppShell, Sidebar, TopBar, PageHeader, Breadcrumb, Card | next |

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
| `layer` | Stacking order: sticky, sidebar, dropdown, overlay, modal, toast, tooltip |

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

### The preview page

Open **http://localhost:8080/design-system** to see every token, with its live value read from `globals.css`, and every component in all its states, with working popups and toasts, plus a sample quotation form with every field, Lumen's invoice list built from the data components, an items table with totals, and every ERPNext status. Log in first so the ERPNext searches return records. Press Tab to see the focus ring. The page exists only in development (`npm run dev`); a production build answers 404.

## Calling Frappe

Always use the helpers in `src/lib/frappe.ts`, and always **relative URLs** (`/api/method/...`), never `http://localhost:8000`. The proxy sends `/api/...` to Frappe, and the relative URL keeps the request on the same address, so the browser sends the session cookie.

| Helper | Use |
| --- | --- |
| `frappeGet(method, params)` | Read data: `GET /api/method/<method>?...` |
| `frappePost(method, data, csrfToken)` | Change data: `POST /api/method/<method>` with the CSRF header |
| `login(usr, pwd)` | `POST /api/method/login` |
| `logout(csrfToken)` | `POST /api/method/logout` |
| `getSessionInfo()` | Who is logged in, plus the CSRF token (our backend API) |

Errors from Frappe are thrown as `FrappeError`, with Frappe's own message (for example "Invalid Login. Try again.") and the HTTP status.

## How login, the session and CSRF work

```
 Browser (Next.js page)                 proxy :8080            Frappe
 ──────────────────────                 ───────────            ──────
 1. POST /api/method/login  {usr, pwd}  ───────────────────►  checks the password
                                        ◄───────────────────  Set-Cookie: sid=... (HttpOnly)
 2. GET  /api/method/custom_erp_backend.api.session.get_session_info
         (cookie sent automatically)    ───────────────────►  finds the session
                                        ◄───────────────────  {user, full_name, csrf_token}
 3. POST /api/method/logout
         header X-Frappe-CSRF-Token     ───────────────────►  token matches → logged out
```

1. **Login.** The login page sends the user name and password. Frappe answers with the `sid` cookie. The cookie is **HttpOnly**: JavaScript cannot read it, the browser just sends it.
2. **Session check.** Pages call `getSessionInfo()`. A logged-in user gets their name and the session's **CSRF token**.
3. **Changing data.** Every POST, PUT or DELETE from a logged-in user must carry the token in `X-Frappe-CSRF-Token`. Without it, Frappe answers 400 "Invalid Request". This protects users against other websites sending requests in their name.

After login, the login page returns to the page in `?redirect-to=` (same-site paths only). Desk uses this: opening `/desk` while logged out goes to `/login?redirect-to=/desk`, our login page, and back to Desk.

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
- The bundled Next.js docs are in `node_modules/next/dist/docs/`. Check them when an API behaves differently from older Next.js versions.

## What comes next

- The design system, step 5: layout (see above). Decision: [D17](06-decisions.md#d17--our-own-design-system-on-radix-and-tailwind).
- How the real screens are built (hand-built, generated from ERPNext's form definitions, or a mix) is still **open**. See [06 – Decisions](06-decisions.md#open-how-screens-are-built).

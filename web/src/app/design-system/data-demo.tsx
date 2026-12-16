"use client";

import { Bell, Download, FileText, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";

import {
  Amount,
  BulkActionBar,
  Button,
  Combobox,
  CurrencyField,
  type DataColumn,
  DataTable,
  DataTableFooterCell,
  EmptyState,
  FilterBar,
  Heading,
  ItemsTable,
  NumberField,
  Pagination,
  SearchInput,
  type SortState,
  STATUS_TONES,
  StatusPill,
  StatusTabs,
  Switch,
  Text,
  toast,
  type Tone,
  TotalsPanel,
} from "@/components/brand";
import { formatDate } from "@/lib/format";

/* Sample rows, shaped like ERPNext Sales Invoice list data (Lumen's sample customers). */
type Invoice = {
  name: string;
  customer: string;
  posting_date: string;
  due_date: string;
  grand_total: number;
  outstanding_amount: number;
  status: string;
  einvoice_status: string;
};

const INVOICES: Invoice[] = [
  ["SINV-26-00012", "Nova Systems", "2026-12-14", "2026-12-29", 11800, 11800, "Unpaid", "Pending"],
  ["SINV-26-00011", "Mehta Distributors", "2026-12-12", "2026-12-27", 35400, 35400, "Unpaid", "Generated"],
  ["SINV-26-00010", "Sharma Traders", "2026-12-10", "2026-12-25", 9440, 0, "Paid", "Generated"],
  ["SINV-26-00009", "Orbit Foods", "2026-12-08", "2026-12-23", 59000, 59000, "Unpaid", "Generated"],
  ["SINV-26-00008", "Kiran Retail", "2026-12-05", "2026-12-20", 23600, 0, "Paid", "Generated"],
  ["SINV-26-00007", "Nova Systems", "2026-11-03", "2026-11-18", 42000, 42000, "Overdue", "Failed"],
  ["SINV-26-00006", "Kiran Retail", "2026-12-02", "2026-12-17", 18500, 8500, "Partly Paid", "Generated"],
  ["SINV-26-00005", "Sharma Traders", "2026-12-01", "2026-12-16", 25000, 0, "Paid", "Generated"],
  ["SINV-26-00004", "XYZ Retail Store", "2026-11-28", "2026-12-13", 59000, 0, "Paid", "Generated"],
  ["SINV-26-00003", "Orbit Foods", "2026-11-20", "2026-12-05", 14160, 14160, "Overdue", "Generated"],
  ["SINV-26-00002", "Mehta Distributors", "2026-11-15", "2026-11-30", 7080, 0, "Paid", "Not Applicable"],
  ["SINV-26-00001", "XYZ Retail Store", "2026-11-10", "2026-11-25", 29500, 0, "Paid", "Generated"],
].map(([name, customer, posting_date, due_date, grand_total, outstanding_amount, status, einvoice_status]) => ({
  name,
  customer,
  posting_date,
  due_date,
  grand_total,
  outstanding_amount,
  status,
  einvoice_status,
})) as Invoice[];

const TABS = ["All", "Unpaid", "Partly Paid", "Overdue", "Paid"];

const columns: DataColumn<Invoice>[] = [
  { key: "name", header: "Invoice", sortable: true, cell: (r) => <span className="font-semibold">{r.name}</span> },
  { key: "customer", header: "Customer", sortable: true },
  { key: "posting_date", header: "Date", sortable: true, hideOnMobile: true, cell: (r) => formatDate(r.posting_date, "short") },
  { key: "due_date", header: "Due", sortable: true, hideOnMobile: true, cell: (r) => formatDate(r.due_date, "short") },
  { key: "grand_total", header: "Amount", align: "right", sortable: true, cell: (r) => <Amount value={r.grand_total} /> },
  {
    key: "outstanding_amount",
    header: "Balance",
    align: "right",
    sortable: true,
    cell: (r) => <Amount value={r.outstanding_amount} className={r.outstanding_amount === 0 ? "text-subtle" : undefined} />,
  },
  { key: "status", header: "Payment", cell: (r) => <StatusPill status={r.status} /> },
  { key: "einvoice_status", header: "E-invoice", hideOnMobile: true, cell: (r) => <StatusPill status={r.einvoice_status} /> },
];

/** Lumen's "Sales invoices" list, built from the data components. */
function InvoiceListDemo() {
  const [tab, setTab] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>({ field: "posting_date", order: "desc" });
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);

  // In a real screen, ERPNext does this filtering, sorting and paging (frappe.client.get_list).
  const filtered = INVOICES.filter(
    (r) => (tab === "All" || r.status === tab) && `${r.name} ${r.customer}`.toLowerCase().includes(query.toLowerCase()),
  );
  const sorted = sort
    ? [...filtered].sort((a, b) => {
        const x = a[sort.field as keyof Invoice];
        const y = b[sort.field as keyof Invoice];
        const cmp = typeof x === "number" ? x - (y as number) : String(x).localeCompare(String(y));
        return sort.order === "asc" ? cmp : -cmp;
      })
    : filtered;
  const rows = loading ? [] : sorted.slice((page - 1) * pageSize, page * pageSize);
  const total = (k: "grand_total" | "outstanding_amount") => rows.reduce((s, r) => s + r[k], 0);

  const tabs = TABS.map((t) => ({
    value: t,
    label: t === "Partly Paid" ? "Partial" : t,
    count: t === "All" ? INVOICES.length : INVOICES.filter((r) => r.status === t).length,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Heading as="h3" variant="page-title">
            Invoices
          </Heading>
          <Text variant="body-muted">Billing, payment and e-invoice status · sample data</Text>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary">
            <Download /> Export
          </Button>
          <Button>
            <Plus /> New invoice
          </Button>
        </div>
      </div>

      <StatusTabs
        label="Invoice status"
        tabs={tabs}
        value={tab}
        onValueChange={(v) => {
          setTab(v);
          setPage(1);
          setSelected([]);
        }}
      />

      {selected.length > 0 ? (
        <BulkActionBar count={selected.length} onClear={() => setSelected([])}>
          <Button size="sm" variant="secondary" onClick={() => toast.success(`Reminder sent for ${selected.length} invoices`)}>
            <Bell /> Send reminder
          </Button>
          <Button size="sm" variant="secondary">
            <Download /> Download PDFs
          </Button>
        </BulkActionBar>
      ) : (
        <FilterBar
          actions={
            <label className="flex items-center gap-2 text-small text-subtle">
              <Switch checked={loading} onCheckedChange={setLoading} /> Show loading
            </label>
          }
        >
          <SearchInput
            aria-label="Search invoices"
            placeholder="Invoice or customer"
            value={query}
            onValueChange={(v) => {
              setQuery(v);
              setPage(1);
            }}
          />
        </FilterBar>
      )}

      <DataTable
        label="Sales invoices"
        columns={columns}
        rows={rows}
        loading={loading}
        sort={sort}
        onSortChange={setSort}
        selected={selected}
        onSelectedChange={setSelected}
        onRowClick={(r) => toast(`Open ${r.name}`)}
        empty={
          query || tab !== "All" ? (
            <EmptyState
              title="No invoices match"
              description="Try another search or status."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setTab("All");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState icon={<FileText />} title="No invoices yet" description="Invoices you create appear here." />
          )
        }
        footer={
          <>
            <DataTableFooterCell colSpan={2}>{rows.length} invoices</DataTableFooterCell>
            <td className="hidden md:table-cell" colSpan={2} />
            <DataTableFooterCell align="right">
              <Amount value={total("grand_total")} />
            </DataTableFooterCell>
            <DataTableFooterCell align="right">
              <Amount value={total("outstanding_amount")} />
            </DataTableFooterCell>
            <td colSpan={2} />
          </>
        }
      />

      <Pagination
        page={page}
        pageSize={pageSize}
        total={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(s) => {
          setPageSize(s);
          setPage(1);
        }}
        pageSizes={[5, 20, 50]}
      />
    </div>
  );
}

/* ── Items table ─────────────────────────────────────────────────────────── */

type ItemRow = { key: string; item_code: string | null; qty: number | null; rate: number | null };

const ITEMS = [
  { value: "FG-001", label: "FG-001", description: "SS Water Bottle 1L" },
  { value: "RM-001", label: "RM-001", description: "SS Sheet 304" },
  { value: "RM-002", label: "RM-002", description: "Bottle Cap" },
  { value: "RM-003", label: "RM-003", description: "Packaging Box" },
];

function ItemsDemo() {
  const [rows, setRows] = useState<ItemRow[]>([{ key: "r1", item_code: "FG-001", qty: 100, rate: 500 }]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-start">
      <ItemsTable
        label="Items"
        rows={rows}
        onRowsChange={setRows}
        minRows={1}
        addLabel="Add item"
        newRow={() => ({ key: crypto.randomUUID(), item_code: null, qty: 1, rate: null })}
        getRowKey={(r) => r.key}
        columns={[
          {
            key: "item_code",
            header: "Item",
            required: true,
            width: "min-w-56",
            cell: (r, c) => (
              <Combobox
                aria-label={c.label}
                options={ITEMS}
                value={r.item_code}
                onValueChange={(v) => c.update({ item_code: v })}
                placeholder="Select item"
                clearable={false}
              />
            ),
          },
          {
            key: "qty",
            header: "Qty",
            align: "right",
            width: "w-32",
            cell: (r, c) => (
              <NumberField aria-label={c.label} value={r.qty} onValueChange={(v) => c.update({ qty: v })} precision={0} min={0} />
            ),
          },
          {
            key: "rate",
            header: "Rate",
            align: "right",
            width: "w-40",
            cell: (r, c) => <CurrencyField aria-label={c.label} value={r.rate} onValueChange={(v) => c.update({ rate: v })} min={0} />,
          },
          {
            key: "amount",
            header: "Amount",
            align: "right",
            width: "w-36",
            cell: (r) => (
              <div className="flex h-10 items-center justify-end font-semibold">
                <Amount value={r.qty != null && r.rate != null ? r.qty * r.rate : null} />
              </div>
            ),
          },
        ]}
      />
      <div className="space-y-2">
        <TotalsPanel
          rows={[
            { label: "Net total", value: 50000 },
            { label: "Output Tax CGST 9%", value: 4500, muted: true },
            { label: "Output Tax SGST 9%", value: 4500, muted: true },
            { label: "Grand total", value: 59000, emphasis: true },
            { label: "In words", text: "INR Fifty Nine Thousand only", muted: true },
          ]}
        />
        <Text variant="small" className="max-w-sm">
          Sample numbers from the practice story. In a real screen they come from ERPNext&apos;s own calculation.
        </Text>
      </div>
    </div>
  );
}

/* ── Status gallery ─────────────────────────────────────────────────────── */

const TONE_ORDER: { tone: Tone; meaning: string }[] = [
  { tone: "success", meaning: "Done" },
  { tone: "warning", meaning: "Partly done, or waiting" },
  { tone: "danger", meaning: "Late or failed" },
  { tone: "brand", meaning: "Open work in the flow" },
  { tone: "neutral", meaning: "Not active" },
];

function StatusGallery() {
  return (
    <div className="space-y-4">
      {TONE_ORDER.map(({ tone, meaning }) => (
        <div key={tone} className="grid gap-2 md:grid-cols-[180px_1fr]">
          <div>
            <Text variant="body-strong">{meaning}</Text>
            <Text variant="small">tone: {tone}</Text>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(STATUS_TONES)
              .filter(([, t]) => t === tone)
              .map(([status]) => (
                <StatusPill key={status} status={status} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DataDemo() {
  return (
    <div className="space-y-6">
      <Block title="List page" note="Status tabs, search, bulk actions (tick a row), sorting (click a header), paging, empty state (search for “zzz”).">
        <InvoiceListDemo />
      </Block>
      <Block title="Items table and totals" note="An editable child table: add, edit and remove rows. Tab moves through the fields.">
        <ItemsDemo />
      </Block>
      <Block title="Every ERPNext status" note="From the DocType definitions of ERPNext v16 and India Compliance, grouped by meaning.">
        <StatusGallery />
      </Block>
    </div>
  );
}

function Block({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-card bg-surface p-6 shadow-card">
      <div className="space-y-0.5">
        <Heading as="h2">{title}</Heading>
        <Text variant="small">{note}</Text>
      </div>
      {children}
    </section>
  );
}

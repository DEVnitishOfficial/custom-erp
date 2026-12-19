"use client";

import { subDays } from "date-fns";
import { Download, ScrollText } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import {
  Amount,
  Button,
  type DataColumn,
  DataTable,
  DateField,
  EmptyState,
  ErrorAlert,
  FilterBar,
  LinkField,
  Page,
  PageHeader,
  Pagination,
  Text,
} from "@/components/brand";
import { downloadCsv } from "@/lib/csv";
import { formatDate, fromISODate, toISODate } from "@/lib/format";
import { useReport } from "@/lib/queries";

import { voucherHref } from "../../_transaction/vouchers";
import { PageSkeleton, useSession } from "../../app-frame";
import { formatQty } from "../_stock/stock";

/*
 * Inventory → Stock ledger (Lumen screen 28): every stock movement, from ERPNext's
 * "Stock Ledger" report (frappe.desk.query_report.run), the same report as in Desk.
 * The report works out In, Out and the balance, including for stock reconciliations,
 * where the ledger entry itself only holds the new balance (D31).
 *
 * The report returns the whole period in date order; this page shows the newest
 * first and pages through it in the browser. The balance is per item and warehouse.
 * With both an item and a warehouse chosen, ERPNext adds an "Opening" row: the
 * balance before the period.
 */

type LedgerRow = {
  date: string | null;
  item_code: string;
  item_name: string | null;
  stock_uom: string | null;
  in_qty: number | null;
  out_qty: number | null;
  qty_after_transaction: number;
  warehouse: string | null;
  voucher_type: string | null;
  voucher_no: string | null;
  stock_value: number | null;
};

type Row = LedgerRow & { key: string; opening: boolean };

/**
 * Starts again when the link's filters change: Next.js keeps this page mounted, so
 * without the key a second visit (another item or warehouse) would keep the old filters.
 */
export function StockLedger() {
  const params = useSearchParams();
  const item = params.get("item");
  const warehouse = params.get("warehouse");
  return <Ledger key={JSON.stringify([item, warehouse])} initialItem={item} initialWarehouse={warehouse} />;
}

function Ledger({ initialItem, initialWarehouse }: { initialItem: string | null; initialWarehouse: string | null }) {
  const session = useSession();
  const today = session?.today ?? "";

  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [item, setItem] = useState<string | null>(initialItem);
  const [warehouse, setWarehouse] = useState<string | null>(initialWarehouse);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Until the user picks dates: the last 30 days up to the server's today.
  const toDate = to ?? today;
  const fromDate = from ?? (today ? toISODate(subDays(fromISODate(today)!, 30)) : "");

  const report = useReport<LedgerRow>(
    "Stock Ledger",
    {
      company: session?.company,
      from_date: fromDate,
      to_date: toDate,
      // Both are multi-select filters in ERPNext v16: lists of names.
      item_code: item ? [item] : undefined,
      warehouse: warehouse ? [warehouse] : undefined,
    },
    Boolean(session && fromDate && toDate),
  );

  if (!session) return <PageSkeleton />;

  const all: Row[] = (report.data?.result ?? [])
    .map((r, n) => ({ ...r, key: String(n), opening: !r.voucher_no && String(r.item_code).includes("Opening") }))
    .reverse();
  const shown = all.slice((page - 1) * pageSize, page * pageSize);
  const thisYear = today.slice(0, 4);

  const changeFilter = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const columns: DataColumn<Row>[] = [
    {
      key: "date",
      header: "Date",
      cell: (r) => (r.opening ? "" : formatDate(r.date, r.date?.startsWith(thisYear) ? "short" : "long")),
    },
    {
      key: "item",
      header: "Item",
      cell: (r) =>
        r.opening ? (
          <Text as="span" variant="body-strong">
            Opening balance
          </Text>
        ) : (
          <div className="min-w-0">
            <Text as="div" variant="body-strong" className="truncate">
              {r.item_name ?? r.item_code}
            </Text>
            <Text as="div" variant="small" className="truncate">
              {r.item_code}
            </Text>
          </div>
        ),
    },
    { key: "warehouse", header: "Warehouse", hideOnMobile: true, cell: (r) => r.warehouse ?? "" },
    {
      key: "voucher",
      header: "Voucher",
      cell: (r) => {
        if (!r.voucher_no) return "";
        const href = voucherHref(r.voucher_type ?? "", r.voucher_no, session);
        return (
          <div className="min-w-0">
            <Text as="div" variant="body-strong" className="truncate">
              {href ? (
                <Link href={href} className="text-brand hover:underline" onClick={(e) => e.stopPropagation()}>
                  {r.voucher_no}
                </Link>
              ) : (
                r.voucher_no
              )}
            </Text>
            <Text as="div" variant="small" className="truncate">
              {r.voucher_type}
            </Text>
          </div>
        );
      },
    },
    {
      key: "in",
      header: "In",
      align: "right",
      cell: (r) => (r.in_qty ? <span className="text-success">+{formatQty(r.in_qty)}</span> : ""),
    },
    {
      key: "out",
      header: "Out",
      align: "right",
      // The report gives quantities out as negative numbers; the column says "Out".
      cell: (r) => (r.out_qty ? <span className="text-danger">−{formatQty(Math.abs(r.out_qty))}</span> : ""),
    },
    { key: "balance", header: "Balance", align: "right", cell: (r) => formatQty(r.qty_after_transaction) },
    {
      key: "value",
      header: "Value",
      align: "right",
      hideOnMobile: true,
      cell: (r) => (r.stock_value === null ? "" : <Amount value={r.stock_value} />),
    },
  ];

  function exportCsv() {
    downloadCsv(
      `stock-ledger-${fromDate}-to-${toDate}.csv`,
      ["Date", "Item code", "Item name", "Warehouse", "Voucher type", "Voucher", "In", "Out", "Balance", "Unit", "Value"],
      // In the report's own order (oldest first), as accountants read a ledger.
      (report.data?.result ?? []).map((r) => [
        r.date?.slice(0, 19) ?? "",
        r.voucher_no ? r.item_code : "Opening",
        r.item_name,
        r.warehouse,
        r.voucher_type,
        r.voucher_no,
        r.in_qty || "",
        r.out_qty ? Math.abs(r.out_qty) : "",
        r.qty_after_transaction,
        r.stock_uom,
        r.stock_value,
      ]),
    );
  }

  return (
    <Page>
      <PageHeader
        title="Stock ledger"
        description="Every inventory movement"
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={!all.length}>
            <Download /> Export
          </Button>
        }
      />

      <div className="space-y-4">
        <FilterBar>
          <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <DateField aria-label="From date" value={fromDate} onValueChange={changeFilter(setFrom)} max={toDate} />
            <DateField aria-label="To date" value={toDate} onValueChange={changeFilter(setTo)} min={fromDate} />
            <LinkField
              aria-label="Item"
              doctype="Item"
              filters={{ is_stock_item: 1 }}
              placeholder="All items"
              value={item}
              onValueChange={changeFilter(setItem)}
            />
            <LinkField
              aria-label="Warehouse"
              doctype="Warehouse"
              filters={{ is_group: 0, company: session.company }}
              placeholder="All warehouses"
              value={warehouse}
              onValueChange={changeFilter(setWarehouse)}
            />
          </div>
        </FilterBar>

        {report.error ? (
          <ErrorAlert
            error={report.error}
            title="Could not load the stock ledger"
            action={
              <Button size="sm" variant="secondary" onClick={() => report.refetch()}>
                Try again
              </Button>
            }
          />
        ) : (
          <DataTable
            label="Stock ledger"
            columns={columns}
            rows={shown}
            getRowId={(r) => r.key}
            loading={report.isFetching}
            empty={
              <EmptyState
                icon={<ScrollText />}
                title="No stock movements"
                description="Nothing moved in or out for these filters. Try a longer period."
              />
            }
          />
        )}

        <Pagination
          page={page}
          pageSize={pageSize}
          total={all.length}
          onPageChange={setPage}
          onPageSizeChange={(s) => {
            setPageSize(s);
            setPage(1);
          }}
        />
      </div>
    </Page>
  );
}

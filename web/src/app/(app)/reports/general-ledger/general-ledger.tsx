"use client";

import { subDays } from "date-fns";
import { BookOpen } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { type DataColumn, DataTable, DateField, EmptyState, LinkField, Pagination, Text } from "@/components/brand";
import { downloadCsv } from "@/lib/csv";
import { formatDate, fromISODate, toISODate } from "@/lib/format";
import { useReport } from "@/lib/queries";

import { hasAnyRole, RECEIVABLES_REPORT_ROLES } from "../../_transaction/roles";
import { voucherHref } from "../../_transaction/vouchers";
import { PageSkeleton, useSession } from "../../app-frame";
import { FilterSelect, ReportAmount, ReportPage } from "../_reports/report-parts";
import { isTotalLabel, rowLabel } from "../_reports/reports";

/*
 * Reports → General ledger: ERPNext's "General Ledger" report, one row per voucher
 * and account. The report gives the opening balance first, then the entries in date
 * order with a running balance, then the total and the closing balance; the order is
 * kept, so the balance reads downwards, and the pages are cut in the browser.
 */

type GLRow = {
  posting_date: string | null;
  account: string;
  party_type: string | null;
  party: string | null;
  voucher_type: string | null;
  voucher_no: string | null;
  against: string | null;
  remarks?: string | null;
  debit: number;
  credit: number;
  balance: number;
};

type Row = GLRow & { key: string };
type PartyType = "all" | "Customer" | "Supplier";
type Initial = { account: string | null; from: string | null; to: string | null; partyType: PartyType; party: string | null };

/** Starts again when the link's filters change: Next.js keeps this page mounted (see the stock ledger). */
export function GeneralLedger() {
  const params = useSearchParams();
  const type = params.get("party_type");
  const initial: Initial = {
    account: params.get("account"),
    from: params.get("from"),
    to: params.get("to"),
    partyType: type === "Customer" || type === "Supplier" ? type : "all",
    party: params.get("party"),
  };
  return <Ledger key={JSON.stringify(initial)} initial={initial} />;
}

function Ledger({ initial }: { initial: Initial }) {
  const session = useSession();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [account, setAccount] = useState(initial.account);
  const [partyType, setPartyType] = useState(initial.partyType);
  const [party, setParty] = useState(initial.party);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Until the user picks dates: the last 30 days up to the server's today.
  const toDate = to ?? session?.today ?? "";
  const fromDate = from ?? (toDate ? toISODate(subDays(fromISODate(toDate)!, 30)) : "");

  const report = useReport<GLRow>(
    "General Ledger",
    {
      company: session?.company,
      from_date: fromDate,
      to_date: toDate,
      // Both are multi-select filters in ERPNext v16: lists of names.
      account: account ? [account] : undefined,
      party_type: partyType === "all" ? undefined : partyType,
      party: partyType !== "all" && party ? [party] : undefined,
      categorize_by: "Categorize by Voucher (Consolidated)",
      include_dimensions: 1,
      include_default_book_entries: 1,
    },
    Boolean(session && fromDate && toDate),
  );

  if (!session) return <PageSkeleton />;

  const all: Row[] = (report.data?.result ?? []).filter((r) => r.account).map((r, n) => ({ ...r, key: String(n) }));
  // With nothing posted, only the opening, total and closing rows are left, all zero.
  const rows = all.some((r) => r.voucher_no || r.balance) ? all : [];
  const thisYear = session.today.slice(0, 4);

  const changeFilter = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const columns: DataColumn<Row>[] = [
    {
      key: "date",
      header: "Date",
      cell: (r) => formatDate(r.posting_date, r.posting_date?.startsWith(thisYear) ? "short" : "long"),
    },
    {
      key: "account",
      header: "Account",
      cell: (r) => (
        <div className="max-w-40 sm:max-w-64">
          <Text as="div" variant="body-strong" className="truncate">
            {rowLabel(r.account)}
          </Text>
          {r.party && (
            <Text as="div" variant="small" className="truncate">
              {r.party}
            </Text>
          )}
        </div>
      ),
    },
    {
      key: "voucher",
      header: "Voucher",
      cell: (r) => {
        if (!r.voucher_no) return "";
        const href = voucherHref(r.voucher_type ?? "", r.voucher_no, session);
        return (
          <div>
            {href ? (
              <Link href={href} className="font-semibold text-brand hover:underline">
                {r.voucher_no}
              </Link>
            ) : (
              r.voucher_no
            )}
            <Text as="div" variant="small">
              {r.voucher_type}
            </Text>
          </div>
        );
      },
    },
    {
      key: "against",
      header: "Against",
      hideOnMobile: true,
      cell: (r) => (
        <div className="max-w-48 truncate" title={r.against ?? undefined}>
          {r.against}
        </div>
      ),
    },
    ...(["debit", "credit", "balance"] as const).map(
      (key): DataColumn<Row> => ({
        key,
        header: { debit: "Debit", credit: "Credit", balance: "Balance" }[key],
        align: "right",
        cell: (r) => <ReportAmount value={r[key]} currency={session.currency ?? undefined} strong={isTotalLabel(r.account)} />,
      }),
    ),
  ];

  function exportCsv() {
    downloadCsv(
      `general-ledger-${fromDate}-to-${toDate}.csv`,
      ["Date", "Account", "Party type", "Party", "Voucher type", "Voucher", "Against", "Debit", "Credit", "Balance", "Remarks"],
      rows.map((r) => [
        r.posting_date,
        rowLabel(r.account),
        r.party_type,
        r.party,
        r.voucher_type,
        r.voucher_no,
        r.against,
        r.debit,
        r.credit,
        r.balance,
        r.remarks,
      ]),
    );
  }

  return (
    <ReportPage
      title="General ledger"
      description="Every entry in the books"
      onExport={rows.length ? exportCsv : undefined}
      error={report.error}
      onRetry={() => report.refetch()}
      filters={
        <>
          <DateField aria-label="From date" value={fromDate} onValueChange={changeFilter(setFrom)} max={toDate} />
          <DateField aria-label="To date" value={toDate} onValueChange={changeFilter(setTo)} min={fromDate} />
          <LinkField
            aria-label="Account"
            doctype="Account"
            filters={{ company: session.company }}
            placeholder="All accounts"
            value={account}
            onValueChange={changeFilter(setAccount)}
          />
          {/* An Auditor reads the ledger but not customers and suppliers. */}
          {hasAnyRole(session, RECEIVABLES_REPORT_ROLES) && (
            <FilterSelect<PartyType>
              label="Party type"
              value={partyType}
              onValueChange={(v) => {
                setPartyType(v);
                setParty(null);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All parties" },
                { value: "Customer", label: "Customers" },
                { value: "Supplier", label: "Suppliers" },
              ]}
            />
          )}
          {partyType !== "all" && (
            <LinkField
              key={partyType}
              aria-label={partyType}
              doctype={partyType}
              placeholder={`All ${partyType.toLowerCase()}s`}
              value={party}
              onValueChange={changeFilter(setParty)}
            />
          )}
        </>
      }
    >
      <DataTable
        label="General ledger"
        columns={columns}
        rows={rows.slice((page - 1) * pageSize, page * pageSize)}
        getRowId={(r) => r.key}
        loading={report.isFetching}
        empty={
          <EmptyState
            icon={<BookOpen />}
            title="No entries"
            description="Nothing was posted for these filters. Try a longer period."
          />
        }
      />
      <Pagination
        page={page}
        pageSize={pageSize}
        total={rows.length}
        onPageChange={setPage}
        onPageSizeChange={(s) => {
          setPageSize(s);
          setPage(1);
        }}
      />
    </ReportPage>
  );
}

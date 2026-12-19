"use client";

import { HandCoins } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  type DataColumn,
  DataTable,
  DataTableFooterCell,
  DateField,
  EmptyState,
  LinkField,
  Pagination,
  Text,
} from "@/components/brand";
import { downloadCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format";
import type { ReportColumn } from "@/lib/frappe-docs";
import { useReport } from "@/lib/queries";

import { hasAnyRole, LEDGER_REPORT_ROLES } from "../../_transaction/roles";
import { voucherHref } from "../../_transaction/vouchers";
import { PageSkeleton, useSession } from "../../app-frame";
import { ReportAmount, ReportPage } from "./report-parts";
import { ledgerHref } from "./reports";

/*
 * Receivables and Payables ageing: ERPNext's "Accounts Receivable" and "Accounts
 * Payable" reports. One row per unpaid invoice (and per payment not yet matched to
 * an invoice, as a negative amount), with the amount in the column for how many
 * days it is past its due date. Frappe adds the total row.
 */

type AgeingRow = {
  posting_date: string;
  party: string;
  customer_name?: string | null;
  supplier_name?: string | null;
  voucher_type: string;
  voucher_no: string;
  bill_no?: string | null;
  due_date: string | null;
  invoiced: number;
  paid: number;
  credit_note: number;
  outstanding: number;
  age: number;
  currency: string;
  [bucket: string]: unknown;
};

/** ERPNext's column names: "<0" → "Not due", "0-30" → "0–30 days", "121-Above" → "Over 120 days". */
function bucketLabel(c: ReportColumn): string {
  if (c.fieldname === "range0") return "Not due";
  const above = c.label.match(/^(\d+)-Above$/);
  return above ? `Over ${Number(above[1]) - 1} days` : `${c.label.replace("-", "–")} days`;
}

export function Ageing({ kind }: { kind: "receivables" | "payables" }) {
  const isSales = kind === "receivables";
  const partyType = isSales ? "Customer" : "Supplier";
  const title = isSales ? "Receivables ageing" : "Payables ageing";

  const session = useSession();
  const [date, setDate] = useState<string | null>(null);
  const [party, setParty] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const asOn = date ?? session?.today ?? "";

  const report = useReport<AgeingRow>(
    isSales ? "Accounts Receivable" : "Accounts Payable",
    {
      company: session?.company,
      report_date: asOn,
      ageing_based_on: "Due Date",
      age_as_on: "Report Date",
      range: "30, 60, 90, 120",
      party_type: party ? partyType : undefined,
      party: party ? [party] : undefined,
    },
    Boolean(session),
  );

  if (!session) return <PageSkeleton />;

  const rows = (report.data?.result ?? []).map((r, n) => ({ ...r, key: String(n) }) as AgeingRow & { key: string });
  const total = report.data?.total;
  const buckets = (report.data?.columns ?? []).filter((c) => /^range\d+$/.test(c.fieldname));
  const canOpenLedger = hasAnyRole(session, LEDGER_REPORT_ROLES);
  const partyName = (r: AgeingRow) => (isSales ? r.customer_name : r.supplier_name) || r.party;

  const columns: DataColumn<(typeof rows)[number]>[] = [
    {
      key: "party",
      header: partyType,
      pinned: true,
      cell: (r) => (
        <div className="max-w-28 truncate sm:max-w-none">
          <Text as="span" variant="body-strong">
            {canOpenLedger ? (
              <Link
                href={ledgerHref({ party_type: partyType, party: r.party, to: asOn })}
                className="hover:text-brand hover:underline"
              >
                {partyName(r)}
              </Link>
            ) : (
              partyName(r)
            )}
          </Text>
        </div>
      ),
    },
    {
      key: "voucher",
      header: isSales ? "Invoice" : "Bill",
      cell: (r) => {
        const href = voucherHref(r.voucher_type, r.voucher_no, session);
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
              {r.bill_no || r.voucher_type}
            </Text>
          </div>
        );
      },
    },
    { key: "due_date", header: "Due date", cell: (r) => formatDate(r.due_date, "long") },
    {
      key: "outstanding",
      header: "Outstanding",
      align: "right",
      cell: (r) => <ReportAmount value={r.outstanding} currency={r.currency} strong />,
    },
    ...buckets.map(
      (c): DataColumn<(typeof rows)[number]> => ({
        key: c.fieldname,
        header: bucketLabel(c),
        align: "right",
        cell: (r) => <ReportAmount value={r[c.fieldname] as number} currency={r.currency} />,
      }),
    ),
  ];

  function exportCsv() {
    downloadCsv(
      `${kind}-ageing-${asOn}.csv`,
      [
        partyType,
        "Voucher type",
        "Voucher",
        ...(isSales ? [] : ["Supplier invoice"]),
        "Posting date",
        "Due date",
        "Days past due",
        "Invoiced",
        "Paid",
        isSales ? "Credit note" : "Debit note",
        "Outstanding",
        ...buckets.map(bucketLabel),
        "Currency",
      ],
      rows.map((r) => [
        partyName(r),
        r.voucher_type,
        r.voucher_no,
        ...(isSales ? [] : [r.bill_no]),
        r.posting_date,
        r.due_date,
        r.age,
        r.invoiced,
        r.paid,
        r.credit_note,
        r.outstanding,
        ...buckets.map((c) => r[c.fieldname] as number),
        r.currency,
      ]),
    );
  }

  return (
    <ReportPage
      title={title}
      description={`${isSales ? "Unpaid sales invoices" : "Unpaid supplier bills"}, by days past the due date`}
      onExport={rows.length ? exportCsv : undefined}
      error={report.error}
      onRetry={() => report.refetch()}
      filters={
        <>
          <DateField
            aria-label="As on date"
            value={asOn}
            onValueChange={(v) => {
              setDate(v);
              setPage(1);
            }}
          />
          <LinkField
            aria-label={partyType}
            doctype={partyType}
            placeholder={`All ${partyType.toLowerCase()}s`}
            value={party}
            onValueChange={(v) => {
              setParty(v);
              setPage(1);
            }}
          />
        </>
      }
    >
      <DataTable
        label={title}
        columns={columns}
        rows={rows.slice((page - 1) * pageSize, page * pageSize)}
        getRowId={(r) => r.key}
        loading={report.isFetching}
        footer={
          total && (
            <>
              <DataTableFooterCell className="sticky left-0 bg-surface-raised">Total</DataTableFooterCell>
              <td colSpan={2} />
              {["outstanding", ...buckets.map((c) => c.fieldname)].map((key) => (
                <DataTableFooterCell key={key} align="right">
                  <ReportAmount value={Number(total[key])} currency={session.currency ?? undefined} strong />
                </DataTableFooterCell>
              ))}
            </>
          )
        }
        empty={
          <EmptyState
            icon={<HandCoins />}
            title="Nothing outstanding"
            description={isSales ? "Every invoice is paid on this date." : "Every bill is paid on this date."}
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

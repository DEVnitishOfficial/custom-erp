"use client";

import { FileSpreadsheet } from "lucide-react";
import { useState } from "react";

import { Alert, type DataColumn, DataTable, EmptyState, Stat, StatGrid } from "@/components/brand";
import { downloadCsv } from "@/lib/csv";
import { formatCurrency } from "@/lib/format";
import { useReport } from "@/lib/queries";

import { PageSkeleton, useSession } from "../../app-frame";
import { AccountCell, FilterSelect, PeriodFields, ReportAmount, ReportPage } from "./report-parts";
import { isTotalLabel, ledgerHref, rowLabel } from "./reports";
import { usePeriod } from "./use-period";

/*
 * Profit and loss, and Balance sheet: ERPNext's "Profit and Loss Statement" and
 * "Balance Sheet" reports. Both return a tree of accounts with one amount per
 * period, ERPNext's own total rows, and a summary (income, expense, profit). The
 * amount columns come from the report: one per month, quarter or year (D32).
 */

type StatementRow = {
  account?: string;
  account_name?: string;
  indent?: number;
  is_group?: 0 | 1 | boolean;
  currency?: string;
  [period: string]: unknown;
};

type Periodicity = "Yearly" | "Half-Yearly" | "Quarterly" | "Monthly";

const PERIODICITY: { value: Periodicity; label: string }[] = [
  { value: "Yearly", label: "One column" },
  { value: "Half-Yearly", label: "By half-year" },
  { value: "Quarterly", label: "By quarter" },
  { value: "Monthly", label: "By month" },
];

export function FinancialStatement({
  report: reportName,
  title,
  description,
  file,
  accumulated,
}: {
  report: "Profit and Loss Statement" | "Balance Sheet";
  title: string;
  description: string;
  /** Start of the CSV file's name. */
  file: string;
  /** Each column up to its end date (balance sheet), or only its own period (profit and loss). Desk's defaults. */
  accumulated: boolean;
}) {
  const session = useSession();
  const period = usePeriod();
  const [periodicity, setPeriodicity] = useState<Periodicity>("Yearly");

  const report = useReport<StatementRow>(
    reportName,
    {
      company: session?.company,
      filter_based_on: period.wholeYear ? "Fiscal Year" : "Date Range",
      from_fiscal_year: period.year?.name,
      to_fiscal_year: period.year?.name,
      period_start_date: period.from,
      period_end_date: period.to,
      periodicity,
      selected_view: "Report",
      accumulated_values: accumulated ? 1 : 0,
      include_default_book_entries: 1,
    },
    Boolean(session && period.year),
  );

  if (!session || period.loading) return <PageSkeleton />;

  // ERPNext separates the sections with empty rows, and leaves the profit row unnamed when it is zero.
  const rows = (report.data?.result ?? []).filter((r) => r.account_name ?? r.account);
  const amounts = (report.data?.columns ?? []).filter((c) => c.fieldtype === "Currency");
  const summary = (report.data?.summary ?? []).filter((s) => s.datatype === "Currency");

  const columns: DataColumn<StatementRow>[] = [
    {
      key: "account",
      header: "Account",
      pinned: true,
      cell: (r) => {
        const total = isTotalLabel(r.account_name ?? r.account);
        return (
          <AccountCell
            label={rowLabel(r.account_name ?? r.account)}
            indent={r.indent}
            strong={total || Boolean(r.is_group)}
            href={total ? null : ledgerHref({ account: r.account, from: period.from, to: period.to })}
          />
        );
      },
    },
    ...amounts.map(
      (c): DataColumn<StatementRow> => ({
        key: c.fieldname,
        header: c.label,
        align: "right",
        cell: (r) => (
          <ReportAmount
            value={r[c.fieldname] as number | undefined}
            currency={r.currency}
            strong={Boolean(r.is_group) || isTotalLabel(r.account_name ?? r.account)}
          />
        ),
      }),
    ),
  ];

  function exportCsv() {
    downloadCsv(
      `${file}-${period.from}-to-${period.to}.csv`,
      ["Account", ...amounts.map((c) => c.label)],
      rows.map((r) => [
        "  ".repeat(r.indent ?? 0) + rowLabel(r.account_name ?? r.account),
        ...amounts.map((c) => r[c.fieldname] as number),
      ]),
    );
  }

  return (
    <ReportPage
      title={title}
      description={description}
      onExport={rows.length ? exportCsv : undefined}
      error={period.error ?? report.error}
      onRetry={() => (period.error ? period.refetch() : report.refetch())}
      filters={
        <>
          <PeriodFields period={period} />
          <FilterSelect label="Columns" value={periodicity} onValueChange={setPeriodicity} options={PERIODICITY} />
        </>
      }
    >
      {report.data?.message && <Alert tone="warning">{report.data.message}</Alert>}
      {rows.length > 0 && summary.length > 0 && (
        <StatGrid>
          {summary.map((s) => (
            <Stat key={s.label} label={s.label} value={formatCurrency(Number(s.value), s.currency ?? session.currency ?? undefined)} />
          ))}
        </StatGrid>
      )}
      <DataTable
        label={title}
        columns={columns}
        rows={rows}
        getRowId={(r) => r.account ?? r.account_name ?? ""}
        loading={report.isFetching}
        empty={
          <EmptyState
            icon={<FileSpreadsheet />}
            title="Nothing posted"
            description="No entries in the books for this period. Try another year or other dates."
          />
        }
      />
    </ReportPage>
  );
}

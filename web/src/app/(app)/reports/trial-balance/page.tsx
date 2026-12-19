"use client";

import { Scale } from "lucide-react";
import { useState } from "react";

import { type DataColumn, DataTable, EmptyState } from "@/components/brand";
import { downloadCsv } from "@/lib/csv";
import { useReport } from "@/lib/queries";

import { PageSkeleton, useSession } from "../../app-frame";
import { AccountCell, FilterSelect, PeriodFields, ReportAmount, ReportPage } from "../_reports/report-parts";
import { isTotalLabel, ledgerHref, rowLabel } from "../_reports/reports";
import { usePeriod } from "../_reports/use-period";

/*
 * Reports → Trial balance: ERPNext's "Trial Balance" report with Desk's default
 * filters. Each account's opening balance, what was debited and credited in the
 * period, and its closing balance; the last row is ERPNext's total.
 *
 * "Net balances" (Desk's default) sets a group's debits off against its credits, so
 * the total is of the main groups' net balances. "Gross balances" doesn't: there the
 * total is everything debited and credited.
 */

const AMOUNTS = [
  { key: "opening_debit", label: "Opening (Dr)" },
  { key: "opening_credit", label: "Opening (Cr)" },
  { key: "debit", label: "Debit" },
  { key: "credit", label: "Credit" },
  { key: "closing_debit", label: "Closing (Dr)" },
  { key: "closing_credit", label: "Closing (Cr)" },
] as const;

type TrialBalanceRow = {
  account: string;
  account_name: string;
  indent: number;
  is_group_account?: 0 | 1;
  currency: string;
} & Record<(typeof AMOUNTS)[number]["key"], number>;

export default function TrialBalancePage() {
  const session = useSession();
  const period = usePeriod();
  const [balances, setBalances] = useState<"net" | "gross">("net");

  const report = useReport<TrialBalanceRow>(
    "Trial Balance",
    {
      company: session?.company,
      fiscal_year: period.year?.name,
      from_date: period.from,
      to_date: period.to,
      with_period_closing_entry_for_opening: 1,
      with_period_closing_entry_for_current_period: 1,
      include_default_book_entries: 1,
      show_net_values: balances === "net" ? 1 : 0,
      show_group_accounts: 1,
    },
    Boolean(session && period.year),
  );

  if (!session || period.loading) return <PageSkeleton />;

  // ERPNext puts an empty row before its total.
  const all = (report.data?.result ?? []).filter((r) => r.account);
  // With no accounts to show, only the total row is left.
  const rows = all.some((r) => !isTotalLabel(r.account)) ? all : [];
  const strong = (r: TrialBalanceRow) => isTotalLabel(r.account) || Boolean(r.is_group_account);

  const columns: DataColumn<TrialBalanceRow>[] = [
    {
      key: "account",
      header: "Account",
      pinned: true,
      cell: (r) => (
        <AccountCell
          label={rowLabel(r.account_name)}
          indent={r.indent}
          strong={strong(r)}
          href={isTotalLabel(r.account) ? null : ledgerHref({ account: r.account, from: period.from, to: period.to })}
        />
      ),
    },
    ...AMOUNTS.map(
      ({ key, label }): DataColumn<TrialBalanceRow> => ({
        key,
        header: label,
        align: "right",
        cell: (r) => <ReportAmount value={r[key]} currency={r.currency} strong={strong(r)} />,
      }),
    ),
  ];

  function exportCsv() {
    downloadCsv(
      `trial-balance-${period.from}-to-${period.to}.csv`,
      ["Account", ...AMOUNTS.map((a) => a.label)],
      rows.map((r) => ["  ".repeat(r.indent) + rowLabel(r.account_name), ...AMOUNTS.map((a) => r[a.key])]),
    );
  }

  return (
    <ReportPage
      title="Trial balance"
      description="Opening, movement and closing of every account"
      onExport={rows.length ? exportCsv : undefined}
      error={period.error ?? report.error}
      onRetry={() => (period.error ? period.refetch() : report.refetch())}
      filters={
        <>
          <PeriodFields period={period} />
          <FilterSelect
            label="Balances"
            value={balances}
            onValueChange={setBalances}
            options={[
              { value: "net", label: "Net balances" },
              { value: "gross", label: "Gross balances" },
            ]}
          />
        </>
      }
    >
      <DataTable
        label="Trial balance"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.account}
        loading={report.isFetching}
        empty={
          <EmptyState
            icon={<Scale />}
            title="Nothing posted"
            description="No entries in the books for this period. Try another year or other dates."
          />
        }
      />
    </ReportPage>
  );
}

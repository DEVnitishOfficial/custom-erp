"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  Amount,
  Button,
  DateField,
  ErrorAlert,
  FilterBar,
  Page,
  PageHeader,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Text,
} from "@/components/brand";
import { cn } from "@/lib/cn";

import type { Period } from "./use-period";

/* The parts every report screen shares: the frame, the period fields, the account and amount cells. */

/** Title, Export button, filters, then the report or its error. */
export function ReportPage({
  title,
  description,
  onExport,
  filters,
  error,
  onRetry,
  children,
}: {
  title: string;
  description: string;
  /** Downloads the report as CSV; leave it out while there is nothing to download. */
  onExport?: () => void;
  filters: ReactNode;
  error?: unknown;
  onRetry: () => void;
  children: ReactNode;
}) {
  return (
    <Page>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button variant="secondary" onClick={onExport} disabled={!onExport || Boolean(error)}>
            <Download /> Export
          </Button>
        }
      />
      <div className="space-y-4">
        <FilterBar>
          <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">{filters}</div>
        </FilterBar>
        {error ? (
          <ErrorAlert
            error={error}
            title={`Could not load: ${title}`}
            action={
              <Button size="sm" variant="secondary" onClick={onRetry}>
                Try again
              </Button>
            }
          />
        ) : (
          children
        )}
      </div>
    </Page>
  );
}

/** A filter with a few fixed choices. */
export function FilterSelect<V extends string>({
  label,
  value,
  onValueChange,
  options,
}: {
  label: string;
  value: V;
  onValueChange: (value: V) => void;
  options: { value: V; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={(v) => onValueChange(v as V)}>
      <SelectTrigger aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Fiscal year, from date and to date. The dates stay inside the year, as ERPNext requires. */
export function PeriodFields({ period }: { period: Period }) {
  const { year, from, to } = period;
  return (
    <>
      <FilterSelect
        label="Fiscal year"
        value={year?.name ?? ""}
        onValueChange={period.setYear}
        options={period.years.map((y) => ({ value: y.name, label: `Year ${y.name}` }))}
      />
      <DateField
        aria-label="From date"
        value={from}
        onValueChange={period.setFrom}
        min={year?.year_start_date}
        max={to || undefined}
      />
      <DateField
        aria-label="To date"
        value={to}
        onValueChange={period.setTo}
        min={from || undefined}
        max={year?.year_end_date}
      />
    </>
  );
}

const INDENT = ["", "pl-4", "pl-8", "pl-12", "pl-16", "pl-20"];

/** An account's name, moved in by its level in the chart of accounts; groups and totals are bold. */
export function AccountCell({
  label,
  indent = 0,
  strong,
  href,
}: {
  label: string;
  indent?: number;
  strong: boolean;
  href?: string | null;
}) {
  return (
    <div className={cn("max-w-44 truncate sm:max-w-none", INDENT[Math.min(indent, INDENT.length - 1)])}>
      <Text as="span" variant={strong ? "body-strong" : "body"}>
        {href ? (
          <Link href={href} className="hover:text-brand hover:underline">
            {label}
          </Link>
        ) : (
          label
        )}
      </Text>
    </div>
  );
}

/** A report's amount: a dash for zero, so the accounts with a balance stand out. */
export function ReportAmount({ value, currency, strong }: { value?: number | null; currency?: string; strong?: boolean }) {
  return <Amount value={value || null} currency={currency} className={cn(strong && "font-semibold")} />;
}

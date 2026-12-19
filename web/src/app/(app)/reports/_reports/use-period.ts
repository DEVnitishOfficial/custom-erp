"use client";

import { useState } from "react";

import { useDocList } from "@/lib/queries";

import { useSession } from "../../app-frame";

type FiscalYear = { name: string; year_start_date: string; year_end_date: string };

/**
 * The period of a financial report: a fiscal year, and dates inside it. Starts as
 * Desk does, with the whole fiscal year that contains the server's today. Choosing
 * another year goes back to that whole year.
 */
export function usePeriod() {
  const session = useSession();
  const [yearName, setYearName] = useState<string | null>(null);
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);

  const list = useDocList<FiscalYear>(
    {
      doctype: "Fiscal Year",
      fields: ["name", "year_start_date", "year_end_date"],
      filters: [["disabled", "=", 0]],
      orderBy: "year_start_date desc",
      pageLength: 0,
    },
    { enabled: Boolean(session), withCount: false },
  );

  const today = session?.today ?? "";
  const year =
    list.rows.find((y) => y.name === yearName) ??
    list.rows.find((y) => y.year_start_date <= today && today <= y.year_end_date) ??
    list.rows[0];

  return {
    years: list.rows,
    error: list.error,
    loading: !session || list.isLoading,
    refetch: list.refetch,
    year,
    from: from ?? year?.year_start_date ?? "",
    to: to ?? year?.year_end_date ?? "",
    /** The whole fiscal year: no other dates picked. */
    wholeYear: (!from || from === year?.year_start_date) && (!to || to === year?.year_end_date),
    setYear: (name: string) => {
      setYearName(name);
      setFrom(null);
      setTo(null);
    },
    setFrom,
    setTo,
  };
}

export type Period = ReturnType<typeof usePeriod>;

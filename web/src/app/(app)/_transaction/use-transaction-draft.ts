"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { type DocBase, prepareDoc } from "@/lib/frappe-docs";

/*
 * The document being edited in a sales form (quotation, order, delivery, invoice).
 *
 * Every change is kept here at once (the fields respond immediately). 400 ms after
 * the user stops changing things, the document goes to ERPNext's prepare API, which
 * fills item details, taxes and totals. If the user changed something while that
 * call was running, its answer is dropped and a newer one follows, so a slow answer
 * never overwrites newer typing.
 */

export type TransactionItem = {
  /** Our row key (saved rows also have `name`). Not sent to ERPNext. */
  __key: string;
  name?: string;
  item_code: string | null;
  item_name?: string;
  qty: number | null;
  rate: number | null;
  amount?: number;
  uom?: string;
  item_tax_template?: string | null;
  [field: string]: unknown;
};

export type TaxRow = {
  description?: string;
  rate?: number;
  tax_amount?: number;
  account_head?: string;
  /** Buying taxes: "Deduct" for TDS, which lowers what is paid to the supplier. */
  add_deduct_tax?: "Add" | "Deduct";
};

export type TransactionDoc = DocBase & {
  doctype: string;
  company: string;
  items: TransactionItem[];
  taxes?: TaxRow[];
  status?: string;
  net_total?: number;
  total_taxes_and_charges?: number;
  rounding_adjustment?: number;
  grand_total?: number;
  rounded_total?: number;
  in_words?: string;
  currency?: string;
  place_of_supply?: string | null;
  address_display?: string | null;
  billing_address_gstin?: string | null;
  company_gstin?: string | null;
  [field: string]: unknown;
};

let keySeed = 0;
export function newRowKey(): string {
  keySeed += 1;
  return `row-${keySeed}`;
}

/** Give every row a key (rows from ERPNext have none). */
export function withKeys<D extends TransactionDoc>(doc: D): D {
  return {
    ...doc,
    items: (doc.items ?? []).map((row) => ({
      ...row,
      __key: row.__key ?? row.name ?? newRowKey(),
    })),
  };
}

/** The document as ERPNext takes it: no row keys, no empty rows. */
export function toServer<D extends TransactionDoc>(doc: D): D {
  return {
    ...doc,
    items: doc.items
      .filter((r) => r.item_code)
      .map((row) => Object.fromEntries(Object.entries(row).filter(([field]) => field !== "__key")) as TransactionItem),
  };
}

export function useTransactionDraft<D extends TransactionDoc>(
  initial: D,
  options: {
    editable: boolean;
    /** Ask ERPNext once when the form opens, e.g. for today's stock on a saved draft delivery. */
    prepareOnLoad?: boolean;
  },
) {
  const [doc, setDoc] = useState<D>(() => withKeys(initial));
  const [preparing, setPreparing] = useState(false);
  const [prepareError, setPrepareError] = useState<unknown>(null);
  const [dirty, setDirty] = useState(false);

  const latest = useRef(doc);
  const version = useRef(0);
  const partyChanged = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const prepare = useCallback(() => {
    const sentVersion = version.current;
    const sent = latest.current;
    const flag = partyChanged.current;
    partyChanged.current = false;
    setPreparing(true);

    prepareDoc<D>(toServer(sent), flag)
      .then((result) => {
        if (sentVersion !== version.current) return; // newer edits are on their way
        // Rows come back in the order sent (rows with an item); give them their keys back.
        const keys = sent.items.filter((r) => r.item_code).map((r) => r.__key);
        const prepared = new Map(result.items.map((row, i) => [keys[i], row]));
        const next = {
          ...result,
          name: sent.name,
          items: sent.items.map((row) =>
            row.item_code && prepared.has(row.__key) ? { ...prepared.get(row.__key)!, __key: row.__key } : row,
          ),
        } as D;
        latest.current = next;
        setDoc(next);
        setPrepareError(null);
      })
      .catch((error: unknown) => {
        if (sentVersion === version.current) setPrepareError(error);
        if (flag) partyChanged.current = true; // try the customer again with the next change
      })
      .finally(() => {
        if (sentVersion === version.current) setPreparing(false);
      });
  }, []);

  /**
   * Change the document. `recalculate` (default true) asks ERPNext again after a pause;
   * `party` marks a customer change.
   */
  const change = useCallback(
    (update: (doc: D) => D, opts: { recalculate?: boolean; party?: boolean } = {}) => {
      if (!options.editable) return;
      const next = update(latest.current);
      latest.current = next;
      version.current += 1;
      if (opts.party) partyChanged.current = true;
      setDoc(next);
      setDirty(true);
      if (opts.recalculate === false) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(prepare, 400);
    },
    [options.editable, prepare],
  );

  /** Start again from a document ERPNext returned (after a save or submit). */
  const reset = useCallback((saved: D) => {
    clearTimeout(timer.current);
    version.current += 1;
    const next = withKeys(saved);
    latest.current = next;
    setDoc(next);
    setDirty(false);
    setPreparing(false);
    setPrepareError(null);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const prepareOnLoad = options.editable && options.prepareOnLoad;
  useEffect(() => {
    if (prepareOnLoad && latest.current.items.some((r) => r.item_code)) prepare();
  }, [prepareOnLoad, prepare]);

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return { doc, change, reset, preparing, prepareError, dirty };
}

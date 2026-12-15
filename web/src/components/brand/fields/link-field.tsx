"use client";

import * as React from "react";

import { FrappeError, frappeGet } from "@/lib/frappe";

import { Combobox, type ComboboxOption, type ComboboxProps } from "./combobox";

/** One row from frappe.desk.search.search_link (frappe/desk/search.py, LinkSearchResults). */
type LinkSearchResult = { value: string; description?: string; label?: string };

/** ERPNext filters, as Desk sends them: {"customer_group": "Commercial"} or [["Item", "is_stock_item", "=", 1]]. */
type LinkFilters = Record<string, unknown> | unknown[];

type LinkFieldProps = Omit<ComboboxProps, "options" | "loadOptions"> & {
  /** The DocType to search, e.g. "Customer", "Item", "Warehouse". */
  doctype: string;
  filters?: LinkFilters;
  /** Rows per search. Default 10, like Desk. */
  pageLength?: number;
};

/**
 * Pick an ERPNext record, searched on the server as you type, exactly like a
 * Link field in Desk. It uses Frappe's own search (frappe.desk.search.search_link),
 * so the DocType's search fields, title field, filters and the user's
 * permissions all apply. The value is the record's name.
 *
 *   <FormField label="Customer" required>
 *     <LinkField doctype="Customer" value={customer} onValueChange={setCustomer} />
 *   </FormField>
 *   <LinkField doctype="Warehouse" filters={{ is_group: 0, company }} ... />
 */
function LinkField({ doctype, filters, pageLength = 10, placeholder, searchPlaceholder, emptyText, ...props }: LinkFieldProps) {
  const filtersKey = filters ? JSON.stringify(filters) : "";

  const loadOptions = React.useCallback(
    async (query: string, signal: AbortSignal): Promise<ComboboxOption[]> => {
      try {
        const rows = await frappeGet<LinkSearchResult[]>(
          "frappe.desk.search.search_link",
          {
            doctype,
            txt: query,
            page_length: String(pageLength),
            ...(filtersKey ? { filters: filtersKey } : {}),
          },
          { signal },
        );
        return rows.map((r) => ({
          value: r.value,
          label: r.label || r.value,
          description: r.description || undefined,
        }));
      } catch (err) {
        if (err instanceof FrappeError && (err.status === 401 || err.status === 403)) {
          throw new Error(`You can't search ${doctype} records. Log in, or ask for access.`);
        }
        throw err;
      }
    },
    [doctype, filtersKey, pageLength],
  );

  return (
    <Combobox
      loadOptions={loadOptions}
      placeholder={placeholder ?? `Select ${doctype}`}
      searchPlaceholder={searchPlaceholder ?? `Search ${doctype}…`}
      emptyText={emptyText ?? `No ${doctype} found.`}
      {...props}
    />
  );
}

export { type LinkFilters, LinkField, type LinkFieldProps };

/**
 * Indian number and date formats, used by every field and table.
 *
 *   formatNumber(123456.5)        → "1,23,456.50"
 *   formatCurrency(59000)         → "₹59,000.00"
 *   formatDate("2026-12-15")      → "15-12-2026"
 *   parseDateInput("15/12/26")    → "2026-12-15"
 *
 * ERPNext sends and expects dates as "YYYY-MM-DD" strings and numbers as
 * plain numbers. We only change how they are shown.
 *
 * The display date format is fixed to dd-mm-yyyy (ERPNext's Indian default)
 * for now. Later it comes from the site's System Settings, through the boot API.
 */
import { format, isValid, parse } from "date-fns";

const LOCALE = "en-IN";

const numberFormats = new Map<string, Intl.NumberFormat>();

function numberFormat(minDigits: number, maxDigits: number): Intl.NumberFormat {
  const key = `${minDigits}:${maxDigits}`;
  let f = numberFormats.get(key);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: minDigits, maximumFractionDigits: maxDigits });
    numberFormats.set(key, f);
  }
  return f;
}

/** Indian digit grouping (lakh, crore) with a fixed number of decimals. */
export function formatNumber(value: number, precision = 2): string {
  return numberFormat(precision, precision).format(value);
}

/** The symbol for a currency code: "INR" → "₹", "USD" → "$". */
export function currencySymbol(currency = "INR"): string {
  const part = new Intl.NumberFormat(LOCALE, { style: "currency", currency })
    .formatToParts(0)
    .find((p) => p.type === "currency");
  return part?.value ?? currency;
}

/** An amount with its currency symbol: 59000 → "₹59,000.00". */
export function formatCurrency(value: number, currency = "INR", precision = 2): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}${currencySymbol(currency)}${formatNumber(Math.abs(value), precision)}`;
}

/**
 * Reads a number typed by a person: "1,23,456.50", "₹ 500", "-12" → number.
 * Empty or unreadable text → null.
 */
export function parseNumber(text: string): number | null {
  const cleaned = text.replace(/[^\d.-]/g, "");
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * Rounds a typed value to the field's decimals: 1.005 → 1.01 (half away
 * from zero). Only for what the user typed; totals and taxes are always
 * calculated by ERPNext on the server, with the site's own rounding.
 */
export function roundTo(value: number, precision = 2): number {
  const abs = Math.abs(value);
  // Very large or tiny numbers print as "1e-7"; plain maths is exact enough there.
  if (String(abs).includes("e")) return Math.sign(value) * (Math.round(abs * 10 ** precision) / 10 ** precision);
  // Shifting with an exponent string avoids float errors (1.005 * 100 = 100.49999...).
  const shifted = Math.round(Number(`${abs}e${precision}`));
  return Math.sign(value) * Number(`${shifted}e-${precision}`);
}

/* ── Dates ──────────────────────────────────────────────────────────────── */

/**
 * date-fns needs a reference date to fill in missing parts. Our formats always
 * contain a full date, so any fixed date works, and a fixed one keeps pages
 * cacheable (Next.js rejects `new Date()` while pre-rendering).
 */
const REFERENCE_DATE = new Date(2000, 0, 1);

/** The format people type and read in fields. */
export const DATE_INPUT_FORMAT = "dd-MM-yyyy";
export const DATE_INPUT_PLACEHOLDER = "dd-mm-yyyy";

/** A Date (local day) → ERPNext's "YYYY-MM-DD". */
export function toISODate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** ERPNext's "YYYY-MM-DD" → a Date at local midnight, or null. */
export function fromISODate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = parse(iso.slice(0, 10), "yyyy-MM-dd", REFERENCE_DATE);
  return isValid(d) ? d : null;
}

/**
 * Shows an ERPNext date.
 *   "input" → "15-12-2026"   fields
 *   "short" → "15 Dec"       tables in the current year (Lumen lists)
 *   "long"  → "15 Dec 2026"  documents, other years
 */
export function formatDate(iso: string | null | undefined, style: "input" | "short" | "long" = "input"): string {
  const d = fromISODate(iso);
  if (!d) return "";
  if (style === "short") return format(d, "dd MMM");
  if (style === "long") return format(d, "dd MMM yyyy");
  return format(d, DATE_INPUT_FORMAT);
}

const TYPED_DATE_FORMATS = ["d-M-yyyy", "d-M-yy", "ddMMyyyy", "ddMMyy", "yyyy-M-d"];

/**
 * Reads a date typed by a person and returns "YYYY-MM-DD", or null if it
 * isn't a real date. Accepts "15-12-2026", "15/12/2026", "15.12.26",
 * "15122026" and "2026-12-15".
 */
export function parseDateInput(text: string): string | null {
  const t = text.trim().replace(/[/.\s]/g, "-");
  if (!t) return null;
  for (const f of TYPED_DATE_FORMATS) {
    // ddMMyy patterns only for digit-only input of the exact length.
    if (!f.includes("-") && (!/^\d+$/.test(t) || t.length !== f.length)) continue;
    const d = parse(t, f, REFERENCE_DATE);
    if (isValid(d) && d.getFullYear() >= 1900 && d.getFullYear() <= 2100) return toISODate(d);
  }
  return null;
}

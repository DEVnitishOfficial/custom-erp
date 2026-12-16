"use client";

import * as React from "react";

import { cn } from "@/lib/cn";
import { currencySymbol, formatNumber, parseNumber, roundTo } from "@/lib/format";

import { Input, type InputProps } from "../primitives/input";

type NumberFieldProps = Omit<InputProps, "value" | "defaultValue" | "onChange" | "type" | "leading" | "trailing"> & {
  value: number | null;
  onValueChange: (value: number | null) => void;
  /** Decimals shown and kept (ERPNext: Float/Currency precision). Default 2. */
  precision?: number;
  /** Currency code: shows its symbol in front ("INR" → ₹). */
  currency?: string;
  /** A unit after the number: "%", "kg", "Nos". */
  unit?: React.ReactNode;
  min?: number;
  max?: number;
};

/**
 * A number in Indian format. While you type it shows the plain number
 * (123456.5); when you leave the field it shows 1,23,456.50. The value given
 * back is always a plain number, ready for ERPNext. Right-aligned, so amounts
 * line up in columns.
 *
 * onValueChange runs on every keystroke (so totals can update live), and once
 * more on leaving the field with the value rounded to `precision` and kept
 * within min/max.
 *
 *   <NumberField value={qty} onValueChange={setQty} precision={0} unit="Nos" />
 */
function NumberField({
  value,
  onValueChange,
  precision = 2,
  currency,
  unit,
  min,
  max,
  className,
  onFocus,
  onBlur,
  onKeyDown,
  ...props
}: NumberFieldProps) {
  // The raw text while the field has focus; null when showing the formatted value.
  const [editing, setEditing] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const selectAll = React.useRef(false);

  // On focus the text changes from 1,23,456.50 to 123456.5. Select it right after
  // React writes it, before the next keystroke, so typing replaces the old number.
  // (Selecting a frame later let fast typing land after the old digits: 60 → 6040.)
  React.useLayoutEffect(() => {
    if (selectAll.current && editing != null) {
      selectAll.current = false;
      inputRef.current?.select();
    }
  }, [editing]);

  const shown = editing ?? (value == null ? "" : formatNumber(value, precision));
  const allowNegative = min == null || min < 0;

  function commit(text: string) {
    let next = parseNumber(text);
    if (next != null) {
      next = roundTo(next, precision);
      if (min != null && next < min) next = min;
      if (max != null && next > max) next = max;
    }
    if (next !== value) onValueChange(next);
  }

  return (
    <Input
      {...props}
      ref={inputRef}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={shown}
      leading={currency ? currencySymbol(currency) : undefined}
      trailing={unit}
      className={cn("text-right", className)}
      onFocus={(e) => {
        selectAll.current = true;
        setEditing(value == null ? "" : String(value));
        onFocus?.(e);
      }}
      onChange={(e) => {
        const text = e.currentTarget.value;
        const pattern = allowNegative ? /^-?[\d,]*\.?\d*$/ : /^[\d,]*\.?\d*$/;
        if (!pattern.test(text)) return; // ignore letters and a second "."
        setEditing(text);
        const next = parseNumber(text);
        if (next !== value) onValueChange(next);
      }}
      onBlur={(e) => {
        commit(e.currentTarget.value);
        setEditing(null);
        onBlur?.(e);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit(e.currentTarget.value);
        onKeyDown?.(e);
      }}
    />
  );
}

/**
 * An amount of money. Same as NumberField with a currency symbol in front.
 *   <CurrencyField value={rate} onValueChange={setRate} />          // ₹
 *   <CurrencyField value={amount} onValueChange={set} currency="USD" />
 */
function CurrencyField({ currency = "INR", ...props }: NumberFieldProps) {
  return <NumberField currency={currency} {...props} />;
}

export { CurrencyField, NumberField, type NumberFieldProps };

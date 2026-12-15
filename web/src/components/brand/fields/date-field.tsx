"use client";

import { CalendarDays } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/cn";
import { DATE_INPUT_PLACEHOLDER, formatDate, fromISODate, parseDateInput, toISODate } from "@/lib/format";

import { Button } from "../primitives/button";
import { Calendar } from "../primitives/calendar";
import { Input, type InputProps } from "../primitives/input";
import { Popover, PopoverAnchor, PopoverContent } from "../primitives/popover";

type DateFieldProps = Omit<InputProps, "value" | "defaultValue" | "onChange" | "type" | "leading" | "trailing" | "min" | "max"> & {
  /** ERPNext date: "YYYY-MM-DD", or null when empty. */
  value: string | null;
  onValueChange: (value: string | null) => void;
  /** Earliest allowed date, "YYYY-MM-DD". */
  min?: string;
  /** Latest allowed date, "YYYY-MM-DD". */
  max?: string;
};

/**
 * A date: type it, or pick it from the calendar (button, or Alt + ↓).
 * Typing accepts 15-12-2026, 15/12/26, 15122026 and 2026-12-15. It is shown
 * as dd-mm-yyyy and given back as ERPNext's "YYYY-MM-DD".
 * A date it can't read stays in the field, marked invalid, until corrected.
 *
 *   <FormField label="Posting date" required>
 *     <DateField value={postingDate} onValueChange={setPostingDate} />
 *   </FormField>
 */
function DateField({
  value,
  onValueChange,
  min,
  max,
  disabled,
  size = "md",
  className,
  onBlur,
  onKeyDown,
  "aria-invalid": ariaInvalid,
  ...props
}: DateFieldProps) {
  // Text the user typed and hasn't committed yet; null shows the value itself.
  const [editing, setEditing] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const typedInvalid = editing != null && editing.trim() !== "" && parseDateInput(editing) == null;
  const outOfRange = value != null && ((min != null && value < min) || (max != null && value > max));

  function commit(text: string) {
    if (text.trim() === "") {
      setEditing(null);
      if (value !== null) onValueChange(null);
      return;
    }
    const iso = parseDateInput(text);
    if (iso == null) return; // keep the text, marked invalid
    setEditing(null);
    if (iso !== value) onValueChange(iso);
  }

  const selected = fromISODate(value) ?? undefined;
  const minDate = fromISODate(min);
  const maxDate = fromISODate(max);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="relative w-full">
          <Input
            {...props}
            ref={inputRef}
            size={size}
            disabled={disabled}
            inputMode="numeric"
            autoComplete="off"
            placeholder={DATE_INPUT_PLACEHOLDER}
            value={editing ?? formatDate(value)}
            aria-invalid={typedInvalid || outOfRange || ariaInvalid || undefined}
            className={cn("pr-10", className)}
            onChange={(e) => setEditing(e.currentTarget.value)}
            onBlur={(e) => {
              if (editing != null) commit(editing);
              onBlur?.(e);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && editing != null) commit(editing);
              if (e.key === "ArrowDown" && e.altKey) {
                e.preventDefault();
                setOpen(true);
              }
              onKeyDown?.(e);
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={disabled}
            aria-label="Open calendar"
            tabIndex={-1}
            className={cn("absolute right-1 top-1/2 -translate-y-1/2", size === "sm" ? "size-6" : "size-8")}
            onClick={() => setOpen((o) => !o)}
          >
            <CalendarDays />
          </Button>
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="end"
        className="w-auto p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
      >
        <Calendar
          mode="single"
          autoFocus
          selected={selected}
          defaultMonth={selected ?? minDate ?? undefined}
          disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
          onSelect={(date) => {
            setEditing(null);
            onValueChange(date ? toISODate(date) : null);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export { DateField, type DateFieldProps };

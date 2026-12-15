"use client";

import { CircleAlert } from "lucide-react";
import { Slot } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/cn";

import { Label } from "../primitives/label";

type FormFieldProps = {
  label: React.ReactNode;
  /** Help text under the field. Hidden while there is an error. */
  hint?: React.ReactNode;
  /** The error message. Also marks the field invalid (red border). */
  error?: React.ReactNode;
  /** Shows the star and sets aria-required on the field. */
  required?: boolean;
  /** Id for the field. Generated if not given. */
  id?: string;
  /** Something on the right of the label, e.g. a "Fetch from GSTIN" link. */
  labelAside?: React.ReactNode;
  className?: string;
  /** Exactly one field: Input, Select trigger, LinkField, DateField... */
  children: React.ReactElement;
};

/**
 * The frame around every form field: label above, the field, then a hint or
 * an error. It connects them for screen readers (htmlFor, aria-describedby,
 * aria-invalid, aria-required) by passing these props to the field.
 *
 *   <FormField label="Customer" required error={errors.customer}>
 *     <LinkField doctype="Customer" value={customer} onValueChange={setCustomer} />
 *   </FormField>
 *
 * Field-level errors go here, not in a toast: the user sees them next to the
 * value to fix.
 */
function FormField({ label, hint, error, required, id, labelAside, className, children }: FormFieldProps) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const hasError = error != null && error !== false && error !== "";
  const describedBy = hasError ? errorId : hint ? hintId : undefined;

  return (
    <div data-slot="form-field" className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={fieldId} required={required}>
          {label}
        </Label>
        {labelAside}
      </div>
      <Slot.Root
        id={fieldId}
        aria-describedby={describedBy}
        aria-invalid={hasError || undefined}
        aria-required={required || undefined}
      >
        {children}
      </Slot.Root>
      {hasError ? (
        <p id={errorId} className="flex items-start gap-1.5 text-small text-danger">
          <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-small text-subtle">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/**
 * Lays fields out in columns, like the sections of an ERPNext form. One column
 * on phones, `columns` from medium screens up.
 */
function FieldGrid({ columns = 2, className, ...props }: React.ComponentProps<"div"> & { columns?: 1 | 2 | 3 | 4 }) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-x-5 gap-y-4",
        columns === 2 && "md:grid-cols-2",
        columns === 3 && "md:grid-cols-3",
        columns === 4 && "md:grid-cols-2 lg:grid-cols-4",
        className,
      )}
      {...props}
    />
  );
}

export { FieldGrid, FormField, type FormFieldProps };

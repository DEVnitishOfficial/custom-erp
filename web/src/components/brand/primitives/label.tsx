"use client";

import { Label as LabelPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/cn";

import { typography } from "../tokens/typography";

/**
 * A field label. Clicking it focuses its field (pass htmlFor).
 * `required` only shows the star; the field itself must be `required` too.
 */
function Label({
  className,
  required,
  children,
  ...props
}: React.ComponentProps<typeof LabelPrimitive.Root> & { required?: boolean }) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        typography.label,
        "inline-flex select-none items-center gap-1 peer-disabled:cursor-not-allowed peer-disabled:opacity-60",
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <span aria-hidden className="text-brand-dark">
          *
        </span>
      )}
    </LabelPrimitive.Root>
  );
}

export { Label };

import type * as React from "react";

import { cn } from "@/lib/cn";

import { type Tone, tones } from "../tokens/tones";

/**
 * A small coloured label: a status, a count, a tag. Pick a tone by meaning.
 * For ERPNext document statuses, use <StatusPill status="Overdue" /> (step 4),
 * which picks the tone for you.
 *
 *   <Badge tone="success" dot>Generated</Badge>
 *   <Badge tone="warning" variant="outline">Sandbox</Badge>
 */
function Badge({
  className,
  tone = "neutral",
  variant = "soft",
  dot = false,
  children,
  ...props
}: React.ComponentProps<"span"> & {
  tone?: Tone;
  variant?: "soft" | "outline";
  /** A small dot before the text, for statuses. */
  dot?: boolean;
}) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex h-5.5 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 text-caption font-bold",
        variant === "outline" && "border",
        tones[tone][variant],
        className,
      )}
      {...props}
    >
      {dot && <span aria-hidden className={cn("size-1.5 rounded-full", tones[tone].dot)} />}
      {children}
    </span>
  );
}

export { Badge };

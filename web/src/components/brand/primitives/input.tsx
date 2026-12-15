import * as React from "react";

import { cn } from "@/lib/cn";

import { controlSize, fieldState, focusRing, motion } from "../tokens/interaction";

/** The look shared by Input, Textarea and the Select trigger. */
const fieldClasses = cn(
  "w-full min-w-0 rounded-input",
  fieldState.base,
  fieldState.hover,
  fieldState.invalid,
  fieldState.disabled,
  focusRing.field,
  motion.fast,
);

type InputProps = Omit<React.ComponentProps<"input">, "size"> & {
  size?: keyof typeof controlSize;
  /** Icon or text inside the field, on the left (e.g. a search icon, "₹"). */
  leading?: React.ReactNode;
  /** Icon or text inside the field, on the right (e.g. "%", "kg"). */
  trailing?: React.ReactNode;
};

/**
 * A text field. Mark errors with aria-invalid (FormField in step 3 does it).
 * Right-align numbers with className="text-right".
 *   <Input placeholder="Search invoices" leading={<Search />} />
 *   <Input type="number" className="text-right" trailing="%" />
 */
function Input({ className, size = "md", leading, trailing, type = "text", ...props }: InputProps) {
  const input = (
    <input
      data-slot="input"
      type={type}
      className={cn(
        fieldClasses,
        controlSize[size],
        "file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-ink",
        leading != null && "pl-9",
        trailing != null && "pr-9",
        className,
      )}
      {...props}
    />
  );

  if (leading == null && trailing == null) return input;

  const adornment =
    "pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center text-small text-subtle [&_svg]:size-4";
  return (
    <div className="relative w-full">
      {leading != null && <span className={cn(adornment, "left-3")}>{leading}</span>}
      {input}
      {trailing != null && <span className={cn(adornment, "right-3")}>{trailing}</span>}
    </div>
  );
}

/** Multi-line text: notes, terms, addresses. Grows with its content. */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldClasses, "field-sizing-content min-h-20 px-3 py-2.5 text-body", className)}
      {...props}
    />
  );
}

export { fieldClasses, Input, type InputProps, Textarea };

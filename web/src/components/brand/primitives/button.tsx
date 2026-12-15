import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/cn";

import { focusRing, motion } from "../tokens/interaction";
import { Spinner } from "./spinner";

const buttonVariants = cva(
  [
    "inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-input font-semibold",
    "disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    focusRing.default,
    motion.fast,
  ],
  {
    variants: {
      variant: {
        /** The one main action of a screen: "New invoice", "Submit". */
        primary:
          "bg-brand text-white shadow-primary hover:bg-brand-dark active:bg-brand-darker",
        /** Other actions: "Export", "Save draft", "Cancel". */
        secondary:
          "border border-line bg-surface text-ink shadow-control hover:border-lilac-400 hover:bg-surface-raised active:bg-surface-muted",
        /** Quiet actions inside tables, toolbars and menus. */
        ghost: "text-muted hover:bg-surface-muted hover:text-ink active:bg-line-soft",
        /** Actions that destroy or cancel a submitted document. */
        danger: "bg-danger text-white shadow-control hover:bg-danger/90 active:bg-danger/80",
        /** Looks like a link, behaves like a button. */
        link: "text-brand-dark underline-offset-4 hover:text-ink-strong hover:underline",
      },
      size: {
        md: "h-10 gap-2 px-4 text-body",
        sm: "h-7.5 gap-1.5 px-3 text-small",
        /** Icon only, 40px square. Needs an aria-label. */
        icon: "size-10",
        /** Icon only, 30px square. Needs an aria-label. */
        "icon-sm": "size-7.5",
      },
    },
    // A link sits inside text: no fixed height or side padding, whatever the size.
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Render the child element (e.g. a Next.js <Link>) with button styles. */
    asChild?: boolean;
    /** Shows a spinner, disables the button and sets aria-busy. */
    loading?: boolean;
  };

/**
 * <Button>New invoice</Button>
 * <Button variant="secondary" size="sm"><Download /> Export</Button>
 * <Button variant="ghost" size="icon-sm" aria-label="More actions"><Ellipsis /></Button>
 * <Button asChild><Link href="/sales/invoices/new">New invoice</Link></Button>
 */
function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);

  if (asChild) {
    return (
      <Slot.Root data-slot="button" className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      data-slot="button"
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner label="Working" />}
      {children}
    </button>
  );
}

export { Button, type ButtonProps, buttonVariants };

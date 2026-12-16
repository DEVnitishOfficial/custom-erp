import { Check } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { cn } from "@/lib/cn";

import { focusRing, motion } from "../tokens/interaction";
import { typography } from "../tokens/typography";

/* ── FocusShell ─────────────────────────────────────────────────────────── */

/**
 * The frame for screens with one task and no app menu: log in, choose
 * organisation, the setup wizard (Lumen screens 1–8). A dark panel on the
 * left, one centred card on the right.
 *
 *   <FocusShell brand={<ProductMark name="custom-erp" />} aside={<WizardSteps ... />}
 *     note="You can change these details later in Settings.">
 *     <FocusPanel eyebrow="Step 2 of 6" title="Create your account" footer={...}>...</FocusPanel>
 *   </FocusShell>
 *
 * On screens narrower than lg the panel becomes a slim bar with the brand
 * only; `aside` and `note` are hidden there, so the form comes first.
 */
function FocusShell({
  brand,
  aside,
  note,
  children,
  className,
}: {
  brand: React.ReactNode;
  aside?: React.ReactNode;
  note?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div data-slot="focus-shell" className={cn("flex min-h-dvh flex-col bg-surface-alt lg:flex-row", className)}>
      <div className="flex shrink-0 flex-col bg-sidebar px-4 py-4 lg:w-70 lg:py-6">
        {brand}
        {aside && <div className="mt-6 hidden lg:block">{aside}</div>}
        {note && <p className="mt-auto hidden px-2.5 pt-5 text-small text-lilac-300 lg:block">{note}</p>}
      </div>
      <main id="main-content" tabIndex={-1} className="flex flex-1 items-center justify-center px-4 py-10 outline-none sm:px-6">
        {children}
      </main>
    </div>
  );
}

/** Product name with the rose square, at the top of the dark panel. */
function ProductMark({ name, className }: { name: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5 px-2.5 text-lead font-bold text-white", className)}>
      <span aria-hidden="true" className="size-7 shrink-0 rounded-input bg-brand" />
      {name}
    </div>
  );
}

/* ── FocusPanel ─────────────────────────────────────────────────────────── */

/**
 * The centred card: a small line above the title (Step 2 of 6), the title
 * (the page's h1), the fields, and the buttons on a grey band at the bottom
 * (Back on the left, Continue on the right).
 *
 * With `onSubmit` the card is a <form>, so Enter in any field submits it;
 * make the main button type="submit".
 */
function FocusPanel({
  eyebrow,
  title,
  description,
  footer,
  below,
  onSubmit,
  children,
  className,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  /** Small centred text under the card, e.g. "New here? Create an account". */
  below?: React.ReactNode;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  children?: React.ReactNode;
  className?: string;
}) {
  const cardClasses = "overflow-hidden rounded-card border border-line-soft bg-surface shadow-popover";
  const content = (
    <>
      <div className="flex flex-col gap-4.5 p-5 sm:p-7">
        <div>
          {eyebrow && <p className="text-small font-semibold text-brand-dark">{eyebrow}</p>}
          <h1 className={cn(typography["page-title"], "my-1.5")}>{title}</h1>
          {description && <p className={cn(typography["body-muted"], "leading-relaxed")}>{description}</p>}
        </div>
        {children}
      </div>
      {footer && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line-soft bg-surface-raised px-5 py-4 sm:px-7">
          {footer}
        </div>
      )}
    </>
  );

  return (
    <div data-slot="focus-panel" className={cn("flex w-full max-w-focus flex-col gap-4", className)}>
      {onSubmit ? (
        <form noValidate onSubmit={onSubmit} className={cardClasses}>
          {content}
        </form>
      ) : (
        <div className={cardClasses}>{content}</div>
      )}
      {below && <div className="text-center text-body text-subtle">{below}</div>}
    </div>
  );
}

/* ── WizardSteps ────────────────────────────────────────────────────────── */

type WizardStep = { label: string; description?: string; href?: string };

/**
 * The step list in the dark panel of the setup wizard. Done steps with an
 * href are links (to go back); later steps are not, so no step is skipped.
 */
function WizardSteps({
  steps,
  current,
  label = "Setup steps",
}: {
  steps: WizardStep[];
  /** Index of the open step. */
  current: number;
  label?: string;
}) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-col gap-0.5">
        {steps.map((step, i) => {
          const done = i < current;
          const active = i === current;
          const row = cn(
            "flex min-h-13 items-center gap-3 rounded-input px-2.5",
            active && "bg-white/11",
          );
          const body = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border text-caption font-bold text-white",
                  done || active ? "border-brand bg-brand" : "border-white/30",
                )}
              >
                {done ? <Check className="size-3 stroke-3" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-body font-semibold text-white">{step.label}</span>
                {step.description && <span className="block text-small text-lilac-300">{step.description}</span>}
              </span>
              {done && <span className="sr-only">(done)</span>}
            </>
          );
          return (
            <li key={step.label} aria-current={active ? "step" : undefined}>
              {done && step.href ? (
                <Link href={step.href} className={cn(row, "hover:bg-white/5", motion.fast, focusRing.inverse)}>
                  {body}
                </Link>
              ) : (
                <div className={row}>{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export { FocusPanel, FocusShell, ProductMark, type WizardStep, WizardSteps };

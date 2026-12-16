import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/cn";
import { errorMessages } from "@/lib/frappe";

import { type Tone, tones } from "../tokens/tones";

const icons: Record<Tone, React.ReactNode> = {
  neutral: <Info />,
  brand: <Info />,
  success: <CircleCheck />,
  warning: <TriangleAlert />,
  danger: <CircleAlert />,
};

/**
 * A message box inside the page: above a form after a failed save, on top of
 * a list that could not load, a note on a document ("This invoice is
 * cancelled"). Danger and warning alerts are announced to screen readers.
 *
 *   <Alert tone="warning" title="Credit limit crossed">Sharma Traders owes ₹4,20,000.</Alert>
 */
function Alert({
  tone = "brand",
  title,
  action,
  className,
  children,
}: {
  tone?: Tone;
  title?: React.ReactNode;
  /** A button on the right, e.g. "Try again". */
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      data-slot="alert"
      role={tone === "danger" || tone === "warning" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-input border px-3.5 py-3 text-body",
        "[&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0",
        tones[tone].outline,
        className,
      )}
    >
      {icons[tone]}
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn("text-ink-soft", title && "mt-0.5")}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * What went wrong, from an error thrown by Frappe (or the network), with
 * Frappe's own words: "Error: Value missing for Customer: Customer Name".
 * Shows nothing when there is no error.
 *
 *   <ErrorAlert error={save.error} title="Could not save" />
 */
function ErrorAlert({
  error,
  title,
  action,
  className,
}: {
  error: unknown;
  title?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const messages = errorMessages(error);
  if (!messages.length) return null;
  return (
    <Alert tone="danger" title={title ?? (messages.length === 1 ? messages[0] : undefined)} action={action} className={className}>
      {(title || messages.length > 1) &&
        (messages.length === 1 ? (
          messages[0]
        ) : (
          <ul className="list-disc space-y-0.5 pl-4">
            {messages.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        ))}
    </Alert>
  );
}

export { Alert, ErrorAlert };

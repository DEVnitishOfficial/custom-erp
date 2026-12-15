import { LoaderCircle } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/cn";

/** A turning circle for "loading". Screen readers hear its label. */
function Spinner({
  className,
  label = "Loading",
  ...props
}: React.ComponentProps<"svg"> & { label?: string }) {
  return (
    <LoaderCircle
      role="status"
      aria-label={label}
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}

export { Spinner };

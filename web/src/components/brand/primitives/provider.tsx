"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
import type * as React from "react";

import { Toaster } from "./toast";

/**
 * Mounted once in the root layout. Gives every tooltip the same delay and
 * places the toast area.
 */
function BrandProvider({ children }: { children: React.ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={300} skipDelayDuration={150}>
      {children}
      <Toaster />
    </TooltipPrimitive.Provider>
  );
}

export { BrandProvider };

"use client";

import { useEffect, useState } from "react";

/**
 * The value, but only after it stopped changing for `delay` ms. Use it for
 * search boxes, so ERPNext is asked once the user pauses, not on every key.
 *   const search = useDebouncedValue(text, 300);
 */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

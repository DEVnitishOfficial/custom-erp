"use client";

import { Command } from "cmdk";
import { Check, ChevronsUpDown, CircleAlert, Search, X } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/cn";

import { controlSize, floating } from "../tokens/interaction";
import { fieldClasses } from "../primitives/input";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { Spinner } from "../primitives/spinner";

type ComboboxOption = {
  value: string;
  /** Shown instead of the value, e.g. a customer's full name. */
  label?: string;
  /** A second, smaller line, e.g. "Commercial, Delhi". */
  description?: string;
};

type ComboboxProps = Omit<React.ComponentProps<"button">, "value" | "onChange" | "children"> & {
  value: string | null;
  onValueChange: (value: string | null, option: ComboboxOption | null) => void;
  /** A fixed list, filtered in the browser. */
  options?: ComboboxOption[];
  /**
   * Or: load options from the server for the typed text. Called 200 ms after
   * typing stops; `signal` cancels a request that is no longer needed.
   * Keep the function stable (useCallback), or it reloads on every render.
   */
  loadOptions?: (query: string, signal: AbortSignal) => Promise<ComboboxOption[]>;
  /** Label for the current value when it isn't in the list yet (e.g. a saved document). */
  valueLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  size?: keyof typeof controlSize;
  /** Offer "Clear" in the list. Default true. */
  clearable?: boolean;
};

/**
 * Pick one value from a list you can search. Looks like a Select; opens a
 * search box. Typing on the closed field opens it with that letter already
 * typed, so keyboard users never need the mouse.
 *
 *   <Combobox options={states} value={state} onValueChange={setState} placeholder="Choose a state" />
 *
 * For ERPNext records, use LinkField, which loads options from the server.
 */
function Combobox({
  value,
  onValueChange,
  options,
  loadOptions,
  valueLabel,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  emptyText = "No results.",
  size = "md",
  clearable = true,
  disabled,
  className,
  onKeyDown,
  ...props
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [picked, setPicked] = React.useState<ComboboxOption | null>(null);
  const [remote, setRemote] = React.useState<{ options: ComboboxOption[]; loading: boolean; error: string | null }>(
    { options: [], loading: false, error: null },
  );
  const listId = React.useId();

  // Server search: debounce, cancel the previous request, keep the old list while loading.
  React.useEffect(() => {
    if (!open || !loadOptions) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () => {
        setRemote((r) => ({ ...r, loading: true, error: null }));
        loadOptions(query, controller.signal)
          .then((found) => setRemote({ options: found, loading: false, error: null }))
          .catch((err: unknown) => {
            if (controller.signal.aborted) return;
            setRemote({ options: [], loading: false, error: err instanceof Error ? err.message : String(err) });
          });
      },
      query ? 200 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, loadOptions]);

  const list = loadOptions ? remote.options : (options ?? []);
  const current =
    value == null
      ? null
      : (list.find((o) => o.value === value) ??
        options?.find((o) => o.value === value) ??
        (picked?.value === value ? picked : null));
  const shownLabel = value == null ? null : (current?.label ?? valueLabel ?? value);

  function choose(option: ComboboxOption | null) {
    setPicked(option);
    onValueChange(option?.value ?? null, option);
    setOpen(false);
    setQuery("");
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          disabled={disabled}
          className={cn(
            fieldClasses,
            controlSize[size],
            "flex cursor-pointer items-center justify-between gap-2 text-left",
            className,
          )}
          onKeyDown={(e) => {
            // Start searching by typing on the closed field.
            if (!open && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== " ") {
              e.preventDefault();
              setQuery(e.key);
              setOpen(true);
            }
            onKeyDown?.(e);
          }}
          {...props}
        >
          <span className={cn("truncate", shownLabel == null && "text-placeholder")}>{shownLabel ?? placeholder}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-subtle" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        <Command shouldFilter={!loadOptions} loop className="flex flex-col">
          <div className="flex items-center gap-2 border-b border-line-soft px-3">
            <Search className="size-4 shrink-0 text-subtle" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder={searchPlaceholder}
              className="h-10 w-full bg-transparent text-body text-ink outline-none placeholder:text-placeholder"
            />
            {remote.loading && <Spinner className="text-subtle" label="Searching" />}
          </div>
          <Command.List id={listId} className="max-h-72 overflow-y-auto p-1">
            {remote.error ? (
              <div role="alert" className="flex items-start gap-2 px-2.5 py-3 text-small text-danger">
                <CircleAlert className="mt-px size-3.5 shrink-0" />
                {remote.error}
              </div>
            ) : (
              !remote.loading && (
                <Command.Empty className="px-2.5 py-3 text-small text-subtle">{emptyText}</Command.Empty>
              )
            )}
            {clearable && value != null && !query && (
              <Command.Item value="__clear__" onSelect={() => choose(null)} className={itemClasses}>
                <X /> <span className="text-subtle">Clear</span>
              </Command.Item>
            )}
            {list.map((option) => (
              <Command.Item
                key={option.value}
                value={option.value}
                keywords={[option.label ?? "", option.description ?? ""]}
                onSelect={() => choose(option)}
                className={itemClasses}
              >
                <span className="flex min-w-0 flex-1 flex-col py-1.5">
                  <span className={cn("truncate", option.value === value && "font-semibold")}>
                    {option.label ?? option.value}
                  </span>
                  {option.description && <span className="truncate text-small text-subtle">{option.description}</span>}
                </span>
                {option.value === value && <Check className="text-brand!" />}
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** cmdk marks the highlighted row with data-selected="true" (not data-highlighted). */
const itemClasses = cn(
  floating.item,
  "data-[selected=true]:bg-surface-muted data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
);

export { Combobox, type ComboboxOption, type ComboboxProps };

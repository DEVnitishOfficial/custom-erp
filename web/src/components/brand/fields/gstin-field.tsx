"use client";

import { CircleCheck } from "lucide-react";
import * as React from "react";

import { checkGstin, type GstinCheck } from "@/lib/gstin";

import { Input, type InputProps } from "../primitives/input";

type GstinFieldProps = Omit<InputProps, "value" | "defaultValue" | "onChange" | "maxLength"> & {
  value: string;
  onValueChange: (value: string) => void;
  /**
   * Called with the check result whenever the value changes: use it to show
   * the error in FormField, or to fill the state and PAN.
   */
  onCheck?: (result: GstinCheck | null) => void;
};

/**
 * A GSTIN: upper case, 15 characters, checked as you type with India
 * Compliance's own rules (length, check digit, format). A green tick shows
 * when it is valid. The server still validates on save.
 *
 *   const [gstin, setGstin] = useState("");
 *   const check = checkGstin(gstin);
 *   <FormField label="GSTIN" error={check && !check.valid && gstin.length === 15 ? check.reason : undefined}
 *              hint={check?.valid ? `${check.stateName} · PAN ${check.pan}` : "15 characters"}>
 *     <GstinField value={gstin} onValueChange={setGstin} />
 *   </FormField>
 */
function GstinField({ value, onValueChange, onCheck, className, ...props }: GstinFieldProps) {
  const check = React.useMemo(() => checkGstin(value), [value]);

  return (
    <Input
      {...props}
      value={value}
      maxLength={15}
      autoComplete="off"
      autoCapitalize="characters"
      spellCheck={false}
      placeholder={props.placeholder ?? "07ABCCA1234A1ZI"}
      className={className}
      trailing={check?.valid ? <CircleCheck aria-label="Valid GSTIN" className="text-success" /> : undefined}
      onChange={(e) => {
        const next = e.currentTarget.value.toUpperCase().replace(/[^0-9A-Z]/g, "");
        onValueChange(next);
        onCheck?.(checkGstin(next));
      }}
    />
  );
}

export { GstinField, type GstinFieldProps };

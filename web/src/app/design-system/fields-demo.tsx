"use client";

import { useState } from "react";

import {
  Button,
  Combobox,
  CurrencyField,
  DateField,
  FieldGrid,
  FormField,
  GstinField,
  Heading,
  Input,
  LinkField,
  NumberField,
  Text,
} from "@/components/brand";
import { formatCurrency } from "@/lib/format";
import { checkGstin, GST_STATES } from "@/lib/gstin";

const stateOptions = Object.entries(GST_STATES).map(([code, name]) => ({
  value: name,
  label: name,
  description: `State code ${code}`,
}));

/** A small quotation form using every field, with validation and the values ERPNext would receive. */
export function FieldsDemo() {
  // A fixed date: "today" can differ between the server (UTC) and the browser (IST),
  // which would break hydration. Real screens take defaults from ERPNext's new document.
  const today = "2026-12-15";
  const [customer, setCustomer] = useState<string | null>(null);
  const [customerGroup, setCustomerGroup] = useState<string | null>("Commercial");
  const [warehouse, setWarehouse] = useState<string | null>(null);
  const [transactionDate, setTransactionDate] = useState<string | null>(today);
  const [validTill, setValidTill] = useState<string | null>(null);
  const [gstin, setGstin] = useState("07XYZCR5678B1ZQ");
  const [state, setState] = useState<string | null>("Delhi");
  const [qty, setQty] = useState<number | null>(100);
  const [rate, setRate] = useState<number | null>(500);
  const [discount, setDiscount] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const gstinCheck = checkGstin(gstin);
  const errors = {
    customer: submitted && !customer ? "Customer is required." : undefined,
    transaction_date: submitted && !transactionDate ? "Date is required." : undefined,
    valid_till:
      validTill && transactionDate && validTill < transactionDate ? "Valid till can't be before the date." : undefined,
    gstin: gstinCheck && !gstinCheck.valid && (submitted || gstin.length === 15) ? gstinCheck.reason : undefined,
    qty: submitted && !qty ? "Quantity must be more than 0." : undefined,
  };

  const payload = {
    party_name: customer,
    customer_group: customerGroup,
    set_warehouse: warehouse,
    transaction_date: transactionDate,
    valid_till: validTill,
    billing_address_gstin: gstin || null,
    place_of_supply: state,
    items: [{ item_code: "FG-001", qty, rate, discount_percentage: discount }],
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <form
        noValidate
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
      >
        <div className="space-y-4">
          <Heading as="h3">Party</Heading>
          <FieldGrid>
            <FormField
              label="Customer"
              required
              error={errors.customer}
              hint="Searches ERPNext as you type. Empty until the site has customers."
            >
              <LinkField doctype="Customer" value={customer} onValueChange={setCustomer} />
            </FormField>
            <FormField label="Customer group" hint="Real data from your dev site.">
              <LinkField doctype="Customer Group" value={customerGroup} onValueChange={setCustomerGroup} />
            </FormField>
            <FormField
              label="GSTIN"
              error={errors.gstin}
              hint={
                gstinCheck?.valid
                  ? `${gstinCheck.stateName} (${gstinCheck.stateCode}) · PAN ${gstinCheck.pan ?? "–"} · ${gstinCheck.category}`
                  : "15 characters. Try changing the last one."
              }
            >
              <GstinField
                value={gstin}
                onValueChange={setGstin}
                onCheck={(c) => {
                  if (c?.valid && c.stateName) setState(c.stateName);
                }}
              />
            </FormField>
            <FormField label="Place of supply" hint="Fills itself from a valid GSTIN.">
              <Combobox
                options={stateOptions}
                value={state}
                onValueChange={setState}
                placeholder="Choose a state"
                searchPlaceholder="Search states…"
              />
            </FormField>
          </FieldGrid>
        </div>

        <div className="space-y-4">
          <Heading as="h3">Dates and stock</Heading>
          <FieldGrid columns={3}>
            <FormField label="Date" required error={errors.transaction_date}>
              <DateField value={transactionDate} onValueChange={setTransactionDate} />
            </FormField>
            <FormField label="Valid till" error={errors.valid_till} hint="Type 31/12/26 or press Alt + ↓">
              <DateField value={validTill} onValueChange={setValidTill} min={transactionDate ?? undefined} />
            </FormField>
            <FormField label="Warehouse" hint="Filtered: no group warehouses.">
              <LinkField doctype="Warehouse" filters={{ is_group: 0 }} value={warehouse} onValueChange={setWarehouse} />
            </FormField>
          </FieldGrid>
        </div>

        <div className="space-y-4">
          <Heading as="h3">Item FG-001</Heading>
          <FieldGrid columns={3}>
            <FormField label="Quantity" required error={errors.qty}>
              <NumberField value={qty} onValueChange={setQty} precision={0} min={0} unit="Nos" />
            </FormField>
            <FormField label="Rate" hint={rate != null && qty != null ? `Amount ${formatCurrency(rate * qty)}` : undefined}>
              <CurrencyField value={rate} onValueChange={setRate} min={0} />
            </FormField>
            <FormField label="Discount" hint="0 to 100">
              <NumberField value={discount} onValueChange={setDiscount} min={0} max={100} unit="%" />
            </FormField>
            <FormField label="Company" hint="Disabled field.">
              <Input value="Tyloones software" disabled readOnly />
            </FormField>
          </FieldGrid>
        </div>

        <div className="flex gap-3">
          <Button type="submit">Check required fields</Button>
          <Button type="button" variant="secondary" onClick={() => setSubmitted(false)}>
            Reset errors
          </Button>
        </div>
      </form>

      <div className="space-y-2">
        <Text variant="caps">What ERPNext receives</Text>
        <pre className="overflow-x-auto rounded-card bg-surface-raised p-4 font-mono text-small text-ink">
          {JSON.stringify(payload, null, 2)}
        </pre>
        <Text variant="small">
          Dates as YYYY-MM-DD, numbers as plain numbers. The amount above is only shown; ERPNext calculates the real
          totals and taxes.
        </Text>
      </div>
    </div>
  );
}

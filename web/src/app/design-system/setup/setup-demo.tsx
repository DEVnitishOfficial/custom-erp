"use client";

import Link from "next/link";
import { useState } from "react";

import {
  Button,
  FieldGrid,
  FocusPanel,
  FocusShell,
  FormField,
  Input,
  ProductMark,
  Text,
  toast,
  type WizardStep,
  WizardSteps,
} from "@/components/brand";

/* Lumen's setup wizard steps (screens 1–6). */
const STEPS: WizardStep[] = [
  { label: "Welcome", description: "Start here" },
  { label: "Your account", description: "Administrator details" },
  { label: "Business", description: "Name and type" },
  { label: "GST and tax", description: "GSTIN and financial year" },
  { label: "Team", description: "Invite people" },
  { label: "Finish", description: "Review and open" },
];

export function SetupDemo() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();

  const last = step === STEPS.length - 1;

  return (
    <FocusShell
      brand={<ProductMark name="custom-erp" />}
      aside={<WizardSteps steps={STEPS} current={step} />}
      note="You can change these details later in Settings."
    >
      <FocusPanel
        eyebrow={`Step ${step + 1} of ${STEPS.length}`}
        title={STEPS[step].label}
        description={STEPS[step].description}
        onSubmit={(e) => {
          e.preventDefault();
          if (step === 1 && !name.trim()) {
            setError("Enter your full name.");
            return;
          }
          setError(undefined);
          if (last) toast.success("Preview only: the real wizard calls ERPNext's setup_complete.");
          else setStep(step + 1);
        }}
        footer={
          <>
            <Button type="button" variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
              Back
            </Button>
            <Button type="submit">{last ? "Open workspace" : "Continue"}</Button>
          </>
        }
        below={
          <Link href="/design-system" className="font-semibold text-brand-dark hover:text-ink-strong">
            Back to the design system
          </Link>
        }
      >
        {step === 1 ? (
          <FieldGrid>
            <FormField label="Full name" required error={error}>
              <Input value={name} onChange={(e) => setName(e.currentTarget.value)} autoComplete="name" />
            </FormField>
            <FormField label="Work email" hint="Used to log in.">
              <Input type="email" autoComplete="email" />
            </FormField>
          </FieldGrid>
        ) : (
          <Text variant="body-muted">Fields of this step go here. Press Continue or Back.</Text>
        )}
      </FocusPanel>
    </FocusShell>
  );
}

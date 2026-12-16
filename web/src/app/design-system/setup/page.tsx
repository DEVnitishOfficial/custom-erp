import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SetupDemo } from "./setup-demo";

export const metadata: Metadata = { title: "Focus shell · Design system" };

/** Full-screen preview of FocusShell, WizardSteps and FocusPanel. Development only. */
export default function SetupPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <SetupDemo />;
}

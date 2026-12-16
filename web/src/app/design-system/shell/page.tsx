import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ShellDemo } from "./shell-demo";

export const metadata: Metadata = { title: "App shell · Design system" };

/** Full-screen preview of AppShell, Sidebar and TopBar. Development only. */
export default function ShellPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ShellDemo />;
}

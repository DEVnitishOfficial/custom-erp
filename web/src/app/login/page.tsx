"use client";

// Login page (Lumen screen 7). Posts the user name and password to Frappe
// (/api/method/login). Frappe answers with the sid session cookie, which the
// browser then sends with every request to this address.

import { type FormEvent, useState } from "react";

import { Button, FocusPanel, FocusShell, FormField, Input, ProductMark } from "@/components/brand";
import { FrappeError, login } from "@/lib/frappe";

// Where to go after login. Our proxy and Frappe Desk both send logged-out users
// to /login?redirect-to=<page>. Only same-site paths are allowed.
function redirectTarget(): string {
  const target = new URLSearchParams(window.location.search).get("redirect-to");
  return target && target.startsWith("/") && !target.startsWith("//") ? target : "/";
}

export default function LoginPage() {
  const [usr, setUsr] = useState("");
  const [pwd, setPwd] = useState("");
  const [errors, setErrors] = useState<{ usr?: string; pwd?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const missing = {
      usr: usr.trim() ? undefined : "Enter your email or user name.",
      pwd: pwd ? undefined : "Enter your password.",
    };
    if (missing.usr || missing.pwd) {
      setErrors(missing);
      return;
    }

    setBusy(true);
    setErrors({});
    try {
      await login(usr.trim(), pwd);
      // A full page load, because the target may be a Frappe page such as /desk.
      window.location.assign(redirectTarget());
    } catch (err) {
      setErrors({ form: err instanceof FrappeError ? err.message : "Cannot reach the server." });
      setBusy(false);
    }
  }

  return (
    <FocusShell brand={<ProductMark name="custom-erp" />} note="Use your ERPNext account.">
      <FocusPanel
        eyebrow="Account access"
        title="Welcome back"
        description="Log in with your work email."
        onSubmit={handleSubmit}
        footer={
          <>
            <span />
            <Button type="submit" loading={busy}>
              Log in
            </Button>
          </>
        }
      >
        {errors.form && (
          <p role="alert" className="rounded-input border border-danger-line bg-danger-bg px-3 py-2 text-body text-danger">
            {errors.form}
          </p>
        )}
        <FormField label="Email or user name" required error={errors.usr}>
          <Input autoComplete="username" autoFocus value={usr} onChange={(e) => setUsr(e.currentTarget.value)} />
        </FormField>
        <FormField label="Password" required error={errors.pwd}>
          <Input
            type="password"
            autoComplete="current-password"
            value={pwd}
            onChange={(e) => setPwd(e.currentTarget.value)}
          />
        </FormField>
      </FocusPanel>
    </FocusShell>
  );
}

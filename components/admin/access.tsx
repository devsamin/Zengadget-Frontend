"use client";

import { Lock, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageLoader } from "@/components/shared/brand-loader";
import { Field } from "@/components/shared/field";
import { Form } from "@/components/shared/form";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useHydrated } from "@/hooks/use-store";
import type { UserRole } from "@/lib/api/types";
import { run } from "@/lib/feedback";

export type AdminRole = Exclude<UserRole, "customer">;

const RANK: Record<UserRole, number> = { customer: 0, staff: 1, manager: 2, admin: 3 };

/** The API enforces roles; this only keeps the UI from offering what would be refused. */
export function useRole() {
  const { user } = useAuth();
  return (minimum: AdminRole) => Boolean(user) && RANK[user!.role] >= RANK[minimum];
}

function SignIn() {
  const { login } = useAuth();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [busy, setBusy] = useState(false);
  return (
    <Form
      className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6"
      onSubmit={async () => {
        setBusy(true);
        await run(() => login({ identifier: form.identifier.trim(), password: form.password }));
        setBusy(false);
      }}
    >
      <Logo href="/" />
      <div>
        <h1 className="text-xl font-extrabold">Admin sign in</h1>
        <p className="text-sm text-muted-foreground">Use a staff, manager or admin account.</p>
      </div>
      <Field label="Email or mobile number">
        {(p) => <Input {...p} required autoComplete="username" value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} />}
      </Field>
      <Field label="Password">
        {(p) => <Input {...p} required type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />}
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={busy}>
        <Lock /> {busy ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-center text-xs">
        <Link href="/forgot-password" className="font-semibold text-brand-ink hover:underline">
          Forgot password?
        </Link>
      </p>
    </Form>
  );
}

/** Renders the admin only for a signed-in back-office account. */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const { user, isLoading, logout } = useAuth();
  const can = useRole();

  if (hydrated && can("staff")) return <>{children}</>;
  return (
    <div className="grid min-h-screen place-items-center bg-muted/50 p-4">
      {!hydrated || isLoading ? (
        <PageLoader />
      ) : !user ? (
        <SignIn />
      ) : (
        <div className="max-w-sm rounded-2xl border bg-card p-6 text-center">
          <ShieldAlert className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 font-bold">This account has no admin access</p>
          <p className="mt-1 text-sm break-all text-muted-foreground">Signed in as {user.email}.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/">Back to store</Link>
            </Button>
            <Button onClick={() => run(logout)}>Use another account</Button>
          </div>
        </div>
      )}
    </div>
  );
}

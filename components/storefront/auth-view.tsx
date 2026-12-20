"use client";

import { Info, PackageCheck, Heart, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEMO_CUSTOMER_EMAIL } from "@/data/seed";
import { run } from "@/lib/feedback";
import { type Errors, focusFirstError, isBdPhone, isEmail, normalisePhone } from "@/lib/validate";
import { authService } from "@/services/session-service";

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="container-page py-10">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border shadow-card md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-ink p-10 text-white md:flex">
          <span className="grid size-11 place-items-center rounded-2xl bg-brand text-ink">
            <Zap className="size-6 fill-current" />
          </span>
          <ul className="space-y-5 text-sm">
            {[
              [PackageCheck, "Track every order in one place"],
              [Heart, "Keep your wishlist and details handy"],
              [Zap, "Check out in fewer taps"],
            ].map(([Icon, text]) => {
              const I = Icon as typeof Zap;
              return (
                <li key={text as string} className="flex items-center gap-3">
                  <I className="size-5 text-brand" /> {text as string}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="p-6 sm:p-10">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
            <Info className="size-4 shrink-0" />
            Demo sign-in only. Passwords are not stored or checked against anything, so do not use a real one.
          </p>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginView() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors<{ identifier: string; password: string }>>({});

  const signIn = async (who: string) => {
    if (await run(() => authService.login(who), "Signed in")) router.push("/account");
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in with your email or mobile number.">
      <form
        noValidate
        className="mt-5 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const next: typeof errors = {};
          if (!isEmail(identifier) && !isBdPhone(identifier)) next.identifier = "Enter a valid email or mobile number.";
          if (password.length < 6) next.password = "Password must be at least 6 characters.";
          setErrors(next);
          if (Object.keys(next).length) return focusFirstError(e.currentTarget);
          signIn(isEmail(identifier) ? identifier : normalisePhone(identifier));
        }}
      >
        <Field label="Email or mobile" error={errors.identifier}>
          {(p) => <Input {...p} autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />}
        </Field>
        <Field label="Password" error={errors.password} hint="Any 6 or more characters work in this demo.">
          {(p) => <Input {...p} type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <Button type="submit" size="lg" className="w-full">
          Sign in
        </Button>
        <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => signIn(DEMO_CUSTOMER_EMAIL)}>
          Continue as demo customer
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/register" className="font-bold text-brand-ink hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterView() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <AuthShell title="Create your account" subtitle="It takes less than a minute.">
      <form
        noValidate
        className="mt-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const next: typeof errors = {};
          if (form.name.trim().length < 3) next.name = "Enter your full name.";
          if (!isEmail(form.email)) next.email = "Enter a valid email address.";
          if (!isBdPhone(form.phone)) next.phone = "Enter a valid mobile number, e.g. 01712345678.";
          if (form.password.length < 6) next.password = "Use at least 6 characters.";
          if (form.confirm !== form.password) next.confirm = "Passwords do not match.";
          setErrors(next);
          if (Object.keys(next).length) return focusFirstError(e.currentTarget);
          if (await run(() => authService.register({ ...form, phone: normalisePhone(form.phone) }), "Account created")) router.push("/account");
        }}
      >
        <Field label="Full name" error={errors.name}>
          {(p) => <Input {...p} autoComplete="name" {...bind("name")} />}
        </Field>
        <Field label="Email" error={errors.email}>
          {(p) => <Input {...p} type="email" autoComplete="email" {...bind("email")} />}
        </Field>
        <Field label="Mobile number" error={errors.phone}>
          {(p) => <Input {...p} type="tel" autoComplete="tel" {...bind("phone")} />}
        </Field>
        <Field label="Password" error={errors.password}>
          {(p) => <Input {...p} type="password" autoComplete="off" {...bind("password")} />}
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          {(p) => <Input {...p} type="password" autoComplete="off" {...bind("confirm")} />}
        </Field>
        <Button type="submit" size="lg" className="w-full">
          Create account
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link href="/login" className="font-bold text-brand-ink hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

"use client";

import { Heart, PackageCheck, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api/errors";
import { run } from "@/lib/feedback";
import { type Errors, focusFirstError, isBdPhone, isEmail, normalisePhone } from "@/lib/validate";
import { authApi } from "@/services/api/auth";

const BENEFITS = [
  { Icon: PackageCheck, text: "Track every order in one place" },
  { Icon: Heart, text: "Keep your wishlist and details handy" },
  { Icon: Zap, text: "Check out in fewer taps" },
];

interface ShellProps {
  title: string;
  subtitle: string;
  image: string;
  headline: string;
  children: React.ReactNode;
}

function AuthShell({ title, subtitle, image, headline, children }: ShellProps) {
  return (
    <div className="container-page py-10">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border shadow-card md:grid-cols-2">
        <div className="relative hidden min-h-[36rem] flex-col justify-end overflow-hidden bg-ink p-10 text-white md:flex">
          <Image src={image} alt="" fill sizes="900px" className="object-cover" />
          <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/60 to-ink/10" aria-hidden="true" />
          <div className="relative">
            <p className="max-w-xs text-3xl leading-tight font-extrabold tracking-tight text-balance">{headline}</p>
            <ul className="mt-6 space-y-3 text-sm">
              {BENEFITS.map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 backdrop-blur">
                    <Icon className="size-4 text-brand" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="p-6 sm:p-10">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Surface a backend field error (details) or the generic message onto the form. */
function applyApiError<T extends Record<string, string>>(
  error: unknown,
  fields: (keyof T)[],
): Errors<T> {
  if (error instanceof ApiError && error.details) {
    const next: Errors<T> = {};
    for (const field of fields) {
      const message = error.fieldError(field as string);
      if (message) next[field] = message;
    }
    if (Object.keys(next).length) return next;
  }
  return {};
}

export function LoginView() {
  const router = useRouter();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors<{ identifier: string; password: string }>>({});
  const [busy, setBusy] = useState(false);

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in with your email or mobile number."
      image="/images/products/airpods-toss.jpg"
      headline="Your gadgets, right where you left them."
    >
      <form
        noValidate
        className="mt-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const next: typeof errors = {};
          if (!isEmail(identifier) && !isBdPhone(identifier)) next.identifier = "Enter a valid email or mobile number.";
          if (password.length < 1) next.password = "Enter your password.";
          setErrors(next);
          if (Object.keys(next).length) return focusFirstError(e.currentTarget);

          setBusy(true);
          const value = isEmail(identifier) ? identifier.trim() : normalisePhone(identifier);
          const ok = await run(() => login({ identifier: value, password }), "Signed in");
          setBusy(false);
          if (ok) router.push("/account");
        }}
      >
        <Field label="Email or mobile" error={errors.identifier}>
          {(p) => <Input {...p} autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />}
        </Field>
        <Field label="Password" error={errors.password}>
          {(p) => <Input {...p} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <div className="text-right">
          <Link href="/forgot-password" className="text-sm font-semibold text-brand-ink hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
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
  const [busy, setBusy] = useState(false);
  // Once registered, switch to the OTP step for the same email.
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  if (pendingEmail) {
    return <VerifyEmailStep email={pendingEmail} onVerified={() => router.push("/login")} />;
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes less than a minute."
      image="/images/products/watch-wrist.jpg"
      headline="Smart gadgets. Smarter living."
    >
      <form
        noValidate
        className="mt-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const next: typeof errors = {};
          if (form.name.trim().length < 3) next.name = "Enter your full name.";
          if (!isEmail(form.email)) next.email = "Enter a valid email address.";
          if (!isBdPhone(form.phone)) next.phone = "Enter a valid mobile number, e.g. 01712345678.";
          if (form.password.length < 8) next.password = "Use at least 8 characters.";
          if (form.confirm !== form.password) next.confirm = "Passwords do not match.";
          setErrors(next);
          if (Object.keys(next).length) return focusFirstError(e.currentTarget);

          setBusy(true);
          const email = form.email.trim();
          try {
            await authApi.register({
              name: form.name.trim(),
              email,
              phone: normalisePhone(form.phone),
              password: form.password,
              passwordConfirm: form.confirm,
            });
            setPendingEmail(email);
          } catch (error) {
            const fieldErrors = applyApiError<typeof form>(error, ["name", "email", "phone", "password"]);
            if (Object.keys(fieldErrors).length) {
              setErrors(fieldErrors);
            } else {
              const { toast } = await import("sonner");
              toast.error(error instanceof Error ? error.message : "Could not create your account.");
            }
          } finally {
            setBusy(false);
          }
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
        <Field label="Password" error={errors.password} hint="At least 8 characters.">
          {(p) => <Input {...p} type="password" autoComplete="new-password" {...bind("password")} />}
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          {(p) => <Input {...p} type="password" autoComplete="new-password" {...bind("confirm")} />}
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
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

function VerifyEmailStep({ email, onVerified }: { email: string; onVerified: () => void }) {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  return (
    <AuthShell
      title="Verify your email"
      subtitle={`Enter the 6-digit code we sent to ${email}.`}
      image="/images/products/watch-wrist.jpg"
      headline="One quick step to secure your account."
    >
      <form
        noValidate
        className="mt-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!/^\d{6}$/.test(otp)) {
            setError("Enter the 6-digit code.");
            return;
          }
          setError(undefined);
          setBusy(true);
          const ok = await run(() => authApi.verifyEmail(email, otp), "Email verified — please sign in");
          setBusy(false);
          if (ok) onVerified();
        }}
      >
        <Field label="Verification code" error={error}>
          {(p) => (
            <Input
              {...p}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otp}
              onChange={(ev) => setOtp(ev.target.value.replace(/\D/g, ""))}
            />
          )}
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Verifying…" : "Verify email"}
        </Button>
        <button
          type="button"
          onClick={() => run(() => authApi.resendVerification(email), "A new code is on its way")}
          className="w-full cursor-pointer text-center text-sm font-semibold text-brand-ink hover:underline"
        >
          Resend code
        </button>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordView() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (sentTo) {
    return <ResetPasswordStep email={sentTo} />;
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We'll email you a code to set a new password."
      image="/images/products/airpods-toss.jpg"
      headline="Back into your account in a moment."
    >
      <form
        noValidate
        className="mt-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!isEmail(email)) {
            setError("Enter a valid email address.");
            return;
          }
          setError(undefined);
          const ok = await run(() => authApi.forgotPassword(email.trim()), "If that account exists, a code has been sent");
          if (ok) setSentTo(email.trim());
        }}
      >
        <Field label="Email" error={error}>
          {(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Button type="submit" size="lg" className="w-full">
          Send reset code
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-bold text-brand-ink hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}

function ResetPasswordStep({ email }: { email: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ otp: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [busy, setBusy] = useState(false);
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <AuthShell
      title="Set a new password"
      subtitle={`Enter the code sent to ${email} and choose a new password.`}
      image="/images/products/airpods-toss.jpg"
      headline="Back into your account in a moment."
    >
      <form
        noValidate
        className="mt-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const next: typeof errors = {};
          if (!/^\d{6}$/.test(form.otp)) next.otp = "Enter the 6-digit code.";
          if (form.password.length < 8) next.password = "Use at least 8 characters.";
          if (form.confirm !== form.password) next.confirm = "Passwords do not match.";
          setErrors(next);
          if (Object.keys(next).length) return focusFirstError(e.currentTarget);

          setBusy(true);
          const ok = await run(
            () =>
              authApi.resetPassword({
                email,
                otp: form.otp,
                newPassword: form.password,
                newPasswordConfirm: form.confirm,
              }),
            "Password reset — please sign in",
          );
          setBusy(false);
          if (ok) router.push("/login");
        }}
      >
        <Field label="Verification code" error={errors.otp}>
          {(p) => (
            <Input {...p} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={form.otp} onChange={(ev) => setForm((f) => ({ ...f, otp: ev.target.value.replace(/\D/g, "") }))} />
          )}
        </Field>
        <Field label="New password" error={errors.password} hint="At least 8 characters.">
          {(p) => <Input {...p} type="password" autoComplete="new-password" {...bind("password")} />}
        </Field>
        <Field label="Confirm new password" error={errors.confirm}>
          {(p) => <Input {...p} type="password" autoComplete="new-password" {...bind("confirm")} />}
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Saving…" : "Reset password"}
        </Button>
      </form>
    </AuthShell>
  );
}

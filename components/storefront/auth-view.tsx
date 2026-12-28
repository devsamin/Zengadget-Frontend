"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AuthBody, AuthField, AuthSubmit } from "@/components/shared/auth-form";
import { Form } from "@/components/shared/form";
import { ActionButton } from "@/components/ui/button";
import { useStoreSettings } from "@/hooks/queries/use-storefront";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api/errors";
import { clearTokens } from "@/lib/auth/tokens";
import { run } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import { type Errors, focusFirstError, isBdPhone, isEmail, normalisePhone } from "@/lib/validate";
import { authApi } from "@/services/api/auth";
import { AuthArt } from "./auth-art";

const SLIDES = [
  { title: "Track every order", text: "Follow each step, from packing to your door, in one place." },
  { title: "Keep your favourites", text: "Save products to your wishlist and come back any time." },
  { title: "Check out faster", text: "Your name, phone and address are ready when you are." },
];

/** The coloured half: illustration and three short messages, chosen with the dots. */
function AuthPanel() {
  const [active, setActive] = useState(0);
  const slide = SLIDES[active];
  return (
    <div className="hidden flex-col items-center justify-center bg-[#d3de7c] px-10 py-12 text-center text-ink md:flex">
      <AuthArt className="w-full max-w-sm" />
      <div className="mt-8 min-h-24" aria-live="polite">
        <p className="text-2xl font-extrabold tracking-tight">{slide.title}</p>
        <p className="mx-auto mt-2 max-w-72 text-sm leading-relaxed text-ink/75">{slide.text}</p>
      </div>
      <div className="mt-2 flex">
        {SLIDES.map((s, i) => (
          <button key={s.title} type="button" onClick={() => setActive(i)} aria-label={s.title} aria-current={i === active} className="grid h-6 min-w-6 cursor-pointer place-items-center px-1">
            <span className={cn("h-2 rounded-full transition-all", i === active ? "w-6 bg-ink" : "w-2 bg-ink/30")} />
          </button>
        ))}
      </div>
    </div>
  );
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="container-page py-6 sm:py-10">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border shadow-card md:min-h-[42rem] md:grid-cols-2">
        <AuthPanel />
        <AuthBody title={title} subtitle={subtitle}>
          {children}
        </AuthBody>
      </div>
    </div>
  );
}

function AuthLink({ text, href, label }: { text?: string; href: string; label: string }) {
  return (
    <p className="mt-8 text-center text-sm text-muted-foreground">
      {text && `${text} `}
      <Link href={href} className="font-bold text-brand-ink underline decoration-brand decoration-2 underline-offset-4 hover:decoration-brand-ink">
        {label}
      </Link>
    </p>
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
  const { data: settings } = useStoreSettings();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors<{ identifier: string; password: string }>>({});
  const [busy, setBusy] = useState(false);

  return (
    <AuthShell
      title={`Welcome to ${settings?.storeName ?? "ZenGadget"}`}
      subtitle="Sign in with your email or mobile number."
    >
      <Form
        noValidate
        className="space-y-5"
        onSubmit={async (e) => {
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
        <AuthField label="Email or mobile" error={errors.identifier} autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
        <AuthField label="Password" error={errors.password} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="-mt-2 text-right">
          <Link href="/forgot-password" className="text-xs font-semibold text-brand-ink hover:underline">
            Forgot password?
          </Link>
        </div>
        <AuthSubmit loading={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </AuthSubmit>
      </Form>
      <AuthLink text="New here?" href="/register" label="Create an account" />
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
    >
      <Form
        noValidate
        className="space-y-5"
        onSubmit={async (e) => {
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
        <AuthField label="Full name" error={errors.name} autoComplete="name" {...bind("name")} />
        <AuthField label="Email" error={errors.email} type="email" autoComplete="email" {...bind("email")} />
        <AuthField label="Mobile number" error={errors.phone} type="tel" autoComplete="tel" {...bind("phone")} />
        <AuthField label="Password" error={errors.password} type="password" autoComplete="new-password" {...bind("password")} />
        <AuthField label="Confirm password" error={errors.confirm} type="password" autoComplete="new-password" {...bind("confirm")} />
        <AuthSubmit loading={busy}>
          {busy ? "Creating account…" : "Create account"}
        </AuthSubmit>
      </Form>
      <AuthLink text="Already registered?" href="/login" label="Sign in" />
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
    >
      <Form
        noValidate
        className="space-y-5"
        onSubmit={async () => {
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
        <AuthField label="Verification code" error={error} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={otp} onChange={(ev) => setOtp(ev.target.value.replace(/\D/g, ""))} />
        <AuthSubmit loading={busy}>
          {busy ? "Verifying…" : "Verify email"}
        </AuthSubmit>
        <ActionButton
          type="button"
          onClick={() => run(() => authApi.resendVerification(email), "A new code is on its way")}
          className="flex w-full cursor-pointer items-center justify-center gap-2 text-sm font-semibold text-brand-ink hover:underline"
        >
          Resend code
        </ActionButton>
      </Form>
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
    >
      <Form
        noValidate
        className="space-y-5"
        onSubmit={async () => {
          if (!isEmail(email)) {
            setError("Enter a valid email address.");
            return;
          }
          setError(undefined);
          const ok = await run(() => authApi.forgotPassword(email.trim()), "If that account exists, a code has been sent");
          if (ok) setSentTo(email.trim());
        }}
      >
        <AuthField label="Email" error={error} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <AuthSubmit>
          Send reset code
        </AuthSubmit>
      </Form>
      <AuthLink href="/login" label="Back to sign in" />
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
    >
      <Form
        noValidate
        className="space-y-5"
        onSubmit={async (e) => {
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
        <AuthField label="Verification code" error={errors.otp} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={form.otp} onChange={(ev) => setForm((f) => ({ ...f, otp: ev.target.value.replace(/\D/g, "") }))} />
        <AuthField label="New password" error={errors.password} hint="At least 8 characters." type="password" autoComplete="new-password" {...bind("password")} />
        <AuthField label="Confirm new password" error={errors.confirm} type="password" autoComplete="new-password" {...bind("confirm")} />
        <AuthSubmit loading={busy}>
          {busy ? "Saving…" : "Reset password"}
        </AuthSubmit>
      </Form>
    </AuthShell>
  );
}

/** Where the link in a staff invitation leads: the emailed code and a password, on one page. */
export function AcceptInviteView() {
  const router = useRouter();
  const invited = useSearchParams().get("email") ?? "";
  const [form, setForm] = useState({ email: invited, otp: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const bind = (key: keyof typeof form) => ({
    error: errors[key],
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <AuthShell title="Join the team" subtitle="Enter the code from your invitation email and choose a password.">
      <Form
        noValidate
        className="space-y-5"
        onSubmit={async (e) => {
          const next: typeof errors = {};
          if (!isEmail(form.email)) next.email = "Enter a valid email address.";
          if (!/^\d{6}$/.test(form.otp)) next.otp = "Enter the 6-digit code.";
          if (form.password.length < 8) next.password = "Use at least 8 characters.";
          if (form.confirm !== form.password) next.confirm = "Passwords do not match.";
          setErrors(next);
          if (Object.keys(next).length) return focusFirstError(e.currentTarget);

          const ok = await run(
            () =>
              authApi.acceptInvite({
                email: form.email.trim(),
                otp: form.otp,
                newPassword: form.password,
                newPasswordConfirm: form.confirm,
              }),
            "Welcome to the team. Please sign in",
          );
          if (!ok) return;
          clearTokens(); // whoever was signed in here: continue as the invited person
          router.push("/admin");
        }}
      >
        <AuthField label="Email" type="email" autoComplete="username" {...bind("email")} />
        <AuthField
          label="Invitation code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          {...bind("otp")}
          onChange={(e) => setForm((f) => ({ ...f, otp: e.target.value.replace(/\D/g, "") }))}
        />
        <AuthField label="New password" hint="At least 8 characters." type="password" autoComplete="new-password" {...bind("password")} />
        <AuthField label="Confirm new password" type="password" autoComplete="new-password" {...bind("confirm")} />
        <AuthSubmit>Accept invitation</AuthSubmit>
      </Form>
      <AuthLink text="Already accepted?" href="/admin" label="Sign in" />
    </AuthShell>
  );
}

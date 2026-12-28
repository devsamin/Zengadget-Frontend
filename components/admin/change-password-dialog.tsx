"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/shared/field";
import { Input } from "@/components/ui/input";
import { ApiError, getApiErrorMessage } from "@/lib/api/errors";
import { authApi } from "@/services/api/auth";
import { FormDialog } from "./taxonomy-views";

const FIELDS = [
  { key: "currentPassword", label: "Current password", autoComplete: "current-password" },
  { key: "newPassword", label: "New password", autoComplete: "new-password" },
  { key: "newPasswordConfirm", label: "Confirm new password", autoComplete: "new-password" },
] as const;

type Passwords = Record<(typeof FIELDS)[number]["key"], string>;

/** Changes the signed-in person's own password. The API checks the rules and signs out other devices. */
export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState<Passwords>({ currentPassword: "", newPassword: "", newPasswordConfirm: "" });
  const [errors, setErrors] = useState<Partial<Passwords>>({});

  const submit = async () => {
    if (form.newPassword !== form.newPasswordConfirm) return setErrors({ newPasswordConfirm: "Passwords do not match." });
    setErrors({});
    try {
      await authApi.changePassword(form);
      toast.success("Password changed", { description: "Your other devices have been signed out." });
      onClose();
    } catch (error) {
      const found: Partial<Passwords> = {};
      for (const { key } of FIELDS) {
        const message = error instanceof ApiError && error.fieldError(key);
        if (message) found[key] = message;
      }
      setErrors(found);
      if (!Object.keys(found).length) toast.error(getApiErrorMessage(error, "Could not change your password."));
    }
  };

  return (
    <FormDialog title="Change password" description="You stay signed in here. Your other devices will be signed out." submitLabel="Change password" onClose={onClose} onSubmit={submit}>
      {FIELDS.map(({ key, label, autoComplete }) => (
        <Field key={key} label={label} error={errors[key]}>
          {(p) => <Input {...p} type="password" required autoComplete={autoComplete} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}
        </Field>
      ))}
    </FormDialog>
  );
}

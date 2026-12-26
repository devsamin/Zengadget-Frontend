"use client";

import { useState } from "react";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PAYMENT_LABELS } from "@/constants";
import { useAdminAction, useAdminSettings } from "@/hooks/queries/use-admin";
import { isEmail } from "@/lib/validate";
import { adminContent } from "@/services/api/admin";
import type { PaymentMethod, StoreSettings } from "@/types";
import { useRole } from "./access";
import { Load } from "./load";
import { ImageUploader, NumberInput, Panel, Toggle } from "./ui-kit";

/** Local draft of the settings with a submit handler that validates then saves. */
function useSettingsForm(settings: StoreSettings, success: string, validate?: (draft: StoreSettings) => string | null) {
  const act = useAdminAction();
  const [draft, setDraft] = useState(settings);
  const set = (changes: Partial<StoreSettings>) => setDraft((d) => ({ ...d, ...changes }));
  const submit = (keys: (keyof StoreSettings)[]) => (e: React.FormEvent) => {
    e.preventDefault();
    act(async () => {
      const problem = validate?.(draft);
      if (problem) throw new Error(problem);
      // Save only this form's fields so other tabs' edits are not overwritten.
      await adminContent.saveSettings(Object.fromEntries(keys.map((k) => [k, draft[k]])));
    }, success);
  };
  return { draft, set, submit };
}

/** Each form starts from the saved settings, so it renders only once they have loaded. */
function withSettings(Form: (props: { settings: StoreSettings }) => React.ReactNode) {
  return function SettingsLoader() {
    return <Load query={useAdminSettings()}>{(settings) => <Form settings={settings} />}</Load>;
  };
}

function SettingsForm({ title, description, onSubmit, children }: { title: string; description?: string; onSubmit: (e: React.FormEvent) => void; children: React.ReactNode }) {
  const isAdmin = useRole()("admin");
  return (
    <Panel title={title} description={description}>
      <form onSubmit={onSubmit} className="max-w-2xl">
        <fieldset disabled={!isAdmin} className="space-y-4">
          {children}
          <Button type="submit">Save changes</Button>
        </fieldset>
        {!isAdmin && <p className="mt-3 text-xs text-muted-foreground">Only an admin can change store settings.</p>}
      </form>
    </Panel>
  );
}

export const GeneralForm = withSettings(function GeneralForm({ settings }) {
  const { draft, set, submit } = useSettingsForm(settings, "Store details saved", (d) => (d.storeName.trim().length < 2 ? "Enter a store name." : null));
  return (
    <SettingsForm title="Store identity" onSubmit={submit(["storeName", "tagline", "logo"])}>
      <Field label="Store name">{(p) => <Input {...p} required value={draft.storeName} onChange={(e) => set({ storeName: e.target.value })} />}</Field>
      <Field label="Tagline">{(p) => <Input {...p} value={draft.tagline} onChange={(e) => set({ tagline: e.target.value })} />}</Field>
      <ImageUploader kind="settings" label="Logo" max={1} images={draft.logo ? [draft.logo] : []} onChange={(images) => set({ logo: images[0] ?? "" })} />
      <p className="text-xs text-muted-foreground">Upload a file to replace the built-in ZenGadget logo.</p>
      <Field label="Currency" hint="This store is priced in Bangladeshi Taka.">
        {(p) => <Input {...p} value="BDT (৳)" readOnly disabled />}
      </Field>
    </SettingsForm>
  );
});

export const ContactForm = withSettings(function ContactForm({ settings }) {
  const { draft, set, submit } = useSettingsForm(settings, "Contact details saved", (d) => (!isEmail(d.email) ? "Enter a valid email address." : null));
  return (
    <SettingsForm title="Contact information" description="Shown in the header, footer and contact page." onSubmit={submit(["email", "phone", "whatsapp", "address", "hours"])}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email">{(p) => <Input {...p} type="email" required value={draft.email} onChange={(e) => set({ email: e.target.value })} />}</Field>
        <Field label="Phone">{(p) => <Input {...p} required value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />}</Field>
        <Field label="WhatsApp number" hint="With country code, digits only.">
          {(p) => <Input {...p} value={draft.whatsapp} onChange={(e) => set({ whatsapp: e.target.value.replace(/\D/g, "") })} />}
        </Field>
        <Field label="Opening hours">{(p) => <Input {...p} value={draft.hours} onChange={(e) => set({ hours: e.target.value })} />}</Field>
      </div>
      <Field label="Address">{(p) => <Textarea {...p} rows={2} value={draft.address} onChange={(e) => set({ address: e.target.value })} />}</Field>
    </SettingsForm>
  );
});

export const SocialForm = withSettings(function SocialForm({ settings }) {
  const { draft, set, submit } = useSettingsForm(settings, "Social links saved", (d) =>
    Object.values(d.social).some((v) => v && !v.startsWith("https://")) ? "Social links must start with https://" : null,
  );
  return (
    <SettingsForm title="Social media" description="Leave a field empty to hide that link." onSubmit={submit(["social"])}>
      <div className="grid gap-4 sm:grid-cols-2">
        {(Object.keys(draft.social) as (keyof StoreSettings["social"])[]).map((key) => (
          <Field key={key} label={key[0].toUpperCase() + key.slice(1)}>
            {(p) => <Input {...p} value={draft.social[key]} onChange={(e) => set({ social: { ...draft.social, [key]: e.target.value.trim() } })} placeholder="https://" />}
          </Field>
        ))}
      </div>
    </SettingsForm>
  );
});

export const DeliveryForm = withSettings(function DeliveryForm({ settings }) {
  const { draft, set, submit } = useSettingsForm(settings, "Delivery charges saved");
  const update = (key: keyof StoreSettings["delivery"], value: number | null) => set({ delivery: { ...draft.delivery, [key]: value ?? 0 } });
  return (
    <SettingsForm title="Delivery charges" onSubmit={submit(["delivery"])}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Inside Dhaka (৳)">{(p) => <NumberInput {...p} value={draft.delivery.inside} onChange={(v) => update("inside", v)} />}</Field>
        <Field label="Outside Dhaka (৳)">{(p) => <NumberInput {...p} value={draft.delivery.outside} onChange={(v) => update("outside", v)} />}</Field>
        <Field label="Free delivery from (৳)" hint="0 turns free delivery off.">
          {(p) => <NumberInput {...p} value={draft.delivery.freeThreshold} onChange={(v) => update("freeThreshold", v)} />}
        </Field>
      </div>
    </SettingsForm>
  );
});

export const PaymentForm = withSettings(function PaymentForm({ settings }) {
  const { draft, set, submit } = useSettingsForm(settings, "Payment methods saved", (d) => (Object.values(d.payments).some(Boolean) ? null : "Keep at least one payment method on."));
  return (
    <SettingsForm title="Payment method display" description="Controls which methods checkout offers and the footer shows." onSubmit={submit(["payments"])}>
      {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => (
        <Toggle key={m} label={PAYMENT_LABELS[m]} checked={draft.payments[m]} onChange={(v) => set({ payments: { ...draft.payments, [m]: v } })} />
      ))}
    </SettingsForm>
  );
});

export const PolicyForm = withSettings(function PolicyForm({ settings }) {
  const { draft, set, submit } = useSettingsForm(settings, "Policies saved");
  const fields = [
    ["returnPolicy", "Return policy"],
    ["refundPolicy", "Refund policy"],
    ["privacyPolicy", "Privacy policy"],
    ["terms", "Terms & conditions"],
  ] as const;
  return (
    <SettingsForm title="Policies" description="Separate paragraphs with a blank line." onSubmit={submit(fields.map(([k]) => k))}>
      {fields.map(([key, label]) => (
        <Field key={key} label={label}>
          {(p) => <Textarea {...p} rows={6} value={draft[key]} onChange={(e) => set({ [key]: e.target.value })} />}
        </Field>
      ))}
    </SettingsForm>
  );
});

export const SeoForm = withSettings(function SeoForm({ settings }) {
  const { draft, set, submit } = useSettingsForm(settings, "SEO settings saved", (d) => (!d.seo.title.trim() ? "Enter a page title." : null));
  const update = (changes: Partial<StoreSettings["seo"]>) => set({ seo: { ...draft.seo, ...changes } });
  return (
    <SettingsForm title="Search engine settings" description="Used for the homepage title and search engine descriptions." onSubmit={submit(["seo"])}>
      <Field label="Homepage title" hint={`${draft.seo.title.length}/60 characters`}>
        {(p) => <Input {...p} value={draft.seo.title} onChange={(e) => update({ title: e.target.value })} />}
      </Field>
      <Field label="Meta description" hint={`${draft.seo.description.length}/160 characters`}>
        {(p) => <Textarea {...p} rows={3} value={draft.seo.description} onChange={(e) => update({ description: e.target.value })} />}
      </Field>
      <Field label="Keywords">{(p) => <Input {...p} value={draft.seo.keywords} onChange={(e) => update({ keywords: e.target.value })} />}</Field>
      <div className="rounded-xl border p-4">
        <p className="truncate text-base text-[#1a0dab]">{draft.seo.title}</p>
        <p className="line-clamp-2 text-sm text-muted-foreground">{draft.seo.description}</p>
      </div>
    </SettingsForm>
  );
});

export const ProfileForm = withSettings(function ProfileForm({ settings }) {
  const { draft, set, submit } = useSettingsForm(settings, "Profile saved", (d) => (!d.admin.name.trim() || !isEmail(d.admin.email) ? "Enter a name and a valid email." : null));
  return (
    <SettingsForm title="Admin profile" onSubmit={submit(["admin"])}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">{(p) => <Input {...p} value={draft.admin.name} onChange={(e) => set({ admin: { ...draft.admin, name: e.target.value } })} />}</Field>
        <Field label="Email">{(p) => <Input {...p} type="email" value={draft.admin.email} onChange={(e) => set({ admin: { ...draft.admin, email: e.target.value } })} />}</Field>
        <Field label="Role">{(p) => <Input {...p} value={draft.admin.role} onChange={(e) => set({ admin: { ...draft.admin, role: e.target.value } })} />}</Field>
      </div>
    </SettingsForm>
  );
});

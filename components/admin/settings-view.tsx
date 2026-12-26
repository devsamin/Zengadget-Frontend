"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRole } from "./access";
import { ContactForm, DeliveryForm, GeneralForm, PaymentForm, PolicyForm, ProfileForm, SeoForm, SocialForm } from "./settings-forms";
import { StaffAdmin } from "./staff-view";
import { PageHeader } from "./ui-kit";

const TABS = [
  { value: "general", label: "Store", form: GeneralForm },
  { value: "contact", label: "Contact", form: ContactForm },
  { value: "delivery", label: "Delivery", form: DeliveryForm },
  { value: "payments", label: "Payments", form: PaymentForm },
  { value: "policies", label: "Policies", form: PolicyForm },
  { value: "social", label: "Social", form: SocialForm },
  { value: "seo", label: "SEO", form: SeoForm },
  { value: "profile", label: "Admin profile", form: ProfileForm },
  { value: "staff", label: "Staff accounts", form: StaffAdmin, adminOnly: true },
];

export function SettingsAdmin() {
  const router = useRouter();
  const requested = useSearchParams().get("tab");
  const isAdmin = useRole()("admin");
  const tabs = TABS.filter((t) => isAdmin || !t.adminOnly);
  const tab = tabs.some((t) => t.value === requested) ? requested! : "general";
  return (
    <>
      <PageHeader title="Store settings" description="Identity, contact, delivery, payments and policies." />
      <Tabs value={tab} onValueChange={(v) => router.replace(`/admin/settings?tab=${v}`, { scroll: false })}>
        <TabsList className="no-scrollbar mb-2 max-w-full justify-start overflow-x-auto">
          {tabs.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="px-3">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(({ value, form: Form }) => (
          <TabsContent key={value} value={value}>
            <Form />
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}

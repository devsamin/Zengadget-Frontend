"use client";

import { Clock, Mail, MapPin, MessageCircle, Phone, ShieldCheck, Sparkles, Truck, Users } from "lucide-react";
import { useState } from "react";
import { PageLoader } from "@/components/shared/brand-loader";
import { Crumbs } from "@/components/shared/crumbs";
import { Field } from "@/components/shared/field";
import { Form } from "@/components/shared/form";
import { ProductImage } from "@/components/shared/product-image";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useBrands, useProducts } from "@/hooks/queries/use-catalog";
import { useStoreSettings } from "@/hooks/queries/use-storefront";
import { run } from "@/lib/feedback";
import { money } from "@/lib/format";
import { storefrontApi } from "@/services/api/storefront";
import { type Errors, focusFirstError, isEmail } from "@/lib/validate";
import { PageHeading } from "./listing-views";

function Frame({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="container-page max-w-5xl py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: title }]} />
      <PageHeading title={title} description={description} />
      {children}
    </div>
  );
}

export function ContactView() {
  const { data: settings } = useStoreSettings();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [sending, setSending] = useState(false);
  if (!settings) return <PageLoader />;
  const channels = [
    [Phone, "Call us", settings.phone, `tel:${settings.phone.replace(/\s/g, "")}`],
    [MessageCircle, "WhatsApp", "Chat with our team", `https://wa.me/${settings.whatsapp}`],
    [Mail, "Email", settings.email, `mailto:${settings.email}`],
  ] as const;

  return (
    <Frame title="Contact us" description="Questions about a product or an order? We usually reply the same day.">
      <div className="grid gap-6 md:grid-cols-[1fr_1.3fr]">
        <div className="space-y-3">
          {channels.map(([Icon, label, value, href]) => (
            <a key={label} href={href} className="flex items-center gap-4 rounded-2xl border p-4 transition hover:border-brand hover:shadow-card">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand-ink">
                <Icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{label}</span>
                <span className="block text-xs break-all text-muted-foreground">{value}</span>
              </span>
            </a>
          ))}
          <div className="space-y-3 rounded-2xl bg-muted p-4 text-sm">
            <p className="flex gap-3">
              <MapPin className="size-4 shrink-0 text-brand-ink" /> {settings.address}
            </p>
            <p className="flex gap-3">
              <Clock className="size-4 shrink-0 text-brand-ink" /> {settings.hours}
            </p>
          </div>
        </div>
        <Form
          noValidate
          className="space-y-4 rounded-2xl border p-5"
          onSubmit={async (e) => {
            const next: typeof errors = {};
            if (!form.name.trim()) next.name = "Tell us your name.";
            if (!isEmail(form.email)) next.email = "Enter a valid email address.";
            if (form.message.trim().length < 10) next.message = "Please write at least 10 characters.";
            setErrors(next);
            if (Object.keys(next).length) return focusFirstError(e.currentTarget);
            setSending(true);
            if (await run(() => storefrontApi.contact(form), "Message sent. We will get back to you.")) setForm({ name: "", email: "", message: "" });
            setSending(false);
          }}
        >
          <Field label="Your name" error={errors.name}>
            {(p) => <Input {...p} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
          </Field>
          <Field label="Email" error={errors.email}>
            {(p) => <Input {...p} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
          </Field>
          <Field label="How can we help?" error={errors.message}>
            {(p) => <Textarea {...p} rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />}
          </Field>
          <Button type="submit" size="lg" loading={sending}>
            {sending ? "Sending…" : "Send message"}
          </Button>
        </Form>
      </div>
    </Frame>
  );
}

export function AboutView() {
  const { data: settings } = useStoreSettings();
  const { data: brands = [] } = useBrands();
  // One tiny request just for the authoritative total of active products.
  const { data: productPage } = useProducts({ page: 1, pageSize: 1 });
  const values = [
    [ShieldCheck, "Genuine only", "Every item is checked against its source before it is listed."],
    [Truck, "Fast and careful", "Packed within one working day and delivered to all 64 districts."],
    [Users, "Human support", "Real people answer calls and chats, before and after you buy."],
    [Sparkles, "Fair pricing", "Clear prices, honest discounts and no hidden charges."],
  ] as const;
  if (!settings) return <PageLoader />;
  const productCount = productPage?.count ?? 0;
  const brandCount = brands.filter((b) => b.active).length;
  return (
    <Frame title="About us" description={settings.tagline}>
      <div className="grid items-center gap-8 md:grid-cols-2">
        <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p>
            {settings.storeName} started with a simple frustration: finding a gadget in Bangladesh that was genuine, fairly priced and backed by someone you could reach.
          </p>
          <p>
            Today we curate {productCount} products from {brandCount} brands, from everyday chargers to cameras and drones, and test our own ZenGadget range before it reaches the shelf.
          </p>
          <p>The store you are browsing is a demonstration, so figures and stories here are illustrative.</p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
          <ProductImage src="/images/products/mac-setup.jpg" alt="A tidy desk of gadgets" sizes="(max-width: 768px) 100vw, 500px" priority />
        </div>
      </div>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {values.map(([Icon, title, text]) => (
          <li key={title} className="rounded-2xl border p-5">
            <Icon className="size-6 text-brand-ink" />
            <h2 className="mt-3 font-bold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

export function FaqView() {
  const { data: settings } = useStoreSettings();
  if (!settings) return <PageLoader />;
  const faqs = [
    ["Are your products genuine?", "Yes. We source from authorised distributors and official channels, and each product page states its warranty."],
    ["How much is delivery?", `${money(settings.delivery.inside)} inside Dhaka and ${money(settings.delivery.outside)} elsewhere. Orders over ${money(settings.delivery.freeThreshold)} ship free.`],
    ["How long does delivery take?", "Usually 1–2 days inside Dhaka and 2–5 days outside Dhaka after confirmation."],
    ["Can I pay on delivery?", "Cash on delivery is available when enabled at checkout, along with mobile wallets and cards."],
    ["How do returns work?", "Contact us within 7 days of delivery for defective, damaged or wrong items. See the returns policy for details."],
    ["How do I claim warranty?", "Bring or courier the product with its box and invoice. Physical and liquid damage is not covered."],
    ["Can I order on WhatsApp?", "Yes. Every product page has an Order on WhatsApp button that pre-fills the product details."],
  ];
  return (
    <Frame title="Frequently asked questions">
      <Accordion type="single" collapsible defaultValue="0" className="rounded-2xl border px-5">
        {faqs.map(([q, a], i) => (
          <AccordionItem key={q} value={String(i)}>
            <AccordionTrigger className="text-sm font-bold hover:no-underline">{q}</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Frame>
  );
}

export function PolicyView({ kind }: { kind: "privacy" | "terms" | "returns" }) {
  const { data: settings } = useStoreSettings();
  if (!settings) return <PageLoader />;
  const pages = {
    privacy: { title: "Privacy policy", sections: [["What we collect and why", settings.privacyPolicy]] },
    terms: { title: "Terms & conditions", sections: [["Using this store", settings.terms]] },
    returns: {
      title: "Returns & refunds",
      sections: [
        ["Returns", settings.returnPolicy],
        ["Refunds", settings.refundPolicy],
      ],
    },
  };
  const page = pages[kind];
  return (
    <Frame title={page.title}>
      <article className="max-w-3xl space-y-8">
        {page.sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="text-lg font-bold">{heading}</h2>
            <p className="mt-2 text-sm leading-7 whitespace-pre-line text-muted-foreground">{body}</p>
          </section>
        ))}
      </article>
    </Frame>
  );
}

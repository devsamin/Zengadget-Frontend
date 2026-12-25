"use client";

import { Banknote, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { SOCIAL_ICONS } from "@/components/shared/social-icons";
import { DEMO_NOTICE, PAYMENT_LABELS } from "@/constants";
import { usePublicSettings } from "@/hooks/queries/use-storefront";
import type { PaymentMethod, StoreSettings } from "@/types";

const PAYMENT_LOGOS: Record<Exclude<PaymentMethod, "cod">, { src: string; alt: string; width: number; height: number }[]> = {
  bkash: [{ src: "/payments/bkash.svg", alt: "bKash", width: 64, height: 28 }],
  nagad: [{ src: "/payments/nagad.svg", alt: "Nagad", width: 70, height: 30 }],
  card: [
    { src: "/payments/visa.svg", alt: "Visa", width: 46, height: 15 },
    { src: "/payments/mastercard.svg", alt: "Mastercard", width: 31, height: 24 },
  ],
};

const BADGE = "flex h-9 min-w-16 items-center justify-center rounded-lg bg-white px-2.5 shadow-sm";

export function Footer() {
  const { data } = usePublicSettings();
  if (!data) return null;
  const { settings, footer } = data;
  const socials = (Object.entries(settings.social) as [keyof StoreSettings["social"], string][]).filter(([, url]) => url);
  const payments = (Object.keys(settings.payments) as PaymentMethod[]).filter((m) => settings.payments[m]);

  return (
    <footer className="mt-16 bg-ink text-white">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)_1.4fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo light />
          <p className="mt-2 text-[11px] font-semibold tracking-[0.18em] text-white/50 uppercase">{settings.tagline}</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">{footer.about}</p>
          <ul className="mt-5 flex flex-wrap gap-3">
            {socials.map(([name, url]) => {
              const { label, hover, path } = SOCIAL_ICONS[name];
              return (
                <li key={name}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    title={label}
                    className={`grid size-10 place-items-center rounded-full bg-white/5 text-white/80 ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:text-white hover:shadow-lg hover:ring-white/30 ${hover}`}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" className="size-[18px]" aria-hidden="true">
                      <path d={path} />
                    </svg>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        {footer.columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-bold">{column.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {column.links.map((link) => (
                <li key={`${link.label}${link.href}`}>
                  <Link href={link.href} className="text-white/65 transition hover:text-brand">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div>
          <h2 className="text-sm font-bold">Get in touch</h2>
          <ul className="mt-4 space-y-3 text-sm text-white/65">
            <li className="flex gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-brand" /> {settings.phone}
            </li>
            <li className="flex gap-2.5">
              <Mail className="mt-0.5 size-4 shrink-0 text-brand" /> <span className="break-all">{settings.email}</span>
            </li>
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-brand" /> {settings.address}
            </li>
            <li className="flex gap-2.5">
              <Clock className="mt-0.5 size-4 shrink-0 text-brand" /> {settings.hours}
            </li>
          </ul>
          <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-bold text-ink">
            <MessageCircle className="size-4" /> Chat on WhatsApp
          </a>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-4 py-6 text-xs text-white/55 md:flex-row md:items-center md:justify-between">
          <p>
            © 2026 {settings.storeName}. {footer.copyright}
          </p>
          <ul className="flex flex-wrap items-center gap-2" aria-label="Accepted payment methods">
            {payments.map((m) =>
              m === "cod" ? (
                <li key={m} className={`${BADGE} gap-1.5 font-bold text-ink`}>
                  <Banknote className="size-4 text-emerald-600" aria-hidden="true" /> {PAYMENT_LABELS[m]}
                </li>
              ) : (
                PAYMENT_LOGOS[m].map((logo) => (
                  <li key={logo.src} className={BADGE}>
                    <Image {...logo} alt={logo.alt} unoptimized />
                  </li>
                ))
              ),
            )}
          </ul>
        </div>
        <p className="container-page pb-6 text-xs text-white/40">{DEMO_NOTICE}</p>
      </div>
    </footer>
  );
}

"use client";

import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { DEMO_NOTICE, PAYMENT_LABELS } from "@/constants";
import { useDb } from "@/hooks/use-store";
import type { PaymentMethod } from "@/types";

export function Footer() {
  const { content, settings } = useDb();
  const socials = Object.entries(settings.social).filter(([, url]) => url);
  const payments = (Object.keys(settings.payments) as PaymentMethod[]).filter((m) => settings.payments[m]);

  return (
    <footer className="mt-16 bg-ink text-white">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)_1.4fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo light />
          <p className="mt-2 text-[11px] font-semibold tracking-[0.18em] text-white/50 uppercase">{settings.tagline}</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">{content.footer.about}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {socials.map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noreferrer" className="rounded-full border border-white/15 px-3 py-1.5 text-xs capitalize transition hover:border-brand hover:text-brand">
                {name}
              </a>
            ))}
          </div>
        </div>
        {content.footer.columns.map((column) => (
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
            © 2026 {settings.storeName}. {content.footer.copyright}
          </p>
          <ul className="flex flex-wrap gap-2" aria-label="Accepted payment methods">
            {payments.map((m) => (
              <li key={m} className="rounded-md bg-white/10 px-2.5 py-1 font-semibold text-white/85">
                {PAYMENT_LABELS[m]}
              </li>
            ))}
          </ul>
        </div>
        <p className="container-page pb-6 text-xs text-white/40">{DEMO_NOTICE}</p>
      </div>
    </footer>
  );
}

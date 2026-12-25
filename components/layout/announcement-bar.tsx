"use client";

import { ChevronLeft, ChevronRight, Phone } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePublicSettings } from "@/hooks/queries/use-storefront";

export function AnnouncementBar() {
  const { data } = usePublicSettings();
  const messages = data?.announcement.messages.filter(Boolean) ?? [];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (messages.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => i + 1), 5000);
    return () => window.clearInterval(id);
  }, [messages.length]);

  if (!data?.announcement.active || !messages.length) return null;
  const { settings } = data;
  const current = ((index % messages.length) + messages.length) % messages.length;

  return (
    <div className="bg-ink text-xs text-white">
      <div className="container-page flex h-9 items-center justify-between gap-4">
        <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="hidden items-center gap-1.5 text-white/70 hover:text-white lg:flex">
          <Phone className="size-3.5" /> {settings.phone}
        </a>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 lg:flex-none">
          <button type="button" onClick={() => setIndex((i) => i - 1)} aria-label="Previous announcement" className="cursor-pointer text-white/50 hover:text-white">
            <ChevronLeft className="size-3.5" />
          </button>
          <p key={current} className="truncate font-medium animate-in fade-in-0 duration-500" aria-live="polite">
            {messages[current]}
          </p>
          <button type="button" onClick={() => setIndex((i) => i + 1)} aria-label="Next announcement" className="cursor-pointer text-white/50 hover:text-white">
            <ChevronRight className="size-3.5" />
          </button>
        </div>
        <div className="hidden gap-4 text-white/70 lg:flex">
          <Link href="/track-order" className="hover:text-white">
            Track order
          </Link>
          <Link href="/admin" className="font-semibold text-brand hover:underline">
            Admin demo
          </Link>
        </div>
      </div>
    </div>
  );
}

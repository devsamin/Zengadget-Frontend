"use client";

import Link from "next/link";
import { useStoreSettings } from "@/hooks/queries/use-storefront";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  /** For dark backgrounds. */
  light?: boolean;
  /** The "Z" symbol alone, for narrow spaces on dark backgrounds. */
  mark?: boolean;
  className?: string;
}

export function Logo({ href = "/", light, mark, className }: LogoProps) {
  const { data: settings } = useStoreSettings();
  const storeName = settings?.storeName ?? "ZenGadget";
  // A logo uploaded in admin settings replaces the built-in ZenGadget artwork.
  const src = settings?.logo || (mark ? "/brand/mark-light.png" : light ? "/brand/logo-light.png" : "/brand/logo.png");
  return (
    <Link href={href} className={cn("flex shrink-0 items-center", className)} aria-label={`${storeName} home`}>
      {/* Uploaded logos are data URLs of unknown dimensions, so a plain img is correct here. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={storeName} className={cn("w-auto object-contain", mark ? "size-10" : "h-7 max-w-52 min-[360px]:h-9 lg:h-11")} />
    </Link>
  );
}

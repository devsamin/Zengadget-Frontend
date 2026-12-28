import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Brand } from "@/types";
import { ProductImage } from "./product-image";

/**
 * Bundled logos by brand slug: [file, width, height]. The sizes give every logo about the same
 * visual weight, so a square mark does not tower over a long wordmark.
 */
const LOGOS: Record<string, [string, number, number]> = {
  amazon: ["/brands/amazon.svg", 91, 27],
  anker: ["/brands/anker.svg", 102, 24],
  apple: ["/brands/apple.svg", 31, 38],
  baseus: ["/brands/baseus.png", 38, 38],
  canon: ["/brands/canon.svg", 105, 22],
  dji: ["/brands/dji.svg", 58, 33],
  edifier: ["/brands/edifier.svg", 104, 22],
  google: ["/brands/google.svg", 86, 29],
  jbl: ["/brands/jbl.svg", 51, 36],
  keychron: ["/brands/keychron.svg", 111, 24],
  logitech: ["/brands/logitech.svg", 89, 27],
  marshall: ["/brands/marshall.svg", 99, 25],
  polaroid: ["/brands/polaroid.svg", 111, 25],
  rayban: ["/brands/rayban.svg", 63, 34],
  samsung: ["/brands/samsung.svg", 111, 17],
  sony: ["/brands/sony.svg", 97, 17],
  xiaomi: ["/brands/xiaomi.svg", 36, 36],
  zengadget: ["/brand/logo.png", 110, 26],
};

/** A logo uploaded in the admin comes first, then the bundled one, then the name as text. */
export function BrandLogo({ brand, className }: { brand: Pick<Brand, "name" | "slug" | "logo">; className?: string }) {
  if (brand.logo) return <ProductImage src={brand.logo} alt={brand.name} sizes="160px" className={cn("object-contain", className)} />;
  const logo = LOGOS[brand.slug];
  if (!logo) return brand.name;
  const [src, width, height] = logo;
  return <Image src={src} alt={brand.name} width={width} height={height} unoptimized={src.endsWith(".svg")} className="h-auto max-w-full" />;
}

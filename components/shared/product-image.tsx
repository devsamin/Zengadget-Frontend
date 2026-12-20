"use client";

import { ImageOff } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}

/** Fills its parent. Handles bundled files, SVG renders and uploaded data URLs. */
export function ProductImage({ src, alt, sizes = "(max-width: 768px) 50vw, 25vw", priority, className }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) {
    return (
      <span className="absolute inset-0 grid place-items-center bg-muted text-muted-foreground" role="img" aria-label={alt}>
        <ImageOff className="size-6" />
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      unoptimized={src.startsWith("data:") || src.endsWith(".svg")}
      onError={() => setFailed(src)}
      className={cn("object-cover", className)}
    />
  );
}

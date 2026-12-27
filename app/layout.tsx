import type { Metadata } from "next";
import { Noto_Sans_Bengali, Plus_Jakarta_Sans } from "next/font/google";
import { SplashScreen } from "@/components/shared/brand-loader";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { publicGet } from "@/lib/api/server";
import type { StoreSettings } from "@/types";
import { Providers } from "./providers";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const bengali = Noto_Sans_Bengali({ variable: "--font-bengali", subsets: ["bengali"] });

const getSettings = () => publicGet<{ settings: StoreSettings }>("/storefront/settings/");

/** Titles and descriptions come from the store settings; the fallback covers an unreachable API. */
export async function generateMetadata(): Promise<Metadata> {
  const data = await getSettings();
  const name = data?.settings.storeName || "ZenGadget";
  const seo = data?.settings.seo;
  return {
    title: { default: seo?.title || name, template: `%s · ${name}` },
    description: seo?.description,
    keywords: seo?.keywords,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const data = await getSettings(); // same cached response as the metadata
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${jakarta.variable} ${bengali.variable} antialiased`}>
      <body>
        <Providers>
          <SplashScreen logo={data?.settings.logo} />
          <TooltipProvider>{children}</TooltipProvider>
        </Providers>
        <Toaster theme="light" position="top-right" offset={{ top: 88, right: 24 }} mobileOffset={{ top: 72, left: 12, right: 12 }} closeButton />
      </body>
    </html>
  );
}

import type { Banner, SiteContent, StoreSettings } from "@/types";
import { img, render } from "./catalog";

const banner = (
  id: string,
  placement: Banner["placement"],
  order: number,
  theme: Banner["theme"],
  eyebrow: string,
  title: string,
  subtitle: string,
  ctaLabel: string,
  href: string,
  image: string,
): Banner => ({ id, placement, order, theme, eyebrow, title, subtitle, ctaLabel, href, image, active: true });

export const seedBanners: Banner[] = [
  banner("ban-1", "hero", 1, "dark", "Victory Month offer", "Silence the city. Keep the music.",
    "Sony WH-1000XM4 with industry-leading noise cancellation, now ৳5,000 off.", "Shop headphones", "/categories/audio", img("xm4")),
  banner("ban-2", "hero", 2, "lime", "New season wearables", "Your health, on your wrist.",
    "Smartwatches and fitness bands from ৳1,890 with official warranty.", "Explore watches", "/categories/smartwatches", img("apple-watch")),
  banner("ban-3", "hero", 3, "light", "Charge smarter", "One charger. Every device.",
    "65W GaN chargers and power banks that keep up with your day.", "Shop charging", "/categories/chargers", render("gan-charger")),
  banner("ban-4", "promo", 1, "light", "Creator essentials", "Keyboards that love long nights", "From ৳9,990", "Shop now", "/categories/keyboards", img("keychron")),
  banner("ban-5", "promo", 2, "dark", "Outdoor ready", "Waterproof party speakers", "Up to 13% off", "Shop now", "/categories/speakers", img("jbl-flip")),
  banner("ban-6", "promo", 3, "lime", "Power up", "Never hit 1% again", "Power banks from ৳1,450", "Shop now", "/categories/power-banks", render("powerbank-lime")),
  banner("ban-7", "wide", 1, "dark", "Smart home week", "Make your home answer back",
    "Smart speakers, bulbs and plugs that set up in minutes.", "Build your smart home", "/categories/smart-home", img("google-home")),
];

export const seedContent: SiteContent = {
  announcement: {
    active: true,
    messages: [
      "Victory Month: extra 5% off with code BIJOY5",
      "Free delivery on orders over ৳5,000",
      "Cash on delivery available in all 64 districts",
    ],
  },
  homeSections: [
    { id: "hs-categories", type: "categories", title: "Shop by category", categoryId: null, active: true },
    { id: "hs-flash", type: "flash", title: "Flash deals", categoryId: null, active: true },
    { id: "hs-new", type: "newArrivals", title: "New arrivals", categoryId: null, active: true },
    { id: "hs-promo", type: "promo", title: "Promotions", categoryId: null, active: true },
    { id: "hs-best", type: "bestSellers", title: "Best sellers", categoryId: null, active: true },
    { id: "hs-featured", type: "featured", title: "Featured picks", categoryId: null, active: true },
    { id: "hs-c1", type: "category", title: "Smartphones & Accessories", categoryId: "cat-smartphones", active: true },
    { id: "hs-c2", type: "category", title: "Earbuds & Headphones", categoryId: "cat-audio", active: true },
    { id: "hs-c3", type: "category", title: "Smartwatches", categoryId: "cat-smartwatches", active: true },
    { id: "hs-c4", type: "category", title: "Power Banks", categoryId: "cat-power-banks", active: true },
    { id: "hs-c5", type: "category", title: "Chargers & Adapters", categoryId: "cat-chargers", active: true },
    { id: "hs-wide", type: "wide", title: "Wide banner", categoryId: null, active: true },
    { id: "hs-c6", type: "category", title: "Speakers", categoryId: "cat-speakers", active: true },
    { id: "hs-c7", type: "category", title: "Computer Accessories", categoryId: "cat-computer", active: true },
    { id: "hs-c8", type: "category", title: "Smart Home Gadgets", categoryId: "cat-smart-home", active: true },
    { id: "hs-c9", type: "category", title: "Cameras & Accessories", categoryId: "cat-cameras", active: true },
    { id: "hs-c10", type: "category", title: "Lifestyle Gadgets", categoryId: "cat-lifestyle", active: true },
    { id: "hs-brands", type: "brands", title: "Brands we carry", categoryId: null, active: true },
    { id: "hs-reviews", type: "reviews", title: "What customers say", categoryId: null, active: true },
    { id: "hs-news", type: "newsletter", title: "Get early access to deals", categoryId: null, active: true },
  ],
  footer: {
    about:
      "ZenGadget is a Dhaka-based gadget store bringing genuine electronics, honest pricing and quick nationwide delivery to Bangladesh.",
    columns: [
      {
        title: "Shop",
        links: [
          { label: "All products", href: "/products" },
          { label: "Flash deals", href: "/products?sale=1" },
          { label: "Categories", href: "/categories" },
          { label: "Brands", href: "/brands" },
        ],
      },
      {
        title: "Support",
        links: [
          { label: "Track your order", href: "/track-order" },
          { label: "FAQs", href: "/faq" },
          { label: "Contact us", href: "/contact" },
          { label: "Returns & refunds", href: "/returns" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "About us", href: "/about" },
          { label: "Privacy policy", href: "/privacy" },
          { label: "Terms & conditions", href: "/terms" },
          { label: "My account", href: "/account" },
        ],
      },
    ],
    copyright: "All rights reserved.",
  },
};

export const seedSettings: StoreSettings = {
  storeName: "ZenGadget",
  tagline: "Smart Gadgets. Smarter Living.",
  logo: "",
  email: "hello@zengadget.example",
  phone: "+880 1700-000000",
  whatsapp: "8801700000000",
  address: "Level 4, Gadget Arcade, Bashundhara City, Panthapath, Dhaka 1215",
  hours: "Saturday to Thursday, 10:00 AM – 9:00 PM",
  currency: "৳",
  delivery: { inside: 70, outside: 130, freeThreshold: 5000 },
  payments: { cod: true, bkash: true, nagad: true, card: true },
  returnPolicy:
    "You may return a product within 7 days of delivery if it is defective, damaged in transit or not what you ordered.\n\nThe item must be unused beyond testing, with its box, accessories, warranty card and invoice.\n\nEarphones and grooming products can only be returned if faulty, for hygiene reasons.",
  refundPolicy:
    "Approved refunds are issued within 7 working days of the returned item passing inspection.\n\nRefunds go to the original payment method. Cash-on-delivery orders are refunded by bKash, Nagad or bank transfer.\n\nDelivery charges are refunded when the return is due to our error.",
  privacyPolicy:
    "We collect only the details needed to fulfil your order: name, phone number, email and delivery address.\n\nWe never sell personal information. Delivery partners receive only what they need to reach you.\n\nYou can ask us to correct or delete your data at any time by contacting support.\n\nThis demo keeps everything in your own browser and sends nothing to a server.",
  terms:
    "Prices are listed in Bangladeshi Taka and may change without notice. The price shown at checkout applies.\n\nOrders are confirmed by phone before dispatch. We may cancel orders we cannot verify or fulfil, with a full refund of anything paid.\n\nWarranty terms vary by product and are stated on each product page. Physical and liquid damage is not covered.\n\nThis is a demonstration storefront. No real sale takes place.",
  social: {
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    youtube: "https://youtube.com",
    tiktok: "https://tiktok.com",
  },
  seo: {
    title: "ZenGadget — Premium Gadgets in Bangladesh",
    description: "Shop genuine headphones, smartwatches, power banks and smart gadgets with nationwide delivery across Bangladesh.",
    keywords: "gadgets, Bangladesh, earbuds, smartwatch, power bank, Dhaka",
  },
  admin: { name: "Store Owner", email: "owner@zengadget.example", role: "Administrator" },
};

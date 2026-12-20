import type { Brand, Category } from "@/types";

export const img = (name: string) => `/images/products/${name}.jpg`;
export const render = (name: string) => `/images/products/${name}.svg`;

type CategorySeed = [slug: string, name: string, icon: string, image: string, description: string];

const parents: CategorySeed[] = [
  ["smartphones", "Smartphones & Accessories", "Smartphone", img("iphone-pro"), "Flagship phones, cases, mounts and everyday essentials."],
  ["audio", "Earbuds & Headphones", "Headphones", img("xm4"), "Noise-cancelling headphones, true wireless buds and neckbands."],
  ["smartwatches", "Smartwatches", "Watch", img("apple-watch"), "Smartwatches and fitness bands to track every day."],
  ["power-banks", "Power Banks", "BatteryCharging", render("powerbank-black"), "Fast-charging power for phones, tablets and laptops."],
  ["chargers", "Chargers & Adapters", "Plug", render("gan-charger"), "GaN wall chargers, wireless pads and durable cables."],
  ["speakers", "Speakers", "Speaker", img("jbl-pulse"), "Portable, party and bookshelf speakers."],
  ["computer", "Computer Accessories", "Keyboard", img("keychron"), "Keyboards, mice, webcams and desk upgrades."],
  ["smart-home", "Smart Home Gadgets", "House", img("google-home"), "Smart speakers, lighting, plugs and connectivity."],
  ["cameras", "Cameras & Accessories", "Camera", img("canon"), "DSLR, mirrorless, instant cameras, drones and creator gear."],
  ["lifestyle", "Lifestyle Gadgets", "Backpack", img("backpack"), "Bags, eyewear, bottles and grooming gadgets."],
];

const children: [parent: string, slug: string, name: string][] = [
  ["smartphones", "phones", "Smartphones"],
  ["smartphones", "cases-mounts", "Cases & Mounts"],
  ["audio", "earbuds", "True Wireless Earbuds"],
  ["audio", "headphones", "Headphones"],
  ["audio", "neckbands", "Neckbands"],
  ["smartwatches", "watches", "Smart Watches"],
  ["smartwatches", "bands", "Fitness Bands"],
  ["power-banks", "fast-power-banks", "Fast Charging"],
  ["power-banks", "magnetic-power-banks", "Magnetic & Wireless"],
  ["chargers", "wall-chargers", "Wall Chargers"],
  ["chargers", "wireless-chargers", "Wireless Chargers"],
  ["chargers", "cables", "Cables"],
  ["speakers", "portable-speakers", "Portable Speakers"],
  ["speakers", "bookshelf-speakers", "Bookshelf Speakers"],
  ["computer", "keyboards", "Keyboards"],
  ["computer", "mice", "Mice"],
  ["computer", "desk-gear", "Webcams & Hubs"],
  ["smart-home", "smart-speakers", "Smart Speakers"],
  ["smart-home", "lighting-power", "Lighting & Plugs"],
  ["smart-home", "networking", "Networking"],
  ["cameras", "dslr", "DSLR & Mirrorless"],
  ["cameras", "instant-action", "Instant & Action"],
  ["cameras", "drones", "Drones & Creator"],
  ["lifestyle", "bags", "Bags & Eyewear"],
  ["lifestyle", "care", "Grooming & Hydration"],
];

export const seedCategories: Category[] = [
  ...parents.map(([slug, name, icon, image, description]) => ({
    id: `cat-${slug}`,
    name,
    slug,
    icon,
    image,
    description,
    parentId: null,
    visible: true,
  })),
  ...children.map(([parent, slug, name]) => {
    const p = parents.find((c) => c[0] === parent)!;
    return {
      id: `cat-${slug}`,
      name,
      slug,
      icon: p[2],
      image: p[3],
      description: `${name} from the ${p[1]} range.`,
      parentId: `cat-${parent}`,
      visible: true,
    };
  }),
];

const brandSeeds: [slug: string, name: string, description: string][] = [
  ["apple", "Apple", "iPhone, AirPods, Apple Watch and accessories."],
  ["samsung", "Samsung", "Galaxy phones, buds and ecosystem gear."],
  ["sony", "Sony", "Industry-leading audio and imaging."],
  ["xiaomi", "Xiaomi", "Smart value across phones, power and home."],
  ["anker", "Anker", "Trusted charging technology."],
  ["jbl", "JBL", "Bold, portable sound."],
  ["marshall", "Marshall", "Iconic design with signature tone."],
  ["logitech", "Logitech", "Precision peripherals for work and play."],
  ["keychron", "Keychron", "Wireless mechanical keyboards."],
  ["canon", "Canon", "Cameras and lenses for creators."],
  ["dji", "DJI", "Drones and aerial imaging."],
  ["amazon", "Amazon", "Echo smart speakers with Alexa."],
  ["google", "Google", "Helpful smart home devices."],
  ["edifier", "Edifier", "Hi-fi bookshelf audio."],
  ["polaroid", "Polaroid", "Instant photography."],
  ["rayban", "Ray-Ban", "Classic eyewear."],
  ["baseus", "Baseus", "Practical charging and car accessories."],
  ["zengadget", "ZenGadget", "Our in-house essentials, tested in Dhaka."],
];

export const seedBrands: Brand[] = brandSeeds.map(([slug, name, description]) => ({
  id: `br-${slug}`,
  name,
  slug,
  description,
  logo: "",
  active: true,
}));

import { DB_VERSION } from "@/constants";
import type { Activity, Customer, Database, Order, OrderStatus, PaymentMethod, Review } from "@/types";
import { seedBrands, seedCategories } from "./catalog";
import { seedBanners, seedContent, seedSettings } from "./content";
import { seedProducts } from "./products";

/** Fixed reference point so server and client render identical seed data. */
export const SEED_NOW = Date.UTC(2026, 11, 20, 4);
const DAY = 86_400_000;
const daysAgo = (d: number) => new Date(SEED_NOW - d * DAY).toISOString();

/** Small deterministic generator for believable, repeatable demo data. */
function makeRandom(seed: number) {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

const people: [name: string, city: string, address: string][] = [
  ["Tanvir Ahmed", "Dhaka", "House 12, Road 5, Dhanmondi"],
  ["Nusrat Jahan", "Dhaka", "Flat 4B, Sector 7, Uttara"],
  ["Rakib Hasan", "Chattogram", "22 CDA Avenue, GEC Circle"],
  ["Sadia Islam", "Sylhet", "Zindabazar Main Road"],
  ["Mahmudul Karim", "Dhaka", "Block C, Banani"],
  ["Farzana Akter", "Rajshahi", "Shaheb Bazar"],
  ["Imran Chowdhury", "Khulna", "KDA Avenue"],
  ["Tasnim Rahman", "Gazipur", "Chowrasta, Joydebpur"],
  ["Arif Mahmud", "Cumilla", "Kandirpar"],
  ["Jannatul Ferdous", "Dhaka", "Mirpur 10 Roundabout"],
  ["Shahriar Kabir", "Bogura", "Satmatha"],
  ["Mim Sultana", "Mymensingh", "Ganginar Par"],
  ["Fahim Reza", "Narayanganj", "Chashara"],
  ["Anika Tabassum", "Dhaka", "Lalmatia, Block D"],
  ["Sabbir Hossain", "Barishal", "Sadar Road"],
  ["Ruhul Amin", "Rangpur", "Station Road"],
];

export const DEMO_CUSTOMER_EMAIL = "tanvir.ahmed@example.com";

const seedCustomers: Customer[] = people.map(([name, city, address], i) => ({
  id: `c-${i + 1}`,
  name,
  city,
  address,
  email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
  phone: `017${String(11000000 + i * 738291).slice(0, 8)}`,
  status: i === 14 ? "blocked" : "active",
  joinedAt: daysAgo(400 - i * 23),
}));

function seedOrders(): Order[] {
  const rand = makeRandom(20261220);
  const methods: PaymentMethod[] = ["cod", "cod", "bkash", "nagad", "card"];
  const total = 140;
  return Array.from({ length: total }, (_, i) => {
    // Index 0 is the newest. Squaring the ratio puts more orders in recent weeks.
    const age = Math.floor(Math.pow(i / total, 1.35) * 364);
    const customer = i === 2 || i === 25 ? seedCustomers[0] : seedCustomers[Math.floor(rand() * seedCustomers.length)];
    const lineCount = 1 + Math.floor(rand() * rand() * 3);
    const items = Array.from({ length: lineCount }, () => {
      const pool = seedProducts.filter((p) => (rand() > 0.12 ? (p.salePrice ?? p.regularPrice) < 30000 : true));
      const p = pool[Math.floor(rand() * pool.length)];
      const variant = p.variants[0];
      return {
        productId: p.id,
        variantId: variant?.id ?? null,
        name: p.name,
        image: p.images[0],
        variantName: variant?.name ?? "",
        price: p.salePrice ?? p.regularPrice,
        cost: p.costPrice,
        qty: rand() > 0.85 ? 2 : 1,
      };
    });
    const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
    const area = customer.city === "Dhaka" ? "inside" : "outside";
    const delivery = subtotal >= 5000 ? 0 : area === "inside" ? 70 : 130;

    let status: OrderStatus;
    if (age < 2) status = rand() > 0.4 ? "Pending" : "Confirmed";
    else if (age < 4) status = rand() > 0.5 ? "Processing" : "Confirmed";
    else if (age < 7) status = "Shipped";
    else {
      const r = rand();
      status = r > 0.93 ? "Cancelled" : r > 0.89 ? "Returned" : "Delivered";
    }
    const paymentMethod = methods[Math.floor(rand() * methods.length)];
    const createdAt = new Date(SEED_NOW - age * DAY - Math.floor(rand() * 9 + 1) * 3_600_000).toISOString();

    return {
      id: `ZG-${10500 - i}`,
      customerId: customer.id,
      shipping: {
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        city: customer.city,
        area,
        note: "",
      },
      items,
      subtotal,
      discount: 0,
      delivery,
      total: subtotal + delivery,
      couponCode: "",
      paymentMethod,
      paid: status === "Delivered" || (paymentMethod !== "cod" && status !== "Cancelled" && status !== "Pending"),
      status,
      history: [
        { status: "Pending", at: createdAt, note: "Order placed online" },
        ...(status === "Pending" ? [] : [{ status, at: createdAt, note: `Marked as ${status.toLowerCase()}` }]),
      ],
      createdAt,
    } satisfies Order;
  });
}

const reviewTexts: [rating: number, title: string, comment: string][] = [
  [5, "Exactly as described", "Genuine product, sealed box. Got it in Dhaka the next day. Very happy."],
  [5, "Great value", "Using it daily for two weeks. Build quality feels premium and it works flawlessly."],
  [4, "Good, with one nitpick", "Performance is excellent. Packaging could be a bit sturdier but the item was fine."],
  [5, "Highly recommended", "Compared prices everywhere and this was the best deal with proper warranty."],
  [4, "Solid purchase", "Does the job really well. Delivery to Chattogram took three days."],
  [3, "Decent", "It is okay for the price. Expected slightly better battery backup."],
];

function seedReviews(): Review[] {
  const reviews: Review[] = [];
  seedProducts.forEach((p, i) => {
    const count = 2 + (i % 3);
    for (let j = 0; j < count; j++) {
      const [rating, title, comment] = reviewTexts[(i * 3 + j * 5 + (i % 4)) % reviewTexts.length];
      reviews.push({
        id: `r-${i + 1}-${j + 1}`,
        productId: p.id,
        author: seedCustomers[(i + j * 5) % seedCustomers.length].name,
        rating,
        title,
        comment,
        status: (i * 7 + j) % 29 === 3 ? "pending" : "approved",
        verified: j !== 2,
        createdAt: daysAgo(((i * 11 + j * 17) % 120) + 1),
      });
    }
  });
  return reviews;
}

const seedActivities: Activity[] = (
  [
    ["order", "New order ZG-10500 is waiting for confirmation", 0.04, false],
    ["inventory", "Logitech C920 HD Pro Webcam is running low (2 left)", 0.2, false],
    ["review", "A new product review is pending approval", 0.4, false],
    ["inventory", "Xiaomi AX3000 Wi-Fi 6 Router is out of stock", 1, true],
    ["customer", "Ruhul Amin created an account", 2, true],
    ["marketing", "Victory Month flash sale went live", 3, true],
    ["product", "ZenGadget Flex 10000mAh 22.5W was published", 5, true],
  ] as const
).map(([type, message, age, read], i) => ({ id: `a-${i}`, type, message, createdAt: daysAgo(age), read }));

export function createSeedDatabase(): Database {
  const find = (slugStart: string) => seedProducts.find((p) => p.slug.startsWith(slugStart))!;
  const deal = (slugStart: string, price: number) => ({ productId: find(slugStart).id, price });
  return {
    version: DB_VERSION,
    products: seedProducts,
    categories: seedCategories,
    brands: seedBrands,
    customers: seedCustomers,
    orders: seedOrders(),
    reviews: seedReviews(),
    coupons: [
      { id: "cp-1", code: "BIJOY5", description: "5% off, Victory Month", type: "percent", value: 5, minSpend: 1000, maxDiscount: 1500, expiresAt: "2027-01-05", active: true, used: 42 },
      { id: "cp-2", code: "WELCOME200", description: "৳200 off your first order", type: "fixed", value: 200, minSpend: 2000, maxDiscount: 0, expiresAt: "2027-12-31", active: true, used: 117 },
      { id: "cp-3", code: "AUDIO10", description: "10% off big carts", type: "percent", value: 10, minSpend: 15000, maxDiscount: 3000, expiresAt: "2027-03-31", active: true, used: 9 },
      { id: "cp-4", code: "EID2026", description: "Eid campaign (ended)", type: "percent", value: 8, minSpend: 0, maxDiscount: 800, expiresAt: "2026-04-10", active: false, used: 301 },
    ],
    discounts: [{ id: "d-1", name: "Lighting & plugs week", scope: "category", targetId: "cat-lighting-power", percent: 10, active: false }],
    flashSale: {
      active: true,
      title: "Flash deals",
      subtitle: "Victory Month prices. Limited stock.",
      endsAt: new Date(Date.UTC(2026, 11, 31, 17, 59)).toISOString(),
      items: [
        deal("sony-wh-1000xm4", 27990),
        deal("apple-airpods-pro", 23900),
        deal("jbl-flip-5", 9490),
        deal("anker-powercore", 4990),
        deal("zengadget-active-smartwatch", 2790),
        deal("keychron-k2", 8790),
        deal("zengadget-pulse-tws", 1790),
        deal("zengadget-actioncam", 7490),
      ],
    },
    banners: seedBanners,
    content: seedContent,
    settings: seedSettings,
    subscribers: ["nabila", "shuvo", "rumana", "tamim", "lamia"].map((n, i) => ({
      id: `s-${i}`,
      email: `${n}@example.com`,
      createdAt: daysAgo(i * 6 + 2),
    })),
    inventoryLog: seedProducts.slice(0, 14).map((p, i) => ({
      id: `il-${i}`,
      productId: p.id,
      variantId: null,
      change: i % 4 === 0 ? -2 : 20 + i,
      stockAfter: p.stock,
      reason: i % 4 === 0 ? "Damaged stock written off" : "Supplier restock",
      createdAt: daysAgo(i * 3 + 1),
    })),
    activities: seedActivities,
  };
}

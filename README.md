# ZenGadget

Gadget store and admin dashboard built with Next.js (App Router), TypeScript,
Tailwind CSS, shadcn/ui and Lucide icons.

**This is a frontend-only demo.** There is no backend. Login, checkout, payments
and the admin area are simulated, and `/admin` has no access control.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run start    # serve the build
npm run lint
```

- Store: `/`
- Admin: `/admin`
- Demo customer: "Continue as demo customer" on `/login`
- Coupons: `BIJOY5`, `WELCOME200`, `AUDIO10`

## Data

Seed data lives in `data/`. Changes are saved to `localStorage`, so they are
visible only in the browser that made them. Admin menu → **Reset demo data**
restores the seed. Uploaded images are compressed and stored there too, so the
browser's storage limit (usually about 5 MB) applies.

## Layout

| Folder        | Contents                                             |
| ------------- | ---------------------------------------------------- |
| `app/`        | Routes: `(store)` and `admin`                        |
| `components/` | `layout`, `storefront`, `products`, `admin`, `shared`, `ui` |
| `services/`   | Reads and writes; the only layer that touches storage |
| `hooks/`      | React access to the stores                           |
| `lib/`        | Pure helpers: pricing, cart, analytics, validation   |
| `types/`      | Shared TypeScript interfaces                         |
| `constants/`  | Fixed values and labels                              |

## Connecting a real API

Components write through the async functions in `services/`, and read through
the hooks in `hooks/use-store.ts`. To move to a backend:

1. Replace the bodies of the service functions with API calls.
2. Replace the persistent stores (`services/storage.ts`, `services/store.ts`)
   with server data fetching or a client cache behind the same hooks.
3. Add real authentication and protect `/admin` on the server.
4. Calculate prices, coupons and stock on the server; never trust the client.

## Images

Product photos are stand-ins under the Unsplash licence or CC0 (via Openverse),
and some are original SVG renders. They may not show the exact model named.
Replace them, along with the sample prices and reviews, before real use.

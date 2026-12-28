# ZenGadget

Gadget store and admin dashboard built with Next.js (App Router), TypeScript,
Tailwind CSS, shadcn/ui and Lucide icons.

The storefront and the admin read and write through the ZenGadget Django API
(`../Zengadget-Backend`).

## Run

Start the API first (see its README), then:

```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_URL, default http://localhost:8000/api/v1
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run start    # serve the build
npm run lint
```

- Store: `/`
- Admin: `/admin` (sign in with a staff, manager or admin account)
- API docs: http://localhost:8000/api/docs/
- Local demo accounts come from the API's `seed_demo` command

The live site reads the API address from `.env.production`; `.env.local` (your computer only) wins
over it, and so does a value set in Vercel.

The API's `CORS_ALLOWED_ORIGINS` must include the storefront's address, and its
`FRONTEND_URL` is where shoppers return after online payment.

## Layout

| Folder          | Contents                                             |
| --------------- | ---------------------------------------------------- |
| `app/`          | Routes: `(store)` and `admin`                        |
| `components/`   | `layout`, `storefront`, `products`, `admin`, `shared`, `ui` |
| `services/api/` | One module per API area; the only code that calls endpoints |
| `hooks/`        | React Query hooks over those modules                 |
| `lib/`          | API client, auth tokens and pure helpers             |
| `types/`        | Shared TypeScript interfaces                         |
| `constants/`    | Fixed values and labels                              |

Roles are enforced by the API; the admin only hides what the signed-in role cannot use.

## Images

Product photos are stand-ins under the Unsplash licence or CC0 (via Openverse),
and some are original SVG renders. They may not show the exact model named.
Replace them, along with the sample prices and reviews, before real use.

/** Where the backend API lives. Set NEXT_PUBLIC_API_URL in `.env.local` (see `.env.example`). */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");

/** Where the backend API lives: `.env.local` on your computer, `.env.production` on the live site. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");

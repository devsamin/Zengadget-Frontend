import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Images uploaded in the admin are hosted on Cloudinary.
  images: { remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] },
  // Keep the dev-mode badge off the admin sidebar's collapse button.
  devIndicators: { position: "bottom-right" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

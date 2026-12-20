import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // A static export, served by the Cloudflare Worker as static assets.
  output: "export",
  env: {
    // In production the API is on the same origin. Under `next dev` it runs in `wrangler dev` on port 8787.
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL ?? (isDevelopment ? "http://localhost:8787" : ""),
  },
};

export default nextConfig;

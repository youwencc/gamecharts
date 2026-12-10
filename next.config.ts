import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pure static export for Cloudflare Pages (out/ directory).
  output: "export",
  images: {
    unoptimized: true,
  },
  // This project lives in a nested folder of a parent workspace that also has
  // package.json / node_modules. Pin the project root so Tailwind (postcss)
  // and Turbopack resolve deps from THIS folder, not the parent.
  turbopack: {
    root: __dirname,
  },
  // Allow LAN hosts (e.g. 192.168.31.144) to access dev assets / HMR.
  allowedDevOrigins: ["192.168.31.144", "localhost"],
};

export default nextConfig;

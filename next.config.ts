import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Google sign-in uses a popup that must be able to talk back to this window.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

/** This computer's own addresses, which change with the Wi-Fi. */
const ownAddresses = Object.values(networkInterfaces()).flatMap((list) =>
  (list ?? []).filter((a) => a.family === "IPv4" && !a.internal).map((a) => a.address),
);

const nextConfig: NextConfig = {
  // Lets a phone on the same Wi-Fi open the "Network" address of `npm run dev`. Not used in production.
  allowedDevOrigins: ownAddresses,
  poweredByHeader: false,
  // The idle badge sits on top of the mobile tab bar; errors still show when they happen.
  devIndicators: false,
  env: {
    // Set by npm when running `npm run dev/build` (also on Vercel).
    NEXT_PUBLIC_APP_VERSION: process.env.npm_package_version ?? "dev",
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

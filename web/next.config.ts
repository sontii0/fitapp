import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // Local artwork lives in /public; allow any remote if later wired to a CDN.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};

export default nextConfig;

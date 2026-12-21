import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "cdn0.weddingwire.in" },
      { protocol: "https", hostname: "theweddingfactorwithneha.com.au" },
      { protocol: "https", hostname: "images.squarespace-cdn.com" },
      { protocol: "https", hostname: "filmfare.wwmindia.com" },
      { protocol: "https", hostname: "akm-img-a-in.tosshub.com" },
      { protocol: "https", hostname: "www.fearlessphotographers.com" },
    ],
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const s3Host =
  process.env.AWS_BUCKET_NAME && process.env.AWS_REGION
    ? `${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com`
    : null;

const config: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: s3Host ? [{ protocol: "https", hostname: s3Host }] : [],
  },
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
  },
  // Old site URLs keep working (bookmarks, Google results, shared links).
  async redirects() {
    return [
      { source: "/honeyCollection", destination: "/shop/honey-jars", permanent: true },
      { source: "/giftPackages", destination: "/shop/gift-packages", permanent: true },
      { source: "/giftPackages/:id", destination: "/shop/gift-packages", permanent: true },
      { source: "/corporateGifts", destination: "/shop/corporate-gifts", permanent: true },
      { source: "/corporateGifts/:id", destination: "/shop/corporate-gifts", permanent: true },
      { source: "/purim", destination: "/shop/purim", permanent: false },
      { source: "/purim/:id", destination: "/shop/purim", permanent: false },
      { source: "/sponsorAHoneyBoard", destination: "/shop/sponsor-a-board", permanent: false },
      { source: "/sponsorAHoneyBoard/:id", destination: "/shop/sponsor-a-board", permanent: false },
      { source: "/success", destination: "/checkout/success", permanent: false },
      { source: "/canceled", destination: "/checkout", permanent: false },
      { source: "/distributors/:path*", destination: "/contact", permanent: false },
    ];
  },
};

export default config;

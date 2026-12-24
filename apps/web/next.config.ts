import type { NextConfig } from "next";

const bucket = process.env.GCS_BUCKET;

const config: NextConfig = {
  transpilePackages: ["@wedding/db", "@wedding/sms"],
  typedRoutes: true,
  // Photos from the section editor. The default is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
  images: {
    remotePatterns: bucket
      ? [{ protocol: "https", hostname: "storage.googleapis.com", pathname: `/${bucket}/**` }]
      : [],
  },
};

export default config;

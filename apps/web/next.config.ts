import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@wedding/db", "@wedding/sms"],
  typedRoutes: true,
};

export default config;

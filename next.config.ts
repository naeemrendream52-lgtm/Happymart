import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["mysql2"],
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
};
export default config;

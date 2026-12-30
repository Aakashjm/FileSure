import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: import.meta.dirname,
  },
  outputFileTracingIncludes: {
    "/": ["./data/companies.csv"],
    "/api/companies": ["./data/companies.csv"],
    "/api/companies/export": ["./data/companies.csv"],
    "/api/companies/lookup": ["./data/companies.csv"],
  },
};

export default nextConfig;

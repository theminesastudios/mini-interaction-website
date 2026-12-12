import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["mongodb"],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default config;

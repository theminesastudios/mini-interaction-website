import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["mongodb"],
  agentRules: false,
};

export default config;

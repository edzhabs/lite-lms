import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  // Keep Next.js from appending generated instructions to the project's AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;

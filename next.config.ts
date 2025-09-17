import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
    GEMINI_MAX_TOKENS: process.env.GEMINI_MAX_TOKENS,
    GEMINI_TIMEOUT_MS: process.env.GEMINI_TIMEOUT_MS,
    GEMINI_DEBUG: process.env.GEMINI_DEBUG,
    GEMINI_RATE_LIMIT: process.env.GEMINI_RATE_LIMIT,
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Upload goes through /api/upload (Route Handler), not Server Actions.
      // 1mb covers all legitimate form payloads in this ERP.
      bodySizeLimit: "1mb",
    },
  },
};

export default nextConfig;

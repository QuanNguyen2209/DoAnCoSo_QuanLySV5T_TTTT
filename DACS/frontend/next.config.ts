import type { NextConfig } from "next";

// Địa chỉ backend Express. Frontend gọi /api/... cùng origin, Next chuyển tiếp sang đây,
// nên không cần CORS và không lộ cổng 5000 ra trình duyệt.
const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;

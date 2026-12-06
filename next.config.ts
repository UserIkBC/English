import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/leer", destination: "/read", permanent: true },
      { source: "/leer/:path*", destination: "/read/:path*", permanent: true },
      { source: "/examen/simulacro/:path*", destination: "/exam/mock/:path*", permanent: true },
      { source: "/examen", destination: "/exam", permanent: true },
      { source: "/examen/:path*", destination: "/exam/:path*", permanent: true },
      { source: "/notas", destination: "/notes", permanent: true },
      { source: "/cuenta", destination: "/account", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;

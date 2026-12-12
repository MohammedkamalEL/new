import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "حقك تعرف — منصة المخالفات والرقابة المرورية",
    short_name: "حقك تعرف",
    description: "منصة المخالفات المرورية والتحصيل الإلكتروني والرقابة الشفافة",
    dir: "rtl",
    lang: "ar",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#065f46",
    background_color: "#f8fafc",
    icons: [
      { src: "/icons/icon-192.svg", sizes: "192x192", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-512.svg", sizes: "512x512", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

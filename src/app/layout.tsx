import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Cairo } from "next/font/google";
import { Footer } from "@/components/Footer";
import { DemoHelper } from "@/components/DemoHelper";
import Nav from "@/components/Nav";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "حقك تعرف",
  description: "منصة المخالفات المرورية والتحصيل والرقابة (نموذج أولي)",
  applicationName: "حقك تعرف",
  icons: {
    icon: [
      { url: "/icons/icon-192.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: "حقك تعرف", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#065f46",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} h-full antialiased`}
    >
      <body
        className="flex min-h-full flex-col bg-linear-to-b from-emerald-50/40 via-zinc-50 to-zinc-100/80 font-sans text-zinc-900"
        suppressHydrationWarning
      >
        <Nav />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
          {children}
        </main>
        <Footer />
        <PwaRegistrar />
        <Suspense fallback={null}>
          <DemoHelper />
        </Suspense>
      </body>
    </html>
  );
}

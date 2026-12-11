import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { Footer } from "@/components/Footer";
import Nav from "@/components/Nav";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "حقك تعرف",
  description: "منصة المخالفات المرورية والتحصيل والرقابة (نموذج أولي)",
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
      </body>
    </html>
  );
}

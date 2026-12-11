import Link from "next/link";
import { Suspense } from "react";
import { NavLinks, type NavItem } from "./NavLinks";

const links: NavItem[] = [
  { href: "/", label: "الرئيسية", icon: "home" },
  { href: "/officer", label: "رجل المرور", icon: "badge" },
  { href: "/citizen", label: "المواطن", icon: "user" },
  { href: "/verify", label: "التحقق من إيصال", icon: "fileCheck" },
  { href: "/admin", label: "الإدارة", icon: "chart" },
];

export default function Nav() {
  return (
    <nav className="no-print sticky top-0 z-50 border-b border-zinc-200/70 bg-white/85 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl flex-col gap-x-8 px-4 pt-3 sm:flex-row sm:items-center sm:pt-0">
        <Link href="/" className="flex items-center gap-2.5 py-1 sm:py-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-900 text-emerald-50 shadow-sm">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <span className="text-lg font-extrabold text-emerald-900">حقك تعرف</span>
        </Link>
        <div className="min-w-0 flex-1 sm:pt-2">
          <Suspense fallback={<div className="h-11" />}>
            <NavLinks items={links.slice(1)} />
          </Suspense>
        </div>
      </div>
    </nav>
  );
}

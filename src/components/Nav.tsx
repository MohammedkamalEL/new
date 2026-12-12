import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import type { SessionUser, UserRole } from "@/lib/auth-personas";
import { ActiveIdentityBar } from "./ActiveIdentityBar";
import { Icon } from "./icons";
import { NetworkStatusBadge } from "./pwa/NetworkStatusBadge";
import { NavLinks, type NavItem } from "./NavLinks";

const roleLink: Record<UserRole, NavItem> = {
  OFFICER: { href: "/officer", label: "رجل المرور", icon: "badge" },
  CITIZEN: { href: "/citizen", label: "المواطن", icon: "user" },
  ADMIN: { href: "/admin", label: "الإدارة", icon: "chart" },
};
const verifyLink: NavItem = {
  href: "/verify",
  label: "التحقق من إيصال",
  icon: "fileCheck",
};

function Shell({
  user,
  pending = false,
}: {
  user: SessionUser | null;
  pending?: boolean;
}) {
  // «التحقق من إيصال» يظهر دائماً؛ رابط الدور يظهر فقط بعد الدخول
  const items: NavItem[] = user
    ? [roleLink[user.role], verifyLink]
    : [verifyLink];
  return (
    <nav className="no-print sticky top-0 z-50 border-b border-zinc-200/70 bg-white/85 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl flex-col gap-x-6 px-4 pt-3 sm:flex-row sm:items-center sm:pt-0">
        <Link href="/" className="flex items-center gap-2.5 py-1 sm:py-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-900 text-emerald-50 shadow-sm">
            <Icon name="shieldCheck" className="size-5" />
          </span>
          <span className="text-lg font-extrabold text-emerald-900">
            حقك تعرف
          </span>
        </Link>
        <div className="min-w-0 flex-1 sm:pt-2">
          <Suspense fallback={<div className="h-11" />}>
            <NavLinks items={items} />
          </Suspense>
        </div>
        <NetworkStatusBadge />
        {user ? (
          <ActiveIdentityBar user={user} />
        ) : (
          !pending && (
            <Link
              href="/login"
              className="mb-2 inline-flex mt-2 items-center justify-center gap-2 self-start rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 sm:mb-0"
            >
              <Icon name="idCard" className="size-4" />
              تسجيل الدخول
            </Link>
          )
        )}
      </div>
    </nav>
  );
}

async function SessionNav() {
  return <Shell user={await getSession()} />;
}

export default function Nav() {
  return (
    <Suspense fallback={<Shell user={null} pending />}>
      <SessionNav />
    </Suspense>
  );
}

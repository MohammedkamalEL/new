"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

const tabs: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "اللوحة الرقابية", icon: "activity" },
  { href: "/admin/objections", label: "الاعتراضات", icon: "message" },
  { href: "/admin/audit", label: "سجل التدقيق", icon: "link" },
];

export function AdminTabs() {
  const pathname = usePathname();
  return (
    <div className="no-print mb-6 flex gap-2 overflow-x-auto pb-1">
      {tabs.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              active
                ? "bg-emerald-900 text-white shadow-sm"
                : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-emerald-50 hover:text-emerald-900"
            }`}
          >
            <Icon name={t.icon} className="size-4" />
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}

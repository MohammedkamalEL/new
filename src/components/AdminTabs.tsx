import Link from "next/link";

const tabs = [
  { href: "/admin", label: "اللوحة الرقابية" },
  { href: "/admin/objections", label: "الاعتراضات" },
  { href: "/admin/audit", label: "سجل التدقيق" },
];

export function AdminTabs() {
  return (
    <div className="mb-6 flex gap-2">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className="rounded-lg bg-white px-4 py-2 text-sm ring-1 ring-zinc-200 hover:bg-zinc-100"
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}

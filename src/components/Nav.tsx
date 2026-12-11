import Link from "next/link";

const links = [
  { href: "/", label: "الرئيسية" },
  { href: "/officer", label: "رجل المرور" },
  { href: "/citizen", label: "المواطن" },
  { href: "/verify", label: "التحقق من إيصال" },
  { href: "/admin", label: "الإدارة" },
];

export default function Nav() {
  return (
    <nav className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-emerald-800">
          حقك تعرف
        </Link>
        {links.slice(1).map((l) => (
          <Link key={l.href} href={l.href} className="text-sm text-zinc-700 hover:text-emerald-800">
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
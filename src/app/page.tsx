import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { Reveal } from "@/components/Reveal";

const roles = [
  {
    href: "/officer",
    title: "رجل المرور",
    desc: "تسجيل المخالفات — المبلغ يُحدَّد تلقائياً ولا يمكن تعديله.",
  },
  {
    href: "/citizen",
    title: "المواطن / السائق",
    desc: "استعلام، سداد تجريبي، إيصال قابل للتحقق، واعتراض.",
  },
  {
    href: "/admin",
    title: "الإدارة / الرقابة",
    desc: "لوحة إحصائيات، سجل تدقيق، كشف المشبوه، والبت في الاعتراضات.",
  },
  {
    href: "/verify",
    title: "التحقق من إيصال",
    desc: "تأكد أن الإيصال حقيقي وغير مزوّر.",
  },
];

export default function Home() {
  return (
    <>
      <PageHeader
        title="حقك تعرف"
        subtitle="دورة موحدة وشفافة: تسجيل ← سداد ← إيصال ← رقابة (بيانات تجريبية)"
      />
        {/* <Reveal className="grid gap-4 sm:grid-cols-2"> */}
      <div className="grid gap-4 sm:grid-cols-2">
          {roles.map((r) => (
            <Link
              key={r.href}
              href={r.href}
              className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-emerald-600"
            >
              <h2 className="text-lg font-semibold text-emerald-800">
                {r.title}
              </h2>
              <p className="mt-1 text-sm text-zinc-600">{r.desc}</p>
            </Link>
          ))}
      </div>
        {/* </Reveal> */}
    </>
  );
}

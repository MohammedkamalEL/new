import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { StaggerGrid } from "@/components/motion/StaggerGrid";
import { WorkflowStepper } from "@/components/WorkflowStepper";

const roles: { href: string; title: string; desc: string; icon: IconName; tone: string }[] = [
  {
    href: "/officer",
    title: "رجل المرور",
    desc: "دخول بالبطاقة العسكرية الرقمية، وتسجيل المخالفات بمبلغ يُحدَّد تلقائياً.",
    icon: "badge",
    tone: "bg-emerald-100 text-emerald-800",
  },
  {
    href: "/citizen",
    title: "المواطن / السائق",
    desc: "دخول برقم المركبة ورمز التحقق، ثم سداد تجريبي وإيصال واعتراض.",
    icon: "user",
    tone: "bg-sky-100 text-sky-800",
  },
  {
    href: "/admin",
    title: "الإدارة / الرقابة",
    desc: "دخول ببصمة الوجه: إحصائيات، سجل تدقيق، والبت في الاعتراضات.",
    icon: "chart",
    tone: "bg-indigo-100 text-indigo-800",
  },
  {
    href: "/verify",
    title: "التحقق من إيصال",
    desc: "تأكد أن الإيصال حقيقي وغير مزوّر.",
    icon: "fileCheck",
    tone: "bg-amber-100 text-amber-800",
  },
];

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl border border-emerald-900/10 bg-white/80 p-6 shadow-sm sm:p-10">
        <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <h1 className="text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-5xl">حقك تعرف</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg">
            دورة موحدة وشفافة من المخالفة إلى الرقابة: كل خطوة موثّقة في سجل لا يُعدَّل، وكل إيصال قابل للتحقق
            (بيانات تجريبية).
          </p>
          <div className="mt-8 max-w-2xl">
            <WorkflowStepper />
          </div>
        </div>
      </section>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2">
        {roles.map((r) => (
          <Link
            key={r.href}
            href={r.href}
            data-stagger-item
            className="group relative flex items-start gap-4 rounded-2xl border border-zinc-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-emerald-500/60 hover:shadow-lg hover:shadow-emerald-900/10"
          >
            <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${r.tone}`}>
              <Icon name={r.icon} className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-emerald-900">{r.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-zinc-600">{r.desc}</p>
            </div>
            <Icon
              name="arrowLeft"
              className="mt-1 size-5 shrink-0 text-zinc-400 transition duration-300 group-hover:-translate-x-1 group-hover:text-emerald-700"
            />
          </Link>
        ))}
      </StaggerGrid>
    </div>
  );
}

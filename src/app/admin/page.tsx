import { Suspense } from "react";
import { AdminTabs } from "@/components/AdminTabs";
import { Icon } from "@/components/icons";
import { KpiTile } from "@/components/KpiTile";
import { StaggerGrid } from "@/components/motion/StaggerGrid";
import { Alert, Card, Loading, PageHeader } from "@/components/ui";
import { verifyChain } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkIntegrity, detectAnomalies } from "@/lib/monitoring";

export default function AdminPage() {
  return (
    <>
      <PageHeader title="الإدارة / الرقابة" subtitle="مؤشرات التحصيل وسلامة البيانات في مكان واحد." icon="chart" />
      <AdminTabs />
      <Suspense fallback={<Loading />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  await requireRole("ADMIN");
  const [byStatus, collected, anomalies, issues, chain] = await Promise.all([
    db.violation.groupBy({ by: ["status"], _count: { _all: true } }),
    db.payment.aggregate({ _sum: { amount: true } }),
    detectAnomalies(),
    checkIntegrity(),
    verifyChain(),
  ]);

  const count = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  const total = byStatus.reduce((n, r) => n + r._count._all, 0);
  const secure = chain.ok && issues.length === 0;

  return (
    <div className="space-y-6">
      <StaggerGrid className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <KpiTile label="إجمالي المخالفات" value={total} icon="files" tone="zinc" />
        <KpiTile label="مدفوعة" value={count("PAID")} icon="checkCircle" tone="emerald" />
        <KpiTile label="غير مدفوعة" value={count("UNPAID")} icon="xCircle" tone="rose" />
        <KpiTile label="قيد الاعتراض" value={count("DISPUTED")} icon="hourglass" tone="amber" />
        <div className="col-span-2 lg:col-span-1">
          <KpiTile label="إجمالي المحصّل" value={collected._sum.amount ?? 0} format="money" icon="wallet" tone="sky" />
        </div>
      </StaggerGrid>

      {/* مركز العمليات الأمنية */}
      <section
        className={`overflow-hidden rounded-2xl border shadow-sm ${
          secure ? "border-emerald-200 bg-white" : "border-rose-300 bg-white"
        }`}
      >
        <div
          className={`flex items-center gap-4 px-5 py-5 sm:px-6 ${
            secure ? "bg-emerald-950 text-emerald-50" : "bg-rose-900 text-rose-50"
          }`}
        >
          <span className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/10">
            <Icon name={secure ? "badge" : "alert"} className="size-7" />
            <span
              className={`absolute -end-1 -top-1 size-3 animate-pulse rounded-full ring-2 ring-white/30 ${
                secure ? "bg-emerald-400" : "bg-rose-300"
              }`}
            />
          </span>
          <div>
            <h2 className="text-lg font-extrabold sm:text-xl">مركز العمليات الأمنية</h2>
            <p className={`text-sm ${secure ? "text-emerald-200" : "text-rose-200"}`}>
              {secure ? "جميع الفحوصات سليمة" : "يوجد ما يستدعي المراجعة الفورية"}
            </p>
          </div>
        </div>

        <div className="grid gap-px bg-zinc-100 sm:grid-cols-3">
          <StatusCell icon="link" label="سلسلة التدقيق" ok={chain.ok} okText="سليمة" badText={`مكسورة عند #${chain.brokenAtId}`} />
          <StatusCell
            icon="fileCheck"
            label="تطابق البيانات"
            ok={issues.length === 0}
            okText="مطابقة"
            badText={`${issues.length} فروقات`}
          />
          <StatusCell
            icon="alert"
            label="عمليات مشبوهة"
            ok={anomalies.length === 0}
            okText="لا توجد"
            badText={`${anomalies.length} تنبيه`}
            warn
          />
        </div>

        <div className="space-y-3 p-5 sm:p-6">
          {chain.ok ? (
            <Alert tone="success">سلسلة سجل التدقيق سليمة.</Alert>
          ) : (
            <Alert tone="error">سلسلة سجل التدقيق مكسورة عند السجل رقم {chain.brokenAtId} — تلاعب محتمل.</Alert>
          )}
          {issues.length === 0 ? (
            <Alert tone="success">لا توجد فروقات بين المخالفات والمدفوعات وسجل التدقيق.</Alert>
          ) : (
            <ul className="space-y-2">
              {issues.map((m, i) => (
                <li key={i}>
                  <Alert tone="error">{m}</Alert>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <Card title="كيف يحمي النظام بياناتك؟" icon="shieldCheck">
        <ul className="grid gap-4 text-sm leading-relaxed text-zinc-700 md:grid-cols-3">
          <li className="rounded-xl bg-zinc-50 p-4 ring-1 ring-zinc-200">
            <b className="flex items-center gap-1.5 text-emerald-900">
              <Icon name="link" className="size-4" />
              سلسلة تجزئة SHA-256
            </b>
            <span className="mt-1 block">كل سجل تدقيق يحمل تجزئة السجل السابق، وأي تعديل أو حذف يكسر السلسلة ويظهر فوراً.</span>
          </li>
          <li className="rounded-xl bg-zinc-50 p-4 ring-1 ring-zinc-200">
            <b className="flex items-center gap-1.5 text-emerald-900">
              <Icon name="fileCheck" className="size-4" />
              توقيع HMAC للإيصالات
            </b>
            <span className="mt-1 block">كل إيصال موقّع رقمياً بمفتاح سري، فالإيصال المزوّر أو المعدّل لا يمرّ من التحقق.</span>
          </li>
          <li className="rounded-xl bg-zinc-50 p-4 ring-1 ring-zinc-200">
            <b className="flex items-center gap-1.5 text-emerald-900">
              <Icon name="lock" className="size-4" />
              قفل مبلغ الغرامة
            </b>
            <span className="mt-1 block">المبلغ يُجلب من جدول الرسوم وقت التسجيل ويُقفل داخل المخالفة، ولا يقبله النظام من المتصفح.</span>
          </li>
        </ul>
      </Card>

      <Card title="تنبيهات العمليات المشبوهة" icon="alert">
        {anomalies.length === 0 ? (
          <p className="text-sm text-zinc-500">لا توجد تنبيهات حالياً.</p>
        ) : (
          <ul className="space-y-3">
            {anomalies.map((a, i) => (
              <li key={i}>
                <Alert tone="warn">
                  <b>{a.title}</b> — {a.detail}
                </Alert>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function StatusCell({
  icon,
  label,
  ok,
  okText,
  badText,
  warn = false,
}: {
  icon: "link" | "fileCheck" | "alert";
  label: string;
  ok: boolean;
  okText: string;
  badText: string;
  warn?: boolean;
}) {
  const bad = warn ? "text-amber-700" : "text-rose-700";
  return (
    <div className="flex items-center gap-3 bg-white px-5 py-4">
      <Icon name={icon} className={`size-5 ${ok ? "text-emerald-600" : bad}`} />
      <div>
        <p className="text-xs text-zinc-500">{label}</p>
        <p className={`font-bold ${ok ? "text-emerald-800" : bad}`}>{ok ? okText : badText}</p>
      </div>
    </div>
  );
}

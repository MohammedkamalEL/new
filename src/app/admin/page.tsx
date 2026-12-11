import { Suspense } from "react";
import { AdminTabs } from "@/components/AdminTabs";
import { Alert, Card, Loading, PageHeader } from "@/components/ui";
import { verifyChain } from "@/lib/audit";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { checkIntegrity, detectAnomalies } from "@/lib/monitoring";

export default function AdminPage() {
  return (
    <>
      <PageHeader title="الإدارة / الرقابة" />
      <AdminTabs />
      <Suspense fallback={<Loading />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  const [byStatus, collected, anomalies, issues, chain] = await Promise.all([
    db.violation.groupBy({ by: ["status"], _count: { _all: true } }),
    db.payment.aggregate({ _sum: { amount: true } }),
    detectAnomalies(),
    checkIntegrity(),
    verifyChain(),
  ]);

  const count = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  const total = byStatus.reduce((n, r) => n + r._count._all, 0);

  const tiles = [
    { label: "إجمالي المخالفات", value: total },
    { label: "مدفوعة", value: count("PAID") },
    { label: "غير مدفوعة", value: count("UNPAID") },
    { label: "قيد الاعتراض", value: count("DISPUTED") },
    { label: "إجمالي المحصّل", value: formatMoney(collected._sum.amount ?? 0) },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-sm text-zinc-500">{t.label}</p>
            <p className="mt-1 text-2xl font-bold">{t.value}</p>
          </div>
        ))}
      </div>

      <Card title="تنبيهات العمليات المشبوهة">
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

      <Card title="فحص سلامة البيانات">
        {chain.ok ? (
          <Alert tone="success">سلسلة سجل التدقيق سليمة.</Alert>
        ) : (
          <Alert tone="error">سلسلة سجل التدقيق مكسورة عند السجل رقم {chain.brokenAtId} — تلاعب محتمل.</Alert>
        )}
        <div className="mt-3">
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
      </Card>
    </div>
  );
}

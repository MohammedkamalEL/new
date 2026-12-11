import { Suspense } from "react";
import { AdminTabs } from "@/components/AdminTabs";
import { Alert, Loading, PageHeader } from "@/components/ui";
import { actionLabels, verifyChain } from "@/lib/audit";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default function AuditPage() {
  return (
    <>
      <PageHeader title="الإدارة — سجل التدقيق" subtitle="سجل للإضافة فقط: لا تعديل ولا حذف." />
      <AdminTabs />
      <Suspense fallback={<Loading />}>
        <Log />
      </Suspense>
    </>
  );
}

async function Log() {
  const [logs, chain] = await Promise.all([
    db.auditLog.findMany({ orderBy: { id: "desc" }, take: 200 }),
    verifyChain(),
  ]);

  return (
    <div className="space-y-4">
      {chain.ok ? (
        <Alert tone="success">سلسلة التجزئة سليمة.</Alert>
      ) : (
        <Alert tone="error">السلسلة مكسورة عند السجل رقم {chain.brokenAtId}.</Alert>
      )}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-zinc-600">
            <tr>
              {["#", "الوقت", "الحدث", "المرجع", "المنفذ", "التفاصيل"].map((h) => (
                <th key={h} className="px-4 py-3 text-start font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3">{l.id}</td>
                <td className="px-4 py-3 text-zinc-500">{formatDate(l.createdAt)}</td>
                <td className="px-4 py-3">{actionLabels[l.action] ?? l.action}</td>
                <td className="px-4 py-3 font-medium">{l.refId}</td>
                <td className="px-4 py-3">{l.actor}</td>
                <td className="max-w-xs truncate px-4 py-3 text-zinc-500" dir="ltr" title={l.details}>
                  {l.details}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

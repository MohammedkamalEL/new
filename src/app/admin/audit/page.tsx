import { Suspense } from "react";
import { AdminTabs } from "@/components/AdminTabs";
import { AuditTimeline } from "@/components/admin/AuditTimeline";
import { Alert, Loading, PageHeader } from "@/components/ui";
import { actionLabels, verifyChain } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default function AuditPage() {
  return (
    <>
      <PageHeader title="الإدارة — سجل التدقيق" subtitle="سجل للإضافة فقط: لا تعديل ولا حذف." icon="link" />
      <AdminTabs />
      <Suspense fallback={<Loading />}>
        <Log />
      </Suspense>
    </>
  );
}

function prettyJson(raw: string) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

async function Log() {
  await requireRole("ADMIN");
  const [logs, chain] = await Promise.all([
    db.auditLog.findMany({ orderBy: { id: "desc" }, take: 200 }),
    verifyChain(),
  ]);

  return (
    <div className="space-y-5">
      {chain.ok ? (
        <Alert tone="success">سلسلة التجزئة سليمة.</Alert>
      ) : (
        <Alert tone="error">السلسلة مكسورة عند السجل رقم {chain.brokenAtId}.</Alert>
      )}

      <AuditTimeline
        brokenAtId={chain.ok ? undefined : chain.brokenAtId}
        rows={logs.map((l) => ({
          id: l.id,
          action: l.action,
          label: actionLabels[l.action] ?? l.action,
          refId: l.refId,
          actor: l.actor,
          when: formatDate(l.createdAt),
          prevHash: l.prevHash,
          hash: l.hash,
          details: prettyJson(l.details),
        }))}
      />
    </div>
  );
}

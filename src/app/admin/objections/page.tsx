import { Suspense } from "react";
import { resolveObjection } from "@/actions/admin";
import { AdminTabs } from "@/components/AdminTabs";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { Card, Loading, PageHeader, inputClass } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate, formatMoney, formatRef } from "@/lib/format";

export default function ObjectionsPage() {
  return (
    <>
      <PageHeader title="الإدارة — الاعتراضات" />
      <AdminTabs />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const items = await db.objection.findMany({
    orderBy: { id: "desc" },
    include: { violation: { include: { fineType: true } } },
  });
  if (!items.length) return <p className="text-zinc-500">لا توجد اعتراضات.</p>;

  items.sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING"));

  return (
    <div className="space-y-4">
      {items.map((o) => (
        <Card key={o.id}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">
              {formatRef(o.violationId)} — {o.violation.fineType.nameAr} ({formatMoney(o.violation.amount)})
            </h2>
            <StatusBadge status={o.status} />
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            المركبة {o.violation.plate} · {formatDate(o.createdAt)}
          </p>
          <p className="mt-3 text-sm">{o.reason}</p>

          {o.status === "PENDING" ? (
            <form action={resolveObjection} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={o.id} />
              <textarea name="reply" required rows={2} placeholder="ملاحظة الإدارة" className={inputClass} />
              <div className="flex gap-2">
                <SubmitButton name="decision" value="ACCEPTED">
                  قبول (إلغاء المخالفة)
                </SubmitButton>
                <SubmitButton name="decision" value="REJECTED" variant="danger">
                  رفض
                </SubmitButton>
              </div>
            </form>
          ) : (
            <p className="mt-3 rounded-lg bg-zinc-50 p-3 text-sm">
              <b>رد الإدارة:</b> {o.adminReply}
            </p>
          )}
        </Card>
      ))}
    </div>
  );
}

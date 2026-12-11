import { Suspense } from "react";
import { resolveObjection } from "@/actions/admin";
import { AdminTabs } from "@/components/AdminTabs";
import { StaggerGrid } from "@/components/motion/StaggerGrid";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { EmptyState, Loading, PageHeader, inputClass } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatMoney, formatRef } from "@/lib/format";

export default function ObjectionsPage() {
  return (
    <>
      <PageHeader title="الإدارة — الاعتراضات" subtitle="الاعتراضات المعلّقة تظهر أولاً." icon="message" />
      <AdminTabs />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  await requireRole("ADMIN");
  const items = await db.objection.findMany({
    orderBy: { id: "desc" },
    include: { violation: { include: { fineType: true } } },
  });
  if (!items.length) return <EmptyState>لا توجد اعتراضات.</EmptyState>;

  // الاعتراضات المعلّقة أولاً
  items.sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING"));

  return (
    <StaggerGrid className="space-y-4">
      {items.map((o) => {
        const pending = o.status === "PENDING";
        return (
          <section
            key={o.id}
            data-stagger-item
            className={`rounded-2xl border bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 ${
              pending ? "border-s-4 border-amber-500 border-y-zinc-200 border-e-zinc-200" : "border-zinc-200/80"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-bold">
                <span className="tabular-nums">{formatRef(o.violationId)}</span> — {o.violation.fineType.nameAr}{" "}
                <span className="tabular-nums text-zinc-500">({formatMoney(o.violation.amount)})</span>
              </h2>
              <StatusBadge status={o.status} />
            </div>
            <p className="mt-1 text-xs text-zinc-500 tabular-nums">
              المركبة {o.violation.plate} · {formatDate(o.createdAt)}
            </p>
            <p className="mt-3 text-sm leading-relaxed">{o.reason}</p>

            {pending ? (
              <form action={resolveObjection} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={o.id} />
                <textarea name="reply" required rows={2} placeholder="ملاحظة الإدارة" className={inputClass} />
                <div className="flex flex-wrap gap-2">
                  <SubmitButton name="decision" value="ACCEPTED">
                    قبول (إلغاء المخالفة)
                  </SubmitButton>
                  <SubmitButton name="decision" value="REJECTED" variant="danger">
                    رفض
                  </SubmitButton>
                </div>
              </form>
            ) : (
              <p className="mt-3 rounded-xl bg-zinc-50 p-3 text-sm leading-relaxed">
                <b>رد الإدارة:</b> {o.adminReply}
              </p>
            )}
          </section>
        );
      })}
    </StaggerGrid>
  );
}

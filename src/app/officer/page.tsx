import { Suspense } from "react";
import { createViolation } from "@/actions/officer";
import { CreatedNotice } from "@/components/CreatedNotice";
import { OfflineDraftManager } from "@/components/officer/OfflineDraftManager";
import { ViolationTable } from "@/components/ViolationTable";
import { Alert, EmptyState, Loading, PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { first, type SearchParams } from "@/lib/format";

export default function OfficerPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="رجل المرور — تسجيل مخالفة" subtitle="سجّل المخالفة وسيُقفل المبلغ تلقائياً من جدول الرسوم." icon="badge" />
      <Suspense fallback={<Loading />}>
        <OfficerContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OfficerContent({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("OFFICER");
  const sp = await searchParams;
  const [fineTypes, recent] = await Promise.all([
    db.fineType.findMany({ orderBy: { id: "asc" } }),
    db.violation.findMany({ orderBy: { id: "desc" }, take: 10, include: { fineType: true } }),
  ]);
  const created = first(sp.created);

  return (
    <div className="space-y-6">
      {created && <CreatedNotice refCode={created} />}
      {first(sp.error) && <Alert tone="error">أكمل جميع الحقول بشكل صحيح.</Alert>}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          <OfflineDraftManager
            fines={fineTypes.map((f) => ({ id: f.id, nameAr: f.nameAr, amount: f.amount }))}
            officerLabel={`${user.name} (${user.badgeOrPlate})`}
            action={createViolation}
          />
        </div>

        <section className="lg:col-span-7">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
            <span className="h-5 w-1 rounded-full bg-emerald-600" />
            آخر المخالفات المسجلة
          </h2>
          {recent.length ? <ViolationTable rows={recent} compact /> : <EmptyState>لا توجد مخالفات بعد.</EmptyState>}
        </section>
      </div>
    </div>
  );
}

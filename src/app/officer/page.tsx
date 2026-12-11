import { Suspense } from "react";
import { createViolation } from "@/actions/officer";
import { CreatedNotice } from "@/components/CreatedNotice";
import { FineSelect } from "@/components/FineSelect";
import { SubmitButton } from "@/components/SubmitButton";
import { ViolationTable } from "@/components/ViolationTable";
import { Alert, Card, EmptyState, Field, Loading, PageHeader, inputClass } from "@/components/ui";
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
          <Card title="مخالفة جديدة" icon="plus">
            <form action={createViolation} className="space-y-4">
              <Field label="رقم المركبة">
                <input name="plate" required placeholder="مثال: خ 1234" className={inputClass} />
              </Field>
              <FineSelect fines={fineTypes.map((f) => ({ id: f.id, nameAr: f.nameAr, amount: f.amount }))} />
              <Field label="اسم / رقم الضابط">
                <input name="officer" required placeholder="مثال: ضابط 1001" className={inputClass} />
              </Field>
              <p className="text-sm leading-relaxed text-zinc-500">
                المبلغ يُجلب تلقائياً من جدول الرسوم ولا يمكن تعديله، والتاريخ والوقت يُسجَّلان تلقائياً.
              </p>
              <SubmitButton className="w-full">تسجيل المخالفة</SubmitButton>
            </form>
          </Card>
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

import { Suspense } from "react";
import { createViolation } from "@/actions/officer";
import { SubmitButton } from "@/components/SubmitButton";
import { ViolationTable } from "@/components/ViolationTable";
import { Alert, Card, Field, Loading, PageHeader, inputClass } from "@/components/ui";
import { db } from "@/lib/db";
import { first, formatMoney, type SearchParams } from "@/lib/format";

export default function OfficerPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="رجل المرور — تسجيل مخالفة" />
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
      {created && <Alert tone="success">تم تسجيل المخالفة بنجاح. الرقم المرجعي: <b>{created}</b></Alert>}
      {first(sp.error) && <Alert tone="error">أكمل جميع الحقول بشكل صحيح.</Alert>}

      <Card title="مخالفة جديدة">
        <form action={createViolation} className="space-y-4">
          <Field label="رقم المركبة">
            <input name="plate" required placeholder="مثال: خ 1234" className={inputClass} />
          </Field>
          <Field label="نوع المخالفة">
            <select name="fineTypeId" required className={inputClass}>
              {fineTypes.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nameAr} — {formatMoney(f.amount)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="اسم / رقم الضابط">
            <input name="officer" required placeholder="مثال: ضابط 1001" className={inputClass} />
          </Field>
          <p className="text-sm text-zinc-500">
            المبلغ يُجلب تلقائياً من جدول الرسوم ولا يمكن تعديله، والتاريخ والوقت يُسجَّلان تلقائياً.
          </p>
          <SubmitButton>تسجيل المخالفة</SubmitButton>
        </form>
      </Card>

      <section>
        <h2 className="mb-3 text-lg font-semibold">آخر المخالفات المسجلة</h2>
        {recent.length ? <ViolationTable rows={recent} /> : <p className="text-zinc-500">لا توجد مخالفات بعد.</p>}
      </section>
    </div>
  );
}

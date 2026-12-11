import { Suspense } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { ViolationTable } from "@/components/ViolationTable";
import { Alert, Card, Loading, PageHeader, inputClass } from "@/components/ui";
import { db } from "@/lib/db";
import { first, normalizePlate, parseRef, type SearchParams } from "@/lib/format";

export default function CitizenPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="المواطن — الاستعلام عن مخالفة" subtitle="ابحث برقم المرجع (TRF-1001) أو برقم المركبة." />
      <div className="space-y-6">
        <Card>
          <form action="/citizen" className="flex gap-2">
            <input name="q" required placeholder="TRF-1001 أو خ 1234" className={inputClass} />
            <SubmitButton>بحث</SubmitButton>
          </form>
        </Card>
        <Suspense fallback={<Loading />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const q = first((await searchParams).q)?.trim();
  if (!q) return null;

  const id = parseRef(q);
  const rows = await db.violation.findMany({
    where: id ? { id } : { plate: normalizePlate(q) },
    orderBy: { id: "desc" },
    include: { fineType: true },
  });

  if (!rows.length) return <Alert tone="warn">لا توجد مخالفات مطابقة للبحث.</Alert>;
  return <ViolationTable rows={rows} />;
}

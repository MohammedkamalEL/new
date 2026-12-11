import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";
import { ViolationTable } from "@/components/ViolationTable";
import { Alert, Loading, inputClass } from "@/components/ui";
import { db } from "@/lib/db";
import { first, normalizePlate, parseRef, type SearchParams } from "@/lib/format";

const examples = ["TRF-1001", "خ 1234"];

export default function CitizenPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-emerald-900/10 bg-white/80 p-6 text-center shadow-sm sm:p-10">
        <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-2xl">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-900 text-emerald-50">
            <Icon name="search" className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-emerald-950 sm:text-4xl">المواطن — الاستعلام عن مخالفة</h1>
          <p className="mt-2 text-zinc-600">ابحث برقم المرجع (TRF-1001) أو برقم المركبة.</p>

          <form action="/citizen" className="mt-6 flex flex-col gap-2 sm:flex-row">
            <input
              name="q"
              required
              placeholder="TRF-1001 أو خ 1234"
              className={`${inputClass} py-3 text-base sm:flex-1`}
            />
            <SubmitButton className="sm:px-8">بحث</SubmitButton>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
            <span className="text-zinc-500">جرّب:</span>
            {examples.map((e) => (
              <Link
                key={e}
                href={`/citizen?q=${encodeURIComponent(e)}`}
                className="rounded-full bg-emerald-50 px-3 py-1 font-semibold tabular-nums text-emerald-900 ring-1 ring-emerald-200 transition hover:bg-emerald-100"
              >
                {e}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Suspense fallback={<Loading />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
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

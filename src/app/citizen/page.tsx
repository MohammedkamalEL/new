import Link from "next/link";
import { Suspense } from "react";
import { SUDAPASS_QR_PAYLOAD, methodLabels } from "@/lib/auth-personas";
import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";
import { SudaPassIdentityCard } from "@/components/SudaPassIdentityCard";
import { SudaPassPanel } from "@/components/SudaPassPanel";
import { ViolationTable } from "@/components/ViolationTable";
import { Alert, Loading, inputClass } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { first, normalizePlate, parseRef, type SearchParams } from "@/lib/format";
import { qrSvg } from "@/lib/receipt";

const examples = ["TRF-1001", "TRF-1002"];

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
          <p className="mt-2 text-zinc-600">مخالفات مركبتك تظهر تلقائياً، ويمكنك البحث برقم المرجع.</p>

          <form action="/citizen" className="mt-6 flex flex-col gap-2 sm:flex-row">
            <input
              name="q"
              placeholder="TRF-1001"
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

      <Suspense fallback={null}>
        <SudaPassSection />
      </Suspense>

      <Suspense fallback={<Loading />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** متصل عبر SudaPass: شريط الهوية. غير ذلك: بطاقة «أو ادخل سريعاً» بجانب البحث (إضافة اختيارية) */
async function SudaPassSection() {
  const user = await requireRole("CITIZEN");
  if (user.verifiedMethod === "SUDAPASS") return <SudaPassIdentityCard user={user} />;

  const qr = await qrSvg(SUDAPASS_QR_PAYLOAD);
  return (
    <section aria-label="الدخول عبر SudaPass" className="rounded-2xl border border-sky-200 bg-white/90 p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-bold text-sky-950">أو ادخل سريعاً عبر SudaPass</h2>
      <p className="mb-4 mt-1 text-xs text-zinc-500">البحث اليدوي أعلاه يبقى متاحاً دائماً. الدخول عبر SudaPass يبدّل جلستك الحالية بحساب تجريبي.</p>
      <SudaPassPanel qrSvg={qr} next="/citizen" />
    </section>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("CITIZEN");
  const q = first((await searchParams).q)?.trim();

  // المواطن يرى مخالفات مركبته فقط؛ البحث يقتصر عليها
  const id = q ? parseRef(q) : null;
  const ownPlate = user.badgeOrPlate;
  if (q && !id && normalizePlate(q) !== ownPlate) {
    return <Alert tone="warn">لا يمكنك الاستعلام إلا عن مخالفات مركبتك ({ownPlate}).</Alert>;
  }
  const rows = await db.violation.findMany({
    where: id ? { id, plate: ownPlate } : { plate: ownPlate },
    orderBy: { id: "desc" },
    include: { fineType: true },
  });

  if (!rows.length) return <Alert tone="warn">{q ? "لا توجد مخالفات مطابقة للبحث." : `لا توجد مخالفات مسجلة على المركبة ${ownPlate}.`}</Alert>;
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <span className="h-5 w-1 rounded-full bg-emerald-600" />
        {q ? "نتائج البحث" : `مخالفات مركبتك ${ownPlate}`}
        <span className="text-xs font-normal text-zinc-500">· موثّق بـ {methodLabels[user.verifiedMethod]}</span>
      </h2>
      <ViolationTable rows={rows} />
    </section>
  );
}

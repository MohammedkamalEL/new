import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Icon } from "@/components/icons";
import { PrintButton } from "@/components/PrintButton";
import { Alert, DetailItem, Loading } from "@/components/ui";
import { db } from "@/lib/db";
import { first, formatDate, formatMoney, formatRef, type SearchParams } from "@/lib/format";
import { qrSvg, verifyUrl } from "@/lib/receipt";

export default function ReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ no: string }>;
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <Receipt params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Receipt({
  params,
  searchParams,
}: {
  params: Promise<{ no: string }>;
  searchParams: SearchParams;
}) {
  const [{ no }, sp] = await Promise.all([params, searchParams]);
  const payment = await db.payment.findUnique({
    where: { receiptNo: decodeURIComponent(no).toUpperCase() },
    include: { violation: { include: { fineType: true } } },
  });
  if (!payment) notFound();

  const svg = await qrSvg(verifyUrl(payment.receiptNo));
  const v = payment.violation;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {first(sp.dup) && (
        <div className="no-print">
          <Alert tone="info">
            تم التعرف على عملية السداد السابقة — هذا هو إيصالك نفسه ولم يُخصم أي مبلغ إضافي.
          </Alert>
        </div>
      )}

      {/* وثيقة مالية رسمية */}
      <article className="print-area rounded-3xl border-2 border-emerald-900/80 bg-white p-2 shadow-lg print:shadow-none">
        <div className="security-frame rounded-2xl border border-emerald-900/20 p-5 sm:p-8">
          <header className="flex items-start justify-between gap-4 border-b border-dashed border-zinc-300 pb-5">
            <div>
              <p className="text-xs font-semibold text-emerald-800">حقك تعرف · وثيقة مالية إلكترونية</p>
              <h1 className="mt-1 text-2xl font-extrabold text-emerald-950 sm:text-3xl">إيصال سداد</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="text-sm tabular-nums text-zinc-500">{payment.receiptNo}</p>
                <span className="no-print">
                  <CopyButton text={payment.receiptNo} label="نسخ رقم الإيصال" />
                </span>
              </div>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-bold text-emerald-800">
              <Icon name="checkCircle" className="size-4" />
              مدفوع
            </span>
          </header>

          <div className="mt-6 flex flex-col items-center gap-8 sm:flex-row sm:items-start">
            <dl className="grid w-full flex-1 grid-cols-2 gap-5 text-sm">
              <DetailItem label="رقم الإيصال" value={payment.receiptNo} numeric />
              <DetailItem label="مرجع المخالفة" value={formatRef(v.id)} numeric />
              <DetailItem label="المركبة" value={v.plate} numeric />
              <DetailItem label="نوع المخالفة" value={v.fineType.nameAr} />
              <DetailItem label="وقت الدفع" value={formatDate(payment.paidAt)} numeric className="col-span-2" />
              <div className="col-span-2 rounded-xl bg-emerald-950 px-4 py-3 text-emerald-50">
                <dt className="text-xs text-emerald-200">المبلغ المسدد</dt>
                <dd className="mt-1 text-3xl font-extrabold tabular-nums">{formatMoney(payment.amount)}</dd>
              </div>
            </dl>

            {/* إطار المسح الضوئي */}
            <div className="shrink-0 text-center">
              <div className="relative rounded-2xl bg-white p-4">
                <span className="absolute start-0 top-0 size-5 rounded-ss-xl border-s-4 border-t-4 border-emerald-700" />
                <span className="absolute end-0 top-0 size-5 rounded-se-xl border-e-4 border-t-4 border-emerald-700" />
                <span className="absolute bottom-0 start-0 size-5 rounded-es-xl border-b-4 border-s-4 border-emerald-700" />
                <span className="absolute bottom-0 end-0 size-5 rounded-ee-xl border-b-4 border-e-4 border-emerald-700" />
                <div dangerouslySetInnerHTML={{ __html: svg }} />
              </div>
              <p className="mt-2 text-xs text-zinc-500">امسح الرمز للتحقق</p>
            </div>
          </div>
        </div>
      </article>

      <div className="no-print flex flex-wrap items-center gap-3">
        <PrintButton />
        <Link
          href={`/verify?receipt=${payment.receiptNo}`}
          className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 ring-1 ring-emerald-300 transition-colors hover:bg-emerald-50"
        >
          <Icon name="fileCheck" className="size-4" />
          التحقق من صحة هذا الإيصال
        </Link>
      </div>
    </div>
  );
}

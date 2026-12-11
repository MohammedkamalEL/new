import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert, Card, Loading, PageHeader } from "@/components/ui";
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
    <div className="space-y-6">
      <PageHeader title="إيصال سداد" />
      {first(sp.dup) && (
        <Alert tone="info">
          تم التعرف على عملية السداد السابقة — هذا هو إيصالك نفسه ولم يُخصم أي مبلغ إضافي.
        </Alert>
      )}

      <Card>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <dl className="grid flex-1 grid-cols-2 gap-4 text-sm">
            <Item label="رقم الإيصال" value={payment.receiptNo} />
            <Item label="مرجع المخالفة" value={formatRef(v.id)} />
            <Item label="المركبة" value={v.plate} />
            <Item label="نوع المخالفة" value={v.fineType.nameAr} />
            <Item label="المبلغ المسدد" value={formatMoney(payment.amount)} />
            <Item label="وقت الدفع" value={formatDate(payment.paidAt)} />
          </dl>
          <div className="text-center">
            <div className="rounded-lg border border-zinc-200 p-2" dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="mt-2 text-xs text-zinc-500">امسح الرمز للتحقق</p>
          </div>
        </div>
      </Card>

      <Link href={`/verify?receipt=${payment.receiptNo}`} className="text-emerald-800 underline">
        التحقق من صحة هذا الإيصال
      </Link>
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-zinc-500">{label}</dt>
      <dd className="mt-1 font-medium">{value}</dd>
    </div>
  );
}

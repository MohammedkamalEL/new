import Link from "next/link";
import { Suspense } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Icon } from "@/components/icons";
import { ReceiptStamp } from "@/components/motion/ReceiptStamp";
import { SubmitButton } from "@/components/SubmitButton";
import { Alert, Card, DetailItem, Loading, PageHeader, inputClass } from "@/components/ui";
import { db } from "@/lib/db";
import { first, formatDate, formatMoney, formatRef, type SearchParams } from "@/lib/format";
import { signReceipt } from "@/lib/receipt";

export default function VerifyPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="التحقق من إيصال" subtitle="أدخل رقم الإيصال أو امسح رمز QR الموجود عليه." icon="fileCheck" />
      <div className="space-y-6">
        <Card>
          <form action="/verify" className="flex flex-col gap-2 sm:flex-row">
            <input name="receipt" required placeholder="RCP-XXXXXXXX" dir="ltr" className={`${inputClass} text-start tabular-nums sm:flex-1`} />
            <SubmitButton>تحقق</SubmitButton>
          </form>
        </Card>
        <Suspense fallback={<Loading />}>
          <Result searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Result({ searchParams }: { searchParams: SearchParams }) {
  const no = first((await searchParams).receipt)?.trim().toUpperCase();
  if (!no) return null;

  const p = await db.payment.findUnique({
    where: { receiptNo: no },
    include: { violation: { include: { fineType: true } } },
  });

  if (!p) return <Alert tone="error">هذا الإيصال غير موجود في النظام — قد يكون مزوّراً.</Alert>;

  const ref = formatRef(p.violationId);
  const expected = signReceipt({ receiptNo: p.receiptNo, ref, amount: p.violation.amount, paidAt: p.paidAt });
  const valid = p.amount === p.violation.amount && p.signature === expected;

  if (!valid) {
    return <Alert tone="error">الإيصال موجود لكن بياناته لا تطابق التوقيع الرقمي — تلاعب محتمل.</Alert>;
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
      <div className="flex flex-col items-center gap-2 bg-emerald-50 px-5 py-8 text-center">
        <ReceiptStamp size={104} />
        <h2 className="text-xl font-extrabold text-emerald-950">شهادة صحة الإيصال</h2>
        <p className="text-sm text-emerald-800">الإيصال أصلي والتوقيع الرقمي مطابق.</p>
      </div>
      <div className="p-5 sm:p-6">
        <dl className="grid grid-cols-2 gap-5 text-sm">
          <DetailItem label="رقم الإيصال" value={p.receiptNo} numeric />
          <DetailItem label="مرجع المخالفة" value={ref} numeric />
          <DetailItem label="المركبة" value={p.violation.plate} numeric />
          <DetailItem label="المبلغ" value={formatMoney(p.amount)} numeric />
          <DetailItem label="وقت الدفع" value={formatDate(p.paidAt)} numeric className="col-span-2" />
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl bg-zinc-950 px-4 py-3 text-zinc-100">
          <span className="flex items-center gap-1.5 rounded-md bg-emerald-500/15 px-2 py-1 text-xs font-bold text-emerald-300">
            <Icon name="lock" className="size-3.5" />
            HMAC-SHA256
          </span>
          <code dir="ltr" className="min-w-0 break-all text-xs tabular-nums text-zinc-300">
            {p.signature.slice(0, 16)}…
          </code>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Link
            href={`/receipt/${p.receiptNo}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:underline"
          >
            عرض الإيصال
            <Icon name="arrowLeft" className="size-4" />
          </Link>
          <CopyButton text={p.receiptNo} label="نسخ رقم الإيصال" />
        </div>
      </div>
    </section>
  );
}

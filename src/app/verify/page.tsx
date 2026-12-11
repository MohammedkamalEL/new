import { Suspense } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { Alert, Card, Loading, PageHeader, inputClass } from "@/components/ui";
import { db } from "@/lib/db";
import { first, formatDate, formatMoney, formatRef, type SearchParams } from "@/lib/format";
import { signReceipt } from "@/lib/receipt";

export default function VerifyPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="التحقق من إيصال" subtitle="أدخل رقم الإيصال أو امسح رمز QR الموجود عليه." />
      <div className="space-y-6">
        <Card>
          <form action="/verify" className="flex gap-2">
            <input name="receipt" required placeholder="RCP-XXXXXXXX" className={inputClass} />
            <SubmitButton>تحقق</SubmitButton>
          </form>
        </Card>
        <Suspense fallback={<Loading />}>
          <Result searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Result({ searchParams }: { searchParams: SearchParams }) {
  const no = first((await searchParams).receipt)?.trim().toUpperCase();
  if (!no) return null;

  const p = await db.payment.findUnique({
    where: { receiptNo: no },
    include: { violation: { include: { fineType: true } } },
  });

  if (!p) return <Alert tone="error">❌ هذا الإيصال غير موجود في النظام — قد يكون مزوّراً.</Alert>;

  const ref = formatRef(p.violationId);
  const expected = signReceipt({ receiptNo: p.receiptNo, ref, amount: p.violation.amount, paidAt: p.paidAt });
  const valid = p.amount === p.violation.amount && p.signature === expected;

  if (!valid) {
    return <Alert tone="error"> الإيصال موجود لكن بياناته لا تطابق التوقيع الرقمي — تلاعب محتمل.</Alert>;
  }

  return (
    <Card title="✅ شهادة صحة الإيصال">
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <Item label="رقم الإيصال" value={p.receiptNo} />
        <Item label="مرجع المخالفة" value={ref} />
        <Item label="المركبة" value={p.violation.plate} />
        <Item label="المبلغ" value={formatMoney(p.amount)} />
        <Item label="وقت الدفع" value={formatDate(p.paidAt)} />
        <Item label="التوقيع" value={`${p.signature.slice(0, 16)}…`} />
      </dl>
    </Card>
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

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { payViolation, submitObjection } from "@/actions/citizen";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { Alert, Card, Loading, PageHeader, inputClass } from "@/components/ui";
import { db } from "@/lib/db";
import { first, formatDate, formatMoney, formatRef, parseRef, type SearchParams } from "@/lib/format";

const errors: Record<string, string> = {
  network:
    "انقطع الاتصال قبل وصول تأكيد السداد. إن كان المبلغ قد خُصم فلن يُخصم مرة ثانية — اضغط «إعادة المحاولة» وسيعيد النظام إيصالك نفسه.",
  blocked: "لا يمكن تنفيذ هذه العملية على المخالفة بحالتها الحالية.",
  notfound: "المخالفة غير موجودة.",
  short: "اكتب سبب الاعتراض (10 أحرف على الأقل).",
};

export default function ViolationPage({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <Details params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Details({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: SearchParams;
}) {
  const [{ ref }, sp] = await Promise.all([params, searchParams]);
  const id = parseRef(decodeURIComponent(ref));
  if (!id) notFound();

  const v = await db.violation.findUnique({
    where: { id },
    include: { fineType: true, payment: true, objections: { orderBy: { id: "desc" } } },
  });
  if (!v) notFound();

  const code = formatRef(v.id);
  const error = first(sp.error);

  return (
    <div className="space-y-6">
      <PageHeader title={`مخالفة ${code}`} />

      {error && <Alert tone={error === "network" ? "warn" : "error"}>{errors[error] ?? "حدث خطأ."}</Alert>}
      {first(sp.objected) && <Alert tone="success">تم استلام اعتراضك وهو الآن قيد المراجعة.</Alert>}

      <Card>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <Item label="المركبة" value={v.plate} />
          <Item label="سبب المخالفة" value={v.fineType.nameAr} />
          <Item label="القيمة المعتمدة" value={formatMoney(v.amount)} />
          <Item label="وقت التسجيل" value={formatDate(v.occurredAt)} />
          <Item label="الجهة / الضابط" value={v.officer} />
          <div>
            <dt className="text-zinc-500">الحالة</dt>
            <dd className="mt-1">
              <StatusBadge status={v.status} />
            </dd>
          </div>
        </dl>
      </Card>

      {v.payment && (
        <Alert tone="success">
          تم السداد. رقم الإيصال: <b>{v.payment.receiptNo}</b> —{" "}
          <Link href={`/receipt/${v.payment.receiptNo}`} className="underline">
            عرض الإيصال
          </Link>
        </Alert>
      )}

      {error === "network" && (
        <Card title="إعادة المحاولة">
          <form action={payViolation}>
            <input type="hidden" name="ref" value={code} />
            <SubmitButton>إعادة المحاولة</SubmitButton>
          </form>
        </Card>
      )}

      {v.status === "UNPAID" && (
        <>
          <Card title="السداد الإلكتروني (تجريبي)">
            <form action={payViolation} className="space-y-4">
              <input type="hidden" name="ref" value={code} />
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input type="checkbox" name="simulateDrop" />
                محاكاة انقطاع الشبكة بعد الدفع (لإثبات منع التكرار)
              </label>
              <SubmitButton>ادفع {formatMoney(v.amount)}</SubmitButton>
            </form>
          </Card>

          <Card title="تقديم اعتراض">
            <form action={submitObjection} className="space-y-4">
              <input type="hidden" name="ref" value={code} />
              <textarea
                name="reason"
                required
                minLength={10}
                rows={3}
                placeholder="اشرح سبب الاعتراض"
                className={inputClass}
              />
              <SubmitButton variant="secondary">إرسال الاعتراض</SubmitButton>
            </form>
          </Card>
        </>
      )}

      {v.objections.length > 0 && (
        <Card title="الاعتراضات">
          <ul className="space-y-4">
            {v.objections.map((o) => (
              <li key={o.id} className="space-y-1 border-b border-zinc-100 pb-4 last:border-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500">{formatDate(o.createdAt)}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="text-sm">{o.reason}</p>
                {o.adminReply && (
                  <p className="rounded-lg bg-zinc-50 p-3 text-sm">
                    <b>رد الإدارة:</b> {o.adminReply}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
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

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { payViolation, submitObjection } from "@/actions/citizen";
import { runConcurrentPaymentTest } from "@/actions/payment-lab";
import { CopyButton } from "@/components/CopyButton";
import { Icon } from "@/components/icons";
import { PaymentGateway } from "@/components/payment/PaymentGateway";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { Alert, Card, DetailItem, Loading, inputClass } from "@/components/ui";
import { requireRole } from "@/lib/auth";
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
  const user = await requireRole("CITIZEN");
  const [{ ref }, sp] = await Promise.all([params, searchParams]);
  const id = parseRef(decodeURIComponent(ref));
  if (!id) notFound();

  const v = await db.violation.findUnique({
    where: { id },
    include: { fineType: true, payment: true, objections: { orderBy: { id: "desc" } } },
  });
  // لا يرى المواطن إلا مخالفات مركبته
  if (!v || v.plate !== user.badgeOrPlate) notFound();

  const code = formatRef(v.id);
  const error = first(sp.error);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/citizen" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline">
        <Icon name="arrowLeft" className="size-4 rotate-180" />
        العودة للاستعلام
      </Link>

      {error && <Alert tone={error === "network" ? "warn" : "error"}>{errors[error] ?? "حدث خطأ."}</Alert>}
      {first(sp.objected) && <Alert tone="success">تم استلام اعتراضك وهو الآن قيد المراجعة.</Alert>}

      {/* تذكرة المخالفة الرسمية */}
      <article className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 bg-emerald-950 px-5 py-4 text-emerald-50 sm:px-6">
          <div>
            <p className="text-xs text-emerald-200">إشعار مخالفة مرورية</p>
            <h1 className="text-xl font-extrabold tabular-nums sm:text-2xl">مخالفة {code}</h1>
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusBadge status={v.status} />
            <span className="no-print">
              <CopyButton text={code} label="نسخ المرجع" />
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-zinc-500">المبلغ المستحق</p>
          <p className="mt-1 text-4xl font-extrabold tabular-nums text-emerald-950 sm:text-5xl">
            {formatMoney(v.amount)}
          </p>
        </div>

        {/* الخط الفاصل المنقط مع الفتحتين الجانبيتين */}
        <div className="relative" aria-hidden="true">
          <div className="perforated mx-6" />
          <span className="absolute -start-3 top-1/2 size-6 -translate-y-1/2 rounded-full border border-zinc-200 bg-zinc-50" />
          <span className="absolute -end-3 top-1/2 size-6 -translate-y-1/2 rounded-full border border-zinc-200 bg-zinc-50" />
        </div>

        <dl className="grid grid-cols-2 gap-5 p-5 text-sm sm:p-6">
          <DetailItem label="المركبة" value={v.plate} numeric />
          <DetailItem label="سبب المخالفة" value={v.fineType.nameAr} />
          <DetailItem label="وقت التسجيل" value={formatDate(v.occurredAt)} numeric />
          <DetailItem label="الجهة / الضابط" value={v.officer} />
        </dl>
      </article>

      {v.payment && (
        <Alert tone="success">
          تم السداد. رقم الإيصال: <b className="tabular-nums">{v.payment.receiptNo}</b> —{" "}
          <Link href={`/receipt/${v.payment.receiptNo}`} className="font-semibold underline">
            عرض الإيصال
          </Link>
        </Alert>
      )}

      {/* بعد انقطاع الاتصال: زر إعادة المحاولة (آمن، لن يكرر الخصم) */}
      {error === "network" && (
        <Card title="إعادة المحاولة" icon="activity">
          <form action={payViolation}>
            <input type="hidden" name="ref" value={code} />
            <SubmitButton>إعادة المحاولة</SubmitButton>
          </form>
        </Card>
      )}

      {v.status === "UNPAID" && (
        <>
          {/* بوابة الدفع (محاكاة). key: يعيد ضبط الحالة بعد أي خطأ */}
          <PaymentGateway
            key={error ?? "ok"}
            code={code}
            amount={v.amount}
            action={payViolation}
            concurrencyAction={runConcurrentPaymentTest}
          />

          <Card title="تقديم اعتراض" icon="message">
            {user.verifiedMethod === "SUDAPASS" && user.sudapassId && (
              <p className="mb-4 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 ring-1 ring-sky-200">
                <Icon name="shieldCheck" className="size-4" />
                جلسة موثّقة عبر SudaPass
                <bdi dir="ltr" className="font-normal tabular-nums text-sky-800/70">
                  {user.sudapassId}
                </bdi>
                <span className="font-normal text-amber-800">(محاكاة)</span>
              </p>
            )}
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
        <Card title="الاعتراضات" icon="list">
          <ol className="relative space-y-6 ps-7">
            <span className="absolute inset-y-1 start-2.5 w-px bg-zinc-200" aria-hidden="true" />
            {v.objections.map((o) => (
              <li key={o.id} className="relative space-y-3">
                <span
                  className={`absolute -start-7 top-1 flex size-5 items-center justify-center rounded-full ring-4 ring-white ${
                    o.status === "ACCEPTED" ? "bg-emerald-500" : o.status === "REJECTED" ? "bg-rose-500" : "bg-amber-500"
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs tabular-nums text-zinc-500">{formatDate(o.createdAt)}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="text-sm leading-relaxed">{o.reason}</p>
                {o.adminReply && (
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm leading-relaxed">
                    <p className="mb-1 text-xs font-semibold text-zinc-500">
                      رد الإدارة{o.resolvedAt ? ` · ${formatDate(o.resolvedAt)}` : ""}
                    </p>
                    {o.adminReply}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}

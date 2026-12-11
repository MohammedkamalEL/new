import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { payViolation, submitObjection } from "@/actions/citizen";
import { Icon } from "@/components/icons";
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
          <StatusBadge status={v.status} />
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
          {/* بوابة الدفع */}
          <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50 px-5 py-3">
              <h2 className="flex items-center gap-2 font-bold text-zinc-900">
                <Icon name="card" className="size-5 text-emerald-700" />
                السداد الإلكتروني (تجريبي)
              </h2>
              <span className="flex items-center gap-1 text-xs font-semibold text-emerald-800">
                <Icon name="lock" className="size-3.5" />
                اتصال مشفّر
              </span>
            </div>
            <form action={payViolation} className="space-y-5 p-5 sm:p-6">
              <input type="hidden" name="ref" value={code} />
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
                <span className="text-sm text-emerald-900">إجمالي المدفوعات</span>
                <span className="text-xl font-extrabold tabular-nums text-emerald-950">{formatMoney(v.amount)}</span>
              </div>

              <details className="group rounded-xl border border-dashed border-sky-300 bg-sky-50/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-sky-900">
                  <span className="flex items-center gap-2">
                    <Icon name="wifiOff" className="size-4" />
                    لوحة المحاكاة التقنية (للاختبار)
                  </span>
                  <Icon name="chevronDown" className="size-4 transition-transform group-open:rotate-180" />
                </summary>
                <label className="flex items-start gap-3 border-t border-sky-200 px-4 py-3 text-sm text-sky-900">
                  <input type="checkbox" name="simulateDrop" className="mt-1 size-4 accent-emerald-700" />
                  <span>محاكاة انقطاع الشبكة بعد الدفع (لإثبات منع التكرار — Idempotency)</span>
                </label>
              </details>

              <SubmitButton className="w-full py-3 text-base">ادفع {formatMoney(v.amount)}</SubmitButton>
            </form>
          </section>

          <Card title="تقديم اعتراض" icon="message">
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

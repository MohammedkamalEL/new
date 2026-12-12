"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { ConcurrencyResult } from "@/actions/payment-lab";
import { formatMoney } from "@/lib/format";
import { Icon, type IconName } from "../icons";
import { prefersReducedMotion } from "../motion/utils";
import { SubmitButton } from "../SubmitButton";
import { Alert, Field, inputClass } from "../ui";

type Method = "BANKAK" | "CARD";

const SESSION_SECONDS = 300;
const DEMO_TXN = "984721053";
const DEMO_CARD = "4111 1111 1111 1111";
const DEMO_OTP = "1234";

const steps = [
  { title: "التحقق وقفل المعاملة", desc: "فحص حالة المخالفة (UNPAID) وبدء معاملة آمنة $transaction." },
  { title: "تأكيد البوابة ومنع التكرار", desc: "التأكد من عدم وجود دفعة سابقة (قيد P2002)." },
  { title: "التوقيع الرقمي وإصدار الإيصال", desc: "توقيع HMAC-SHA256 وتسجيل الحدث في سجل التدقيق." },
];

const mmss = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const groupCard = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();

/** شاشة المعالجة: مراحل مرئية بـ GSAP (العملية الفعلية تتم في الخادم داخل معاملة واحدة) */
function ProcessingOverlay() {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) {
      if (bar.current) bar.current.style.width = "92%";
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(".pay-card", { opacity: 0, y: 24, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.6)" });
      gsap.fromTo(bar.current, { width: "0%" }, { width: "92%", duration: 3, ease: "power2.out" });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const t = [setTimeout(() => setActive(1), 900), setTimeout(() => setActive(2), 1800)];
    return () => t.forEach(clearTimeout);
  }, []);

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(`[data-step="${active}"]`, { scale: 0.96, opacity: 0.6 }, { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(2)" });
    }, root);
    return () => ctx.revert();
  }, [active]);

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="جارٍ معالجة السداد"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-emerald-950/70 p-4 backdrop-blur-sm"
    >
      <div className="pay-card w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-900 text-emerald-50">
            <Icon name="shieldCheck" className="size-6" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-emerald-950">جارٍ معالجة السداد</h2>
            <p className="text-xs text-zinc-500">لا تغلق الصفحة — العملية آمنة ولا تُكرَّر.</p>
          </div>
        </div>

        <div className="mt-5 h-2 overflow-hidden rounded-full bg-zinc-100">
          <div ref={bar} className="h-full w-0 rounded-full bg-emerald-600" />
        </div>

        <ol className="mt-5 space-y-3" aria-live="polite">
          {steps.map((s, i) => {
            const done = i < active;
            const current = i === active;
            return (
              <li
                key={s.title}
                data-step={i}
                className={`flex items-start gap-3 rounded-xl p-3 ring-1 transition-colors ${
                  current ? "bg-emerald-50 ring-emerald-300" : done ? "bg-white ring-emerald-200" : "bg-zinc-50 ring-zinc-200"
                }`}
              >
                <span
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    done ? "bg-emerald-600 text-white" : current ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-500"
                  }`}
                >
                  {done ? (
                    <Icon name="check" className="size-4" />
                  ) : current ? (
                    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
                      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
                <div>
                  <p className={`text-sm font-bold ${i > active ? "text-zinc-500" : "text-emerald-950"}`}>{s.title}</p>
                  <p className="text-xs leading-relaxed text-zinc-600">{s.desc}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

const methods: { key: Method; title: string; sub: string; icon: IconName }[] = [
  { key: "BANKAK", title: "بنكك", sub: "تحويل إلكتروني", icon: "wallet" },
  { key: "CARD", title: "بطاقة / محفظة", sub: "بطاقة مصرفية تجريبية", icon: "card" },
];

export function PaymentGateway({
  code,
  amount,
  action,
  concurrencyAction,
}: {
  code: string;
  amount: number;
  action: (formData: FormData) => void | Promise<void>;
  concurrencyAction: (ref: string) => Promise<ConcurrencyResult>;
}) {
  const [method, setMethod] = useState<Method>("BANKAK");
  const [seconds, setSeconds] = useState(SESSION_SECONDS);
  const [txn, setTxn] = useState("");
  const [payer, setPayer] = useState("");
  const [card, setCard] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [lab, setLab] = useState<{ running: boolean; result?: ConcurrencyResult }>({ running: false });
  const tabsRef = useRef<HTMLDivElement>(null);

  // عدّاد الجلسة
  useEffect(() => {
    if (processing) return;
    const t = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [processing]);

  // حركة بسيطة عند تبديل الوسيلة
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !tabsRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".method-panel", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" });
    }, tabsRef);
    return () => ctx.revert();
  }, [method]);

  const expired = seconds === 0;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    if (expired) {
      e.preventDefault();
      setError("انتهت جلسة الدفع — اضغط «إعادة ضبط العدّاد» للمتابعة.");
      return;
    }
    if (method === "BANKAK" && txn.replace(/\D/g, "").length < 6) {
      e.preventDefault();
      setError("أدخل رقم عملية / إشعار التحويل (6 أرقام على الأقل).");
      return;
    }
    if (method === "CARD" && (card.replace(/\D/g, "").length !== 16 || otp !== DEMO_OTP)) {
      e.preventDefault();
      setError(`أدخل رقم بطاقة من 16 رقماً ورمز التحقق التجريبي (${DEMO_OTP}).`);
      return;
    }
    setError("");
    setProcessing(true);
  }

  async function runLab() {
    setLab({ running: true });
    try {
      setLab({ running: false, result: await concurrencyAction(code) });
    } catch {
      setLab({ running: false, result: { ok: false, error: "invalid" } });
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50 px-5 py-3">
        <h2 className="flex items-center gap-2 font-bold text-zinc-900">
          <Icon name="card" className="size-5 text-emerald-700" />
          السداد الإلكتروني (محاكاة)
        </h2>
        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-800">
          <Icon name="lock" className="size-3.5" />
          اتصال مشفّر
        </span>
      </div>

      <form action={action} onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6">
        <input type="hidden" name="ref" value={code} />
        <input type="hidden" name="paymentMethod" value={method} />

        {/* عدّاد الجلسة */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-sm ring-1 ${
            expired ? "bg-rose-50 text-rose-900 ring-rose-200" : "bg-sky-50 text-sky-900 ring-sky-200"
          }`}
        >
          <span className="flex items-center gap-2">
            <Icon name="clock" className="size-4" />
            {expired ? "انتهت جلسة الدفع" : "الجلسة محجوزة لهذه المخالفة"}
            <b className="text-base tabular-nums" aria-live="off">{mmss(seconds)}</b>
          </span>
          <span className="flex items-center gap-2">
            <button type="button" onClick={() => setSeconds(SESSION_SECONDS)} className="font-semibold underline">
              إعادة ضبط العدّاد
            </button>
            <Link href="/citizen" className="font-semibold text-rose-700 underline">
              إلغاء العملية
            </Link>
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
          <span className="text-sm text-emerald-900">إجمالي المدفوعات</span>
          <span className="text-xl font-extrabold tabular-nums text-emerald-950">{formatMoney(amount)}</span>
        </div>

        {/* اختيار وسيلة الدفع */}
        <div ref={tabsRef} className="space-y-4">
          <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="وسيلة الدفع">
            {methods.map((m) => {
              const on = m.key === method;
              return (
                <button
                  key={m.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => {
                    setMethod(m.key);
                    setError("");
                  }}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-start transition ${
                    on ? "border-emerald-600 bg-emerald-50 shadow-sm" : "border-zinc-200 bg-white hover:border-emerald-300"
                  }`}
                >
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${on ? "bg-emerald-800 text-white" : "bg-zinc-100 text-zinc-600"}`}>
                    <Icon name={m.icon} className="size-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-zinc-900">{m.title}</span>
                    <span className="block text-xs text-zinc-500">{m.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="method-panel space-y-4">
            {method === "BANKAK" ? (
              <>
                <div className="rounded-xl bg-zinc-50 p-4 text-sm ring-1 ring-zinc-200">
                  <p className="font-bold text-zinc-900">حوّل المبلغ إلى الحساب التجريبي الموحد</p>
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                    <dt className="text-zinc-500">الحساب</dt>
                    <dd className="font-semibold tabular-nums" dir="ltr">0000-1234-5678</dd>
                    <dt className="text-zinc-500">المستفيد</dt>
                    <dd className="font-semibold">حساب تحصيل المخالفات (تجريبي)</dd>
                    <dt className="text-zinc-500">مرجع التحويل</dt>
                    <dd className="font-bold tabular-nums text-emerald-800">{code}</dd>
                  </dl>
                </div>
                <Field label="رقم العملية / الإشعار">
                  <div className="flex gap-2">
                    <input
                      name="bankTxn"
                      inputMode="numeric"
                      dir="ltr"
                      value={txn}
                      onChange={(e) => setTxn(e.target.value)}
                      placeholder="مثال: 984721053"
                      className={`${inputClass} text-start tabular-nums`}
                    />
                    <button
                      type="button"
                      onClick={() => setTxn(DEMO_TXN)}
                      className="shrink-0 rounded-lg px-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-50"
                    >
                      تعبئة سريعة
                    </button>
                  </div>
                </Field>
                <Field label="اسم المحوّل / ملاحظة (اختياري)">
                  <input name="payerNote" value={payer} onChange={(e) => setPayer(e.target.value)} className={inputClass} />
                </Field>
              </>
            ) : (
              <>
                <Field label="رقم البطاقة">
                  <div className="flex gap-2">
                    <input
                      name="cardNumber"
                      inputMode="numeric"
                      dir="ltr"
                      autoComplete="off"
                      value={card}
                      onChange={(e) => setCard(groupCard(e.target.value))}
                      placeholder="0000 0000 0000 0000"
                      className={`${inputClass} text-start tabular-nums`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCard(DEMO_CARD);
                        setOtp(DEMO_OTP);
                      }}
                      className="shrink-0 rounded-lg px-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-50"
                    >
                      بطاقة تجريبية
                    </button>
                  </div>
                </Field>
                <Field label="رمز التحقق OTP (4 أرقام)" hint={`الرمز التجريبي: ${DEMO_OTP}`}>
                  <input
                    name="otp"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={4}
                    autoComplete="off"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="1234"
                    className={`${inputClass} text-center tracking-[0.5em] tabular-nums`}
                  />
                </Field>
              </>
            )}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-zinc-500">
          محاكاة تعليمية: لا تُرسل أي بيانات بطاقة أو تحويل حقيقية، ولا تُحفظ هذه الحقول في الخادم.
        </p>

        {error && <Alert tone="error">{error}</Alert>}

        {/* مختبر المحاكاة (للعرض) */}
        <details className="group rounded-xl border border-dashed border-sky-300 bg-sky-50/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-sky-900">
            <span className="flex items-center gap-2">
              <Icon name="wifiOff" className="size-4" />
              مختبر محاكاة الأعطال والتزامن (للعرض)
            </span>
            <Icon name="chevronDown" className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-3 border-t border-sky-200 px-4 py-3 text-sm text-sky-900">
            <label className="flex items-start gap-3">
              <input type="checkbox" name="simulateDrop" className="mt-1 size-4 accent-emerald-700" />
              <span>محاكاة انقطاع الشبكة بعد الدفع (يتم الدفع في الخادم ثم يظهر زر إعادة المحاولة دون خصم جديد)</span>
            </label>

            <div className="rounded-lg bg-white/70 p-3 ring-1 ring-sky-200">
              <p className="font-semibold">محاكاة نقر مزدوج / طلبات متزامنة</p>
              <p className="mt-1 text-xs leading-relaxed text-sky-800">
                يطلق طلبي سداد متزامنين لنفس المخالفة داخل الخادم. تنبيه: ينفّذ سداداً تجريبياً فعلياً للمخالفة.
              </p>
              <button
                type="button"
                onClick={runLab}
                disabled={lab.running}
                className="mt-2 inline-flex items-center gap-2 rounded-lg bg-sky-800 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-900 disabled:opacity-60"
              >
                <Icon name="activity" className="size-4" />
                {lab.running ? "جارٍ الإرسال…" : "أرسل طلبين متزامنين"}
              </button>

              {lab.result &&
                (lab.result.ok ? (
                  <div className="mt-3 space-y-2" role="status">
                    <Alert tone={lab.result.payments === 1 ? "success" : "error"}>
                      {lab.result.payments === 1 ? (
                        <>
                          <b>تم اعتماد دفعة واحدة فقط</b> ({lab.result.approved} معتمد)، ورُصدت {lab.result.duplicates} محاولة مكررة
                          ومُنعت وسُجّلت في سجل التدقيق.
                        </>
                      ) : (
                        <>عدد الدفعات المسجلة: {lab.result.payments} — يحتاج مراجعة.</>
                      )}
                    </Alert>
                    <div className="flex flex-wrap gap-3 text-sm font-semibold">
                      {lab.result.receiptNo && (
                        <Link href={`/receipt/${lab.result.receiptNo}`} className="text-emerald-800 underline">
                          عرض الإيصال
                        </Link>
                      )}
                      <Link href="/admin/audit" className="text-emerald-800 underline">
                        سجل التدقيق (للإدارة)
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3">
                    <Alert tone="warn">تعذّر إجراء الاختبار (المخالفة غير متاحة للدفع).</Alert>
                  </div>
                ))}
            </div>
          </div>
        </details>

        <SubmitButton className="w-full py-3 text-base">ادفع {formatMoney(amount)}</SubmitButton>
      </form>

      {/* بوابة إلى body كي لا تتأثر بأي transform في الأسلاف */}
      {processing && createPortal(<ProcessingOverlay />, document.body)}
    </section>
  );
}

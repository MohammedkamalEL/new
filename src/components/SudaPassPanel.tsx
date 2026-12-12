"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { loginWithDigitalId } from "@/actions/auth";
import { SUDAPASS_ACCOUNTS } from "@/lib/auth-personas";
import { Icon } from "./icons";
import { ReceiptStamp } from "./motion/ReceiptStamp";
import { prefersReducedMotion } from "./motion/utils";

type Stage = "idle" | "scanning" | "verified";

const statusText: Record<Stage, string> = {
  idle: "اختر حساباً تجريبياً للدخول بنقرة واحدة.",
  scanning: "جارٍ مطابقة الهوية مع SudaPass…",
  verified: "تم التحقق — جارٍ تحويلك إلى صفحة المواطن…",
};

/**
 * دخول المواطن عبر SudaPass (محاكاة للعرض فقط).
 * نموذج مستقل (لا يمنع مسار رقم المركبة + الرمز): يضبط الحقل المخفي `sudapass` ثم يرسل بعد الحركة،
 * والخادم هو من يحدّد اللوحة والاسم من جدول الحسابات التجريبية الثابت.
 */
export function SudaPassPanel({ qrSvg, next = "" }: { qrSvg: string; next?: string }) {
  const root = useRef<HTMLFormElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("idle");

  const chosen = SUDAPASS_ACCOUNTS.find((a) => a.id === selected);

  function choose(id: string) {
    if (stage !== "idle") return;
    setSelected(id);
    setStage(prefersReducedMotion() ? "verified" : "scanning");
  }

  // مرحلة المسح: خط ضوئي يعبر الرمز ثم يخفت الرمز (GSAP)
  useEffect(() => {
    if (stage !== "scanning") return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ onComplete: () => setStage("verified") })
        .to("[data-sp-qr]", { opacity: 0.12, scale: 0.94, duration: 0.3, ease: "power2.out" }, 0)
        .fromTo(
          "[data-sp-scan]",
          { top: "0%", autoAlpha: 1 },
          { top: "100%", duration: 0.55, ease: "power1.inOut", repeat: 1, yoyo: true },
          0,
        )
        .to("[data-sp-scan]", { autoAlpha: 0, duration: 0.15 });
    }, root);
    return () => ctx.revert();
  }, [stage]);

  // بعد ظهور ختم التحقق: أرسل النموذج (الحقل المخفي أصبح محدَّثاً في DOM)
  useEffect(() => {
    if (stage !== "verified") return;
    const t = setTimeout(() => root.current?.requestSubmit(), prefersReducedMotion() ? 0 : 1000);
    return () => clearTimeout(t);
  }, [stage]);

  return (
    <form ref={root} action={loginWithDigitalId} className="space-y-5">
      <input type="hidden" name="role" value="CITIZEN" />
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="sudapass" value={selected ?? ""} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-sky-900 text-sky-50">
            <Icon name="shieldCheck" className="size-5" />
          </span>
          <div className="leading-tight">
            <p className="text-lg font-extrabold text-sky-950" dir="ltr">
              SudaPass
            </p>
            <p className="text-xs text-zinc-500">منصة الهوية الرقمية الموحدة</p>
          </div>
        </div>
        {/* <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-300">
          وضع محاكاة للعرض · Demo / Simulated
        </span> */}
      </div>

      <div className="mx-auto w-fit">
        <div className="relative overflow-hidden rounded-2xl border border-sky-200 bg-white p-3 shadow-sm">
          <div
            data-sp-qr
            role="img"
            aria-label="رمز QR تجريبي لتسجيل الدخول عبر SudaPass"
            className="[&>svg]:block [&>svg]:size-44"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <span
            data-sp-scan
            aria-hidden="true"
            className="invisible absolute inset-x-0 top-0 h-0.5 bg-sky-500 shadow-[0_0_14px_4px_rgba(14,165,233,0.7)]"
          />
          {stage === "verified" && chosen && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-white/95 text-center">
              <ReceiptStamp size={72} />
              <p className="px-2 text-sm font-bold text-sky-950">{chosen.name}</p>
            </div>
          )}
        </div>
        <p className="mt-2 text-center text-xs text-zinc-500">امسح الرمز من تطبيق SudaPass</p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-zinc-700">حسابات الجهاز الحالى</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {SUDAPASS_ACCOUNTS.map((a) => {
            const active = a.id === selected;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => choose(a.id)}
                disabled={stage !== "idle"}
                aria-pressed={active}
                className={`flex items-center gap-3 rounded-xl border p-3 text-start transition disabled:cursor-not-allowed ${
                  active
                    ? "border-sky-600 bg-sky-50 shadow-sm"
                    : "border-zinc-200 bg-white hover:border-sky-300 hover:bg-sky-50/50 disabled:opacity-50"
                }`}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-900 font-bold text-sky-50">
                  {a.name.charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-zinc-900">{a.name}</span>
                  <span className="block text-xs text-zinc-500">
                    المركبة <bdi className="font-semibold tabular-nums text-zinc-700">{a.plate}</bdi>
                  </span>
                  <bdi dir="ltr" className="block text-[11px] tabular-nums text-zinc-400">
                    {a.id}
                  </bdi>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p role="status" aria-live="polite" className="text-center text-sm text-zinc-600">
        {statusText[stage]}
      </p>
    </form>
  );
}

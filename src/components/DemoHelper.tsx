"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "./icons";

const LETTERS = ["خ", "ب", "س", "ك", "ع", "ر"];
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** يضبط قيمة حقل React بطريقة يلتقطها (يطلق حدث input/change) */
function setValue(el: HTMLInputElement | HTMLSelectElement, value: string) {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}

const steps = [
  "سجّل مخالفة من صفحة رجل المرور.",
  "استعلم وادفع (مع محاكاة انقطاع الشبكة لإثبات منع التكرار).",
  "افحص الإيصال بالـ QR من صفحة التحقق.",
  "راقب سجل التدقيق المشفّر في الإدارة.",
];

/** زر عائم لتسهيل العرض أمام لجنة التحكيم */
export function DemoHelper() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");

  function fillOfficer() {
    const plate = document.querySelector<HTMLInputElement>('input[name="plate"]');
    const fine = document.querySelector<HTMLSelectElement>('select[name="fineTypeId"]');
    if (!plate || !fine) {
      setMsg("افتح صفحة رجل المرور بعد تسجيل الدخول أولاً.");
      return;
    }
    setValue(plate, `${pick(LETTERS)} ${1000 + Math.floor(Math.random() * 9000)}`);
    if (fine.options.length) setValue(fine, pick(Array.from(fine.options)).value);
    setMsg("تمت التعبئة — اضغط «تسجيل المخالفة».");
  }

  return (
    <div className="no-print fixed bottom-4 left-4 z-40 max-w-[calc(100vw-2rem)]">
      {open && (
        <div className="mb-2 w-72 space-y-3 rounded-2xl border border-emerald-200 bg-white/95 p-4 text-sm shadow-xl backdrop-blur-md">
          {pathname.startsWith("/officer") && (
            <div>
              <p className="mb-1.5 font-bold text-emerald-950">تعبئة سريعة</p>
              <button
                type="button"
                onClick={fillOfficer}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 font-semibold text-white hover:bg-emerald-800"
              >
                <Icon name="wand" className="size-4" />
                املأ مخالفة تجريبية
              </button>
            </div>
          )}

          {pathname.startsWith("/citizen") && (
            <div>
              <p className="mb-1.5 font-bold text-emerald-950">أمثلة استعلام</p>
              <div className="flex flex-wrap gap-2">
                {["TRF-1001", "TRF-1002", "خ1234"].map((q) => (
                  <Link
                    key={q}
                    href={`/citizen?q=${encodeURIComponent(q)}`}
                    className="rounded-full bg-emerald-50 px-3 py-1 font-semibold tabular-nums text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-100"
                  >
                    {q}
                  </Link>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-zinc-500">يرى المواطن مخالفات مركبته فقط (خ1234 ← TRF-1001).</p>
            </div>
          )}

          <div>
            <p className="mb-1.5 font-bold text-emerald-950">السيناريو السريع</p>
            <ol className="list-decimal space-y-1 ps-5 leading-relaxed text-zinc-700">
              {steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
          {msg && <p role="status" className="text-xs font-semibold text-emerald-800">{msg}</p>}
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setMsg("");
        }}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full bg-emerald-900 px-4 py-2 text-sm font-semibold text-emerald-50 shadow-lg hover:bg-emerald-800"
      >
        <Icon name="wand" className="size-4" />
        أدوات العرض (Demo)
        <Icon name="chevronDown" className={`size-4 transition-transform ${open ? "" : "rotate-180"}`} />
      </button>
    </div>
  );
}

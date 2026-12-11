"use client";

import { gsap } from "gsap";
import { useLayoutEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/format";
import { AnimatedCounter } from "./motion/AnimatedCounter";
import { prefersReducedMotion } from "./motion/utils";
import { inputClass } from "./ui";
import { Icon } from "./icons";

type Fine = { id: number; nameAr: string; amount: number };

/** قائمة نوع المخالفة (name="fineTypeId") + بطاقة معاينة فورية للغرامة */
export function FineSelect({ fines }: { fines: Fine[] }) {
  const [id, setId] = useState<number>(fines[0]?.id ?? 0);
  const selected = fines.find((f) => f.id === id);
  const card = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const first = useRef(true);

  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(label.current, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" });
      gsap.fromTo(card.current, { scale: 0.98 }, { scale: 1, duration: 0.45, ease: "back.out(2)" });
    }, card);
    return () => ctx.revert();
  }, [id]);

  return (
    <div className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-sm font-semibold text-zinc-700">نوع المخالفة</span>
        <select
          name="fineTypeId"
          required
          value={id}
          onChange={(e) => setId(Number(e.target.value))}
          className={inputClass}
        >
          {fines.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nameAr} — {formatMoney(f.amount)}
            </option>
          ))}
        </select>
      </label>

      {selected && (
        <div
          ref={card}
          aria-live="polite"
          className="rounded-2xl bg-linear-to-br from-emerald-900 to-emerald-800 p-4 text-emerald-50 shadow-sm"
        >
          <div className="flex items-center gap-2 text-xs text-emerald-200">
            <Icon name="lock" className="size-3.5" />
            الغرامة المعتمدة (مقفلة)
          </div>
          <p ref={label} className="mt-1 font-semibold">
            {selected.nameAr}
          </p>
          <p className="mt-1 text-3xl font-extrabold">
            <AnimatedCounter value={selected.amount} format="money" duration={0.6} />
          </p>
        </div>
      )}
    </div>
  );
}

"use client";

import { gsap } from "gsap";
import { useLayoutEffect, useRef } from "react";
import { CopyButton } from "./CopyButton";
import { Icon } from "./icons";
import { prefersReducedMotion } from "./motion/utils";

/** تنبيه نجاح إنشاء مخالفة بحركة انبثاق + نسخ الرقم المرجعي */
export function CreatedNotice({ refCode }: { refCode: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ref.current,
        { opacity: 0, scale: 0.92, y: -10 },
        { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: "back.out(1.7)", clearProps: "transform,opacity" },
      );
    }, ref);
    return () => ctx.revert();
  }, [refCode]);

  return (
    <div
      ref={ref}
      role="status"
      className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Icon name="check" className="size-5" />
        </span>
        <div>
          <p className="font-bold">تم تسجيل المخالفة بنجاح</p>
          <p className="text-sm">
            الرقم المرجعي: <b className="tabular-nums">{refCode}</b>
          </p>
        </div>
      </div>
      <CopyButton text={refCode} />
    </div>
  );
}

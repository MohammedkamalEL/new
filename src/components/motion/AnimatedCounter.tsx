"use client";

import { gsap } from "gsap";
import { useLayoutEffect, useRef } from "react";
import { formatMoney } from "@/lib/format";
import { prefersReducedMotion } from "./utils";

const nf = new Intl.NumberFormat("en-US");

/** عداد تصاعدي. النص النهائي يُرسم من الخادم، ثم يعدّ العداد من القيمة السابقة إلى الجديدة. */
export function AnimatedCounter({
  value,
  format = "number",
  duration = 0.9,
  className,
}: {
  value: number;
  format?: "number" | "money";
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef<number | null>(null);
  const fmt = format === "money" ? formatMoney : (n: number) => nf.format(n);

  useLayoutEffect(() => {
    const node = ref.current?.firstChild;
    if (!node) return;
    const from = shown.current ?? 0;
    const write = (n: number) => {
      node.nodeValue = fmt(Math.round(n));
    };

    if (prefersReducedMotion() || from === value) {
      write(value);
      shown.current = value;
      return;
    }

    const state = { n: from };
    const ctx = gsap.context(() => {
      gsap.to(state, {
        n: value,
        duration,
        ease: "power3.out",
        onUpdate: () => {
          shown.current = state.n;
          write(state.n);
        },
        onComplete: () => {
          shown.current = value;
          write(value);
        },
      });
    }, ref);
    return () => {
      ctx.revert();
      shown.current = value;
      write(value);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration, format]);

  return (
    <span ref={ref} className={`tabular-nums ${className ?? ""}`}>
      {fmt(value)}
    </span>
  );
}

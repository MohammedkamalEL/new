"use client";

import { gsap } from "gsap";
import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "./utils";

/** ختم رسمي: رسم الدائرة وعلامة الصح (Stroke Draw) ثم ارتداد خفيف (Scale Bounce) */
export function ReceiptStamp({ size = 96, className }: { size?: number; className?: string }) {
  const root = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const ring = root.current?.querySelector<SVGCircleElement>("[data-ring]");
      const check = root.current?.querySelector<SVGPathElement>("[data-check]");
      if (!ring || !check) return;
      const ringLen = ring.getTotalLength();
      const checkLen = check.getTotalLength();

      gsap.set(ring, { strokeDasharray: ringLen, strokeDashoffset: ringLen });
      gsap.set(check, { strokeDasharray: checkLen, strokeDashoffset: checkLen });
      gsap.set(root.current, { scale: 0.7, rotate: -8, transformOrigin: "50% 50%" });

      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .to(ring, { strokeDashoffset: 0, duration: 0.6 })
        .to(check, { strokeDashoffset: 0, duration: 0.4 }, "-=0.1")
        .to(root.current, { scale: 1, rotate: 0, duration: 0.55, ease: "back.out(2.2)" }, 0);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <svg
      ref={root}
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      role="img"
      aria-label="تم التحقق"
      className={className}
    >
      <circle cx="48" cy="48" r="44" className="fill-emerald-50 stroke-emerald-200" strokeWidth="2" />
      <circle
        data-ring
        cx="48"
        cy="48"
        r="38"
        className="stroke-emerald-600"
        strokeWidth="4"
        strokeLinecap="round"
        transform="rotate(-90 48 48)"
      />
      <path
        data-check
        d="M30 49l12 12 24-26"
        className="stroke-emerald-700"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

"use client";

import { gsap } from "gsap";
import { useLayoutEffect, useRef } from "react";
import { Icon, type IconName } from "./icons";
import { prefersReducedMotion } from "./motion/utils";

const steps: { label: string; icon: IconName }[] = [
  { label: "تسجيل", icon: "badge" },
  { label: "سداد", icon: "card" },
  { label: "إيصال", icon: "fileCheck" },
  { label: "رقابة", icon: "chart" },
];

/** مسار بصري متصل: تسجيل ← سداد ← إيصال ← رقابة. الحالة النهائية (كله مضاء) هي الافتراضية دون JS. */
export function WorkflowStepper() {
  const root = useRef<HTMLOListElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const nodes = gsap.utils.toArray<HTMLElement>("[data-node]");
      const fills = gsap.utils.toArray<HTMLElement>("[data-fill]");
      const rings = gsap.utils.toArray<HTMLElement>("[data-ring]");

      gsap.set(nodes, { opacity: 0.35, scale: 0.9 });
      gsap.set(fills, { scaleX: 0, transformOrigin: "100% 50%" }); // RTL: يمتلئ من اليمين
      gsap.set(rings, { opacity: 0, scale: 1 });

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      nodes.forEach((node, i) => {
        tl.to(node, { opacity: 1, scale: 1, duration: 0.4 }, i * 0.55);
        tl.fromTo(rings[i], { opacity: 0.7, scale: 1 }, { opacity: 0, scale: 1.6, duration: 0.7 }, i * 0.55);
        if (fills[i]) tl.to(fills[i], { scaleX: 1, duration: 0.5 }, i * 0.55 + 0.25);
      });

      // نبضة هادئة تنتقل بين الخطوات بعد الظهور الأول
      const loop = gsap.timeline({ repeat: -1, repeatDelay: 2.5, delay: nodes.length * 0.55 + 1.5 });
      rings.forEach((ring, i) => {
        loop.fromTo(ring, { opacity: 0.55, scale: 1 }, { opacity: 0, scale: 1.5, duration: 0.8, ease: "power2.out" }, i * 0.4);
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <ol ref={root} className="flex items-start justify-between" aria-label="دورة العمل">
      {steps.map((s, i) => (
        <li key={s.label} className="flex flex-1 items-start last:flex-none">
          <div className="flex w-16 flex-col items-center gap-2 sm:w-20">
            <div data-node className="relative">
              <span
                data-ring
                aria-hidden="true"
                className="absolute inset-0 rounded-2xl bg-emerald-400/50"
              />
              <span className="relative flex size-12 items-center justify-center rounded-2xl bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-200 sm:size-14">
                <Icon name={s.icon} className="size-5 sm:size-6" />
              </span>
            </div>
            <span className="text-xs font-bold text-emerald-950 sm:text-sm">{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className="relative mt-6 h-0.5 flex-1 rounded-full bg-emerald-900/10 sm:mt-7" aria-hidden="true">
              <span data-fill className="absolute inset-0 rounded-full bg-emerald-600" />
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

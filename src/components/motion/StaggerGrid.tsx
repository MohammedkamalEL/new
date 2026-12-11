"use client";

import { gsap } from "gsap";
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { EASE, prefersReducedMotion } from "./utils";

type Tag = "div" | "ul" | "tbody" | "ol" | "section";

/**
 * يعرض عناصره (التي تحمل data-stagger-item) بتتابع انسيابي.
 * الحالة الابتدائية تُضبط داخل useLayoutEffect فقط، فتبقى العناصر ظاهرة إن تأخر JS.
 */
export function StaggerGrid({
  children,
  className,
  as = "div",
  stagger = 0.06,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  as?: Tag;
  stagger?: number;
  delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>("[data-stagger-item]");
      if (!items.length) return;
      gsap.fromTo(
        items,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.5, ease: EASE, stagger, delay, clearProps: "transform,opacity" },
      );
    }, ref);
    return () => ctx.revert();
  }, [stagger, delay]);

  const Tag = as as "div";
  return (
    <Tag ref={ref as RefObject<HTMLDivElement>} className={className}>
      {children}
    </Tag>
  );
}

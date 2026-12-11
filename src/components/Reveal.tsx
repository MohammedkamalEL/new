// src/components/Reveal.tsx
"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(ref.current!.children, {
        opacity: 0,
        y: 24,
        duration: 0.6,
        stagger: 0.1,
        ease: "power2.out",
      });
    }, ref);
    return () => ctx.revert(); // تنظيف مهم مع React strict mode
  }, []);

  return <div ref={ref} className={className}>{children}</div>;
}

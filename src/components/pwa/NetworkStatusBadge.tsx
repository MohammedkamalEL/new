"use client";

import { gsap } from "gsap";
import { useLayoutEffect, useRef } from "react";
import { Icon } from "../icons";
import { prefersReducedMotion } from "../motion/utils";
import { useOnline } from "./useOnline";

/** نقطة حالة صغيرة في الشريط + شريط تنبيه كهرماني عند انقطاع الاتصال */
export function NetworkStatusBadge() {
  const online = useOnline();
  const strip = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (online || !strip.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(strip.current, { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" });
    });
    return () => ctx.revert();
  }, [online]);

  return (
    <>
      <span
        title={online ? "متصل بالإنترنت" : "وضع عدم الاتصال"}
        className="mb-2 mt-5 inline-flex items-center gap-1.5 self-start text-xs font-semibold text-zinc-500 sm:mb-0"
      >
        <span
          className={`size-2 rounded-full ${online ? "bg-emerald-500" : "animate-pulse bg-amber-500"}`}
        />
        <span className="hidden lg:inline ">
          {online ? "متصل" : "غير متصل"}
        </span>
      </span>
      {!online && (
        <div
          ref={strip}
          role="status"
          className="absolute inset-x-0 top-full flex items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900 shadow-sm"
        >
          <Icon name="wifiOff" className="size-4 shrink-0" />
          وضع عدم الاتصال — يتم حفظ المسودات محلياً
        </div>
      )}
    </>
  );
}

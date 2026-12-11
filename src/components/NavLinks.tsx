"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { Icon, type IconName } from "./icons";
import { prefersReducedMotion } from "./motion/utils";

export type NavItem = { href: string; label: string; icon: IconName };

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/** روابط التنقل مع مؤشر نشط ينتقل بنعومة (x + width) */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  useLayoutEffect(() => {
    const container = box.current;
    const indicator = bar.current;
    if (!container || !indicator) return;

    const active = items.find((i) => isActive(pathname, i.href));
    const el = active ? container.querySelector<HTMLElement>(`[data-href="${active.href}"]`) : null;

    const ctx = gsap.context(() => {
      if (!el) {
        gsap.to(indicator, { opacity: 0, duration: 0.2 });
        return;
      }
      const target = { x: el.offsetLeft, width: el.offsetWidth, opacity: 1 };
      if (!placed.current || prefersReducedMotion()) {
        gsap.set(indicator, target);
        placed.current = true;
      } else {
        gsap.to(indicator, { ...target, duration: 0.45, ease: "power3.out" });
      }
    }, box);

    const onResize = () => {
      if (el) gsap.set(indicator, { x: el.offsetLeft, width: el.offsetWidth });
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      ctx.revert();
    };
  }, [pathname, items]);

  return (
    <div ref={box} className="relative flex items-center gap-1 overflow-x-auto pb-2">
      {items.map((i) => {
        const active = isActive(pathname, i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            data-href={i.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              active ? "text-emerald-900" : "text-zinc-600 hover:bg-emerald-50 hover:text-emerald-900"
            }`}
          >
            <Icon name={i.icon} className="size-4" />
            {i.label}
          </Link>
        );
      })}
      <span
        ref={bar}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-0.5 w-0 rounded-full bg-emerald-600"
      />
    </div>
  );
}

"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { prefersReducedMotion } from "./motion/utils";

export function CopyButton({ text, label = "نسخ الرقم المرجعي" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    if (btn.current && !prefersReducedMotion()) {
      gsap.fromTo(btn.current, { scale: 0.94 }, { scale: 1, duration: 0.45, ease: "back.out(3)" });
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      ref={btn}
      type="button"
      onClick={copy}
      className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ring-inset transition-colors ${
        copied
          ? "bg-emerald-700 text-white ring-emerald-700"
          : "bg-white text-emerald-900 ring-emerald-300 hover:bg-emerald-50"
      }`}
    >
      <Icon name={copied ? "check" : "copy"} className="size-4" />
      <span aria-live="polite">{copied ? "تم النسخ" : label}</span>
    </button>
  );
}

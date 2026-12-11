"use client";

import { gsap } from "gsap";
import { useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { prefersReducedMotion } from "./motion/utils";

const variants = {
  primary:
    "bg-emerald-700 text-white shadow-sm shadow-emerald-900/10 hover:bg-emerald-800 focus-visible:outline-emerald-600",
  danger: "bg-rose-700 text-white shadow-sm hover:bg-rose-800 focus-visible:outline-rose-600",
  secondary: "bg-white text-zinc-800 ring-1 ring-zinc-300 hover:bg-zinc-50",
};

function Spinner() {
  return (
    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function SubmitButton({
  children,
  variant = "primary",
  name,
  value,
  className = "",
}: {
  children: ReactNode;
  variant?: keyof typeof variants;
  name?: string;
  value?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    return () => {
      if (el) gsap.killTweensOf(el);
    };
  }, []);

  const press = (to: number, duration: number) => {
    if (!ref.current || prefersReducedMotion()) return;
    gsap.to(ref.current, { scale: to, duration, ease: "power3.out", overwrite: "auto" });
  };

  return (
    <button
      ref={ref}
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-busy={pending}
      onPointerDown={() => press(0.97, 0.12)}
      onPointerUp={() => press(1, 0.25)}
      onPointerLeave={() => press(1, 0.25)}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
    >
      {pending && <Spinner />}
      <span>{pending ? "جارٍ التنفيذ…" : children}</span>
    </button>
  );
}

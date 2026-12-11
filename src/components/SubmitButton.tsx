"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

const variants = {
  primary: "bg-emerald-700 text-white hover:bg-emerald-800",
  danger: "bg-red-700 text-white hover:bg-red-800",
  secondary: "bg-zinc-200 text-zinc-900 hover:bg-zinc-300",
};

export function SubmitButton({
  children,
  variant = "primary",
  name,
  value,
}: {
  children: ReactNode;
  variant?: keyof typeof variants;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`rounded-lg px-4 py-2 font-medium disabled:opacity-50 ${variants[variant]}`}
    >
      {pending ? "جارٍ التنفيذ…" : children}
    </button>
  );
}

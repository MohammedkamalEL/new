import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

export const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/15";

export function PageHeader({
  title,
  subtitle,
  icon,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
}) {
  return (
    <header className="mb-8 flex items-start gap-4">
      {icon && (
        <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-emerald-50 shadow-sm">
          <Icon name={icon} className="size-5" />
        </span>
      )}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-emerald-950 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-zinc-600">{subtitle}</p>}
      </div>
    </header>
  );
}

export function Card({
  title,
  icon,
  children,
  className = "",
}: {
  title?: string;
  icon?: IconName;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-zinc-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md transition-shadow hover:shadow-md sm:p-6 ${className}`}
    >
      {title && (
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-zinc-900">
          {icon && <Icon name={icon} className="size-5 text-emerald-700" />}
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

const tones = {
  success: { cls: "border-emerald-200 bg-emerald-50 text-emerald-900", icon: "checkCircle" },
  error: { cls: "border-rose-200 bg-rose-50 text-rose-900", icon: "xCircle" },
  warn: { cls: "border-amber-200 bg-amber-50 text-amber-900", icon: "alert" },
  info: { cls: "border-sky-200 bg-sky-50 text-sky-900", icon: "info" },
} as const;

export function Alert({ tone = "info", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  const t = tones[tone];
  return (
    <div
      role={tone === "error" || tone === "warn" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${t.cls}`}
    >
      <Icon name={t.icon} className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-zinc-700">{label}</span>
      {children}
      {hint && <span className="block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-zinc-500" role="status">
      <svg className="size-5 animate-spin text-emerald-700" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.2" />
        <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      جارٍ التحميل…
    </div>
  );
}

/** عنصر بيانات (عنوان + قيمة) للاستخدام داخل <dl> */
export function DetailItem({
  label,
  value,
  numeric = false,
  className = "",
}: {
  label: string;
  value: ReactNode;
  numeric?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-zinc-500">{label}</dt>
      <dd className={`mt-1 font-semibold text-zinc-900 ${numeric ? "tabular-nums" : ""}`}>{value}</dd>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 px-4 py-10 text-center text-zinc-500">
      {children}
    </div>
  );
}

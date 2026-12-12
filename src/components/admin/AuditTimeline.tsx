"use client";

import { useMemo, useState } from "react";
import { Icon } from "../icons";
import { StaggerGrid } from "../motion/StaggerGrid";
import { EmptyState } from "../ui";

export type AuditRow = {
  id: number;
  action: string;
  label: string;
  refId: string;
  actor: string;
  when: string;
  prevHash: string;
  hash: string;
  details: string;
};

const filters = [
  { key: "ALL", label: "الكل", match: () => true },
  { key: "CREATED", label: "تسجيل مخالفة", match: (a: string) => a === "VIOLATION_CREATED" },
  { key: "PAID", label: "سداد ناجح", match: (a: string) => a === "PAYMENT_SUCCEEDED" },
  { key: "DUP", label: "محاولة دفع مكررة", match: (a: string) => a === "DUPLICATE_PAYMENT_ATTEMPT" },
  { key: "OBJ", label: "اعتراضات", match: (a: string) => a.startsWith("OBJECTION_") },
  { key: "AUTH", label: "تسجيل دخول", match: (a: string) => a === "AUTH_LOGIN" },
];

const short = (h: string) => (h.length > 12 ? `${h.slice(0, 8)}…${h.slice(-4)}` : h);

/** سجل التدقيق مع تصفية فورية من جانب العميل (النوع + البحث بالمرجع) */
export function AuditTimeline({ rows, brokenAtId }: { rows: AuditRow[]; brokenAtId?: number }) {
  const [filter, setFilter] = useState("ALL");
  const [q, setQ] = useState("");

  const visible = useMemo(() => {
    const f = filters.find((x) => x.key === filter) ?? filters[0];
    const term = q.trim().toUpperCase();
    return rows.filter((r) => f.match(r.action) && (!term || r.refId.toUpperCase().includes(term)));
  }, [rows, filter, q]);

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white/90 p-4 shadow-sm">
        <div className="flex flex-wrap gap-2" role="group" aria-label="تصفية حسب نوع الحدث">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 transition-colors ${
                filter === f.key
                  ? "bg-emerald-700 text-white ring-emerald-700"
                  : "bg-white text-emerald-900 ring-emerald-200 hover:bg-emerald-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Icon name="search" className="size-4 shrink-0 text-zinc-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث برقم المرجع (TRF-1001)"
            dir="ltr"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-start text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/15"
          />
        </div>
        <p className="text-xs text-zinc-500" role="status">
          يعرض <span className="tabular-nums">{visible.length}</span> من <span className="tabular-nums">{rows.length}</span> سجلاً
        </p>
      </div>

      {visible.length === 0 ? (
        <EmptyState>لا توجد سجلات مطابقة.</EmptyState>
      ) : (
        <StaggerGrid as="ol" className="relative space-y-4 ps-9">
          <span className="absolute inset-y-2 start-3 w-0.5 rounded-full bg-emerald-200" aria-hidden="true" />
          {visible.map((l) => {
            const broken = l.id === brokenAtId;
            return (
              <li key={l.id} data-stagger-item className="relative">
                <span
                  className={`absolute -start-9 top-4 flex size-6 items-center justify-center rounded-full text-white ring-4 ring-zinc-50 ${
                    broken ? "bg-rose-600" : "bg-emerald-600"
                  }`}
                >
                  <Icon name="link" className="size-3" />
                </span>
                <div className={`rounded-2xl border bg-white/90 p-4 shadow-sm ${broken ? "border-rose-300" : "border-zinc-200/80"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-bold tabular-nums text-zinc-700">#{l.id}</span>
                      <span className="font-bold">{l.label}</span>
                    </div>
                    <span className="text-xs tabular-nums text-zinc-500">{l.when}</span>
                  </div>
                  <p className="mt-1 text-sm text-zinc-600">
                    <span className="font-semibold tabular-nums text-emerald-800">{l.refId}</span> · المنفذ: {l.actor}
                  </p>
                  <div
                    dir="ltr"
                    className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-zinc-950 px-3 py-2 text-[11px] text-zinc-300 tabular-nums"
                  >
                    <span title={l.prevHash}>{short(l.prevHash)}</span>
                    <span className="text-emerald-400">→</span>
                    <span title={l.hash} className="text-emerald-300">{short(l.hash)}</span>
                  </div>
                  <details className="group mt-3">
                    <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-emerald-800">
                      <Icon name="chevronDown" className="size-4 transition-transform group-open:rotate-180" />
                      عرض التفاصيل
                    </summary>
                    <pre
                      dir="ltr"
                      className="mt-2 overflow-x-auto rounded-lg bg-zinc-50 p-3 text-start text-xs leading-relaxed text-zinc-700 ring-1 ring-zinc-200"
                    >
                      {l.details}
                    </pre>
                  </details>
                </div>
              </li>
            );
          })}
        </StaggerGrid>
      )}
    </div>
  );
}

import { Suspense } from "react";
import { AdminTabs } from "@/components/AdminTabs";
import { Icon } from "@/components/icons";
import { StaggerGrid } from "@/components/motion/StaggerGrid";
import { Alert, Loading, PageHeader } from "@/components/ui";
import { actionLabels, verifyChain } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default function AuditPage() {
  return (
    <>
      <PageHeader title="الإدارة — سجل التدقيق" subtitle="سجل للإضافة فقط: لا تعديل ولا حذف." icon="link" />
      <AdminTabs />
      <Suspense fallback={<Loading />}>
        <Log />
      </Suspense>
    </>
  );
}

function prettyJson(raw: string) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

const short = (h: string) => (h.length > 12 ? `${h.slice(0, 8)}…${h.slice(-4)}` : h);

async function Log() {
  await requireRole("ADMIN");
  const [logs, chain] = await Promise.all([
    db.auditLog.findMany({ orderBy: { id: "desc" }, take: 200 }),
    verifyChain(),
  ]);

  return (
    <div className="space-y-5">
      {chain.ok ? (
        <Alert tone="success">سلسلة التجزئة سليمة.</Alert>
      ) : (
        <Alert tone="error">السلسلة مكسورة عند السجل رقم {chain.brokenAtId}.</Alert>
      )}

      <StaggerGrid as="ol" className="relative space-y-4 ps-9">
        <span className="absolute inset-y-2 start-3 w-0.5 rounded-full bg-emerald-200" aria-hidden="true" />
        {logs.map((l) => {
          const broken = !chain.ok && l.id === chain.brokenAtId;
          return (
            <li key={l.id} data-stagger-item className="relative">
              <span
                className={`absolute -start-9 top-4 flex size-6 items-center justify-center rounded-full text-white ring-4 ring-zinc-50 ${
                  broken ? "bg-rose-600" : "bg-emerald-600"
                }`}
              >
                <Icon name="link" className="size-3" />
              </span>
              <div
                className={`rounded-2xl border bg-white/90 p-4 shadow-sm ${
                  broken ? "border-rose-300" : "border-zinc-200/80"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-bold tabular-nums text-zinc-700">
                      #{l.id}
                    </span>
                    <span className="font-bold">{actionLabels[l.action] ?? l.action}</span>
                  </div>
                  <span className="text-xs tabular-nums text-zinc-500">{formatDate(l.createdAt)}</span>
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
                  <span title={l.hash} className="text-emerald-300">
                    {short(l.hash)}
                  </span>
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
                    {prettyJson(l.details)}
                  </pre>
                </details>
              </div>
            </li>
          );
        })}
      </StaggerGrid>
    </div>
  );
}

import Link from "next/link";
import { formatDate, formatMoney, formatRef } from "@/lib/format";
import { StaggerGrid } from "./motion/StaggerGrid";
import { StatusBadge } from "./StatusBadge";

type Row = {
  id: number;
  plate: string;
  amount: number;
  status: string;
  occurredAt: Date;
  fineType: { nameAr: string };
};

/** جدول على الشاشات المتوسطة فأكبر، وبطاقات على الهاتف */
export function ViolationTable({ rows, compact = false }: { rows: Row[]; compact?: boolean }) {
  const headers = ["المرجع", "المركبة", "المخالفة", "المبلغ", "الحالة", "الوقت"];
  return (
    <>
      {/* الهاتف */}
      <StaggerGrid as="ul" className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li key={r.id} data-stagger-item>
            <Link
              href={`/citizen/${formatRef(r.id)}`}
              className="block rounded-2xl border border-zinc-200/80 bg-white/90 p-4 shadow-sm transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold tabular-nums text-emerald-800">{formatRef(r.id)}</span>
                <StatusBadge status={r.status} />
              </div>
              <p className="mt-2 text-sm font-semibold text-zinc-900">{r.fineType.nameAr}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                <span className="tabular-nums">المركبة {r.plate}</span>
                <span className="font-bold tabular-nums text-zinc-800">{formatMoney(r.amount)}</span>
              </div>
              <p className="mt-1 text-xs text-zinc-400 tabular-nums">{formatDate(r.occurredAt)}</p>
            </Link>
          </li>
        ))}
      </StaggerGrid>

      {/* الشاشات المتوسطة والكبيرة */}
      <div className="hidden overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white/90 shadow-sm md:block">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50/80 text-zinc-600">
            <tr>
              {headers.map((h) => (
                <th
                  key={h}
                  className={`px-4 py-3 text-start font-semibold ${compact && h === "الوقت" ? "hidden xl:table-cell" : ""}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <StaggerGrid as="tbody" className="divide-y divide-zinc-100">
            {rows.map((r) => (
              <tr key={r.id} data-stagger-item className="transition-colors hover:bg-emerald-50/40">
                <td className="px-4 py-3 font-bold tabular-nums">
                  <Link href={`/citizen/${formatRef(r.id)}`} className="text-emerald-800 hover:underline">
                    {formatRef(r.id)}
                  </Link>
                </td>
                <td className="px-4 py-3 tabular-nums">{r.plate}</td>
                <td className="px-4 py-3">{r.fineType.nameAr}</td>
                <td className="px-4 py-3 font-semibold tabular-nums">{formatMoney(r.amount)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status} />
                </td>
                <td className={`px-4 py-3 text-zinc-500 tabular-nums ${compact ? "hidden xl:table-cell" : ""}`}>
                  {formatDate(r.occurredAt)}
                </td>
              </tr>
            ))}
          </StaggerGrid>
        </table>
      </div>
    </>
  );
}

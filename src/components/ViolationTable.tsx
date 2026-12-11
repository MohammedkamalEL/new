import Link from "next/link";
import { formatDate, formatMoney, formatRef } from "@/lib/format";
import { StatusBadge } from "./StatusBadge";

type Row = {
  id: number;
  plate: string;
  amount: number;
  status: string;
  occurredAt: Date;
  fineType: { nameAr: string };
};

export function ViolationTable({ rows }: { rows: Row[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-zinc-50 text-zinc-600">
          <tr>
            {["المرجع", "المركبة", "المخالفة", "المبلغ", "الحالة", "الوقت"].map((h) => (
              <th key={h} className="px-4 py-3 text-start font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-3 font-medium">
                <Link href={`/citizen/${formatRef(r.id)}`} className="text-emerald-800 hover:underline">
                  {formatRef(r.id)}
                </Link>
              </td>
              <td className="px-4 py-3">{r.plate}</td>
              <td className="px-4 py-3">{r.fineType.nameAr}</td>
              <td className="px-4 py-3">{formatMoney(r.amount)}</td>
              <td className="px-4 py-3">
                <StatusBadge status={r.status} />
              </td>
              <td className="px-4 py-3 text-zinc-500">{formatDate(r.occurredAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

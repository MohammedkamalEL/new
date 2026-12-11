const styles: Record<string, { label: string; cls: string; dot: string }> = {
  UNPAID: { label: "غير مدفوعة", cls: "bg-rose-50 text-rose-800 ring-rose-200", dot: "bg-rose-500" },
  PAID: { label: "مدفوعة", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
  DISPUTED: { label: "قيد الاعتراض", cls: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
  CANCELLED: { label: "ملغاة", cls: "bg-zinc-100 text-zinc-700 ring-zinc-200", dot: "bg-zinc-400" },
  PENDING: { label: "قيد المراجعة", cls: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
  ACCEPTED: { label: "مقبول", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
  REJECTED: { label: "مرفوض", cls: "bg-rose-50 text-rose-800 ring-rose-200", dot: "bg-rose-500" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = styles[status] ?? { label: status, cls: "bg-zinc-100 text-zinc-700 ring-zinc-200", dot: "bg-zinc-400" };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${s.cls}`}
    >
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

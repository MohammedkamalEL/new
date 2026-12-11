const styles: Record<string, { label: string; cls: string }> = {
  UNPAID: { label: "غير مدفوعة", cls: "bg-red-100 text-red-800" },
  PAID: { label: "مدفوعة", cls: "bg-emerald-100 text-emerald-800" },
  DISPUTED: { label: "قيد الاعتراض", cls: "bg-amber-100 text-amber-800" },
  CANCELLED: { label: "ملغاة", cls: "bg-zinc-200 text-zinc-700" },
  PENDING: { label: "قيد المراجعة", cls: "bg-amber-100 text-amber-800" },
  ACCEPTED: { label: "مقبول", cls: "bg-emerald-100 text-emerald-800" },
  REJECTED: { label: "مرفوض", cls: "bg-red-100 text-red-800" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = styles[status] ?? { label: status, cls: "bg-zinc-100 text-zinc-700" };
  return <span className={`rounded-full px-3 py-1 text-xs font-medium ${s.cls}`}>{s.label}</span>;
}

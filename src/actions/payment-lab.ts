"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { parseRef } from "@/lib/format";
import { payOnce } from "@/lib/payment";

export type ConcurrencyResult =
  | {
      ok: true;
      /** عدد الدفعات المسجلة فعلياً لهذه المخالفة (يجب أن يكون 1) */
      payments: number;
      approved: number;
      duplicates: number;
      failed: number;
      receiptNo: string | null;
    }
  | { ok: false; error: "invalid" | "notfound" | "blocked" };

/**
 * مختبر التزامن: يطلق طلبي سداد متزامنين لنفس المخالفة داخل الخادم
 * (طلبات Server Actions من المتصفح تُنفَّذ بالتتابع، لذا التزامن الحقيقي يتم هنا).
 * يستخدم نفس منطق السداد الفعلي، فالنتيجة دفعة واحدة وسجل DUPLICATE_PAYMENT_ATTEMPT للثانية.
 */
export async function runConcurrentPaymentTest(refInput: string): Promise<ConcurrencyResult> {
  const user = await requireRole("CITIZEN");
  const id = parseRef(String(refInput ?? ""));
  if (!id) return { ok: false, error: "invalid" };

  const settled = await Promise.allSettled([payOnce(id, user), payOnce(id, user)]);
  const results = settled.flatMap((s) => (s.status === "fulfilled" ? [s.value] : []));
  const failed = settled.length - results.length;

  const errors = results.filter((r) => "error" in r);
  if (errors.length === results.length && results.length > 0) {
    const first = errors[0];
    return { ok: false, error: "error" in first ? first.error : "invalid" };
  }

  const ok = results.flatMap((r) => ("receiptNo" in r ? [r] : []));
  const payments = await db.payment.count({ where: { violationId: id } });
  return {
    ok: true,
    payments,
    approved: ok.filter((r) => !r.duplicate).length,
    duplicates: ok.filter((r) => r.duplicate).length,
    failed,
    receiptNo: ok[0]?.receiptNo ?? null,
  };
}


/** منطق السداد (Idempotent) — منقول كما هو من actions/citizen.ts ليُستخدم أيضاً في مختبر التزامن */
import { Prisma } from "@/generated/prisma/client";
import type { SessionUser } from "./auth-personas";
import { db } from "./db";
import { logAudit } from "./audit";
import { formatRef } from "./format";
import { newReceiptNo, signReceipt } from "./receipt";

export type PayResult =
  | { receiptNo: string; duplicate: boolean }
  | { error: "notfound" | "blocked" };

/**
 * السداد (Idempotent): لكل مخالفة دفعة واحدة فقط.
 * إعادة الطلب تُرجع نفس الإيصال دون أي خصم جديد.
 */
async function pay(id: number, user: SessionUser): Promise<PayResult> {
  const actor = `${user.name} (${user.badgeOrPlate})`;
  return db.$transaction(async (tx): Promise<PayResult> => {
    const v = await tx.violation.findUnique({ where: { id }, include: { payment: true } });
    // المخالفة يجب أن تخص مركبة المواطن الموثّق
    if (!v || v.plate !== user.badgeOrPlate) return { error: "notfound" };
    const ref = formatRef(id);

    if (v.payment) {
      await logAudit(tx, {
        action: "DUPLICATE_PAYMENT_ATTEMPT",
        refId: ref,
        actor,
        details: { receiptNo: v.payment.receiptNo },
      });
      return { receiptNo: v.payment.receiptNo, duplicate: true };
    }
    if (v.status !== "UNPAID") return { error: "blocked" };

    const receiptNo = newReceiptNo();
    const paidAt = new Date();
    await tx.payment.create({
      data: {
        violationId: id,
        receiptNo,
        amount: v.amount,
        paidAt,
        signature: signReceipt({ receiptNo, ref, amount: v.amount, paidAt }),
      },
    });
    await tx.violation.update({ where: { id }, data: { status: "PAID" } });
    await logAudit(tx, {
      action: "PAYMENT_SUCCEEDED",
      refId: ref,
      actor,
      details: { receiptNo, amount: v.amount },
    });
    return { receiptNo, duplicate: false };
  });
}

/** طلبان متزامنان: الثاني يفشل بقيد الفريد (P2002) فنعيد المحاولة ليرى الدفعة الأولى */
export async function payOnce(id: number, user: SessionUser): Promise<PayResult> {
  try {
    return await pay(id, user);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return pay(id, user);
    throw e;
  }
}

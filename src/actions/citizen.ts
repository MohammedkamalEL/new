"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/auth";
import type { SessionUser } from "@/lib/auth-personas";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { formatRef, parseRef } from "@/lib/format";
import { newReceiptNo, signReceipt } from "@/lib/receipt";

type PayResult =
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
async function payOnce(id: number, user: SessionUser): Promise<PayResult> {
  try {
    return await pay(id, user);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return pay(id, user);
    throw e;
  }
}

export async function payViolation(formData: FormData) {
  const user = await requireRole("CITIZEN");
  const id = parseRef(String(formData.get("ref") ?? ""));
  if (!id) redirect("/citizen");

  const simulateDrop = formData.get("simulateDrop") === "on";
  const back = `/citizen/${formatRef(id)}`;
  const result = await payOnce(id, user);

  if ("error" in result) redirect(`${back}?error=${result.error}`);

  // محاكي انقطاع الاتصال: الدفع تم في الخادم لكن الرد لم يصل للمستخدم
  if (simulateDrop && !result.duplicate) redirect(`${back}?error=network`);

  redirect(`/receipt/${result.receiptNo}${result.duplicate ? "?dup=1" : ""}`);
}

export async function submitObjection(formData: FormData) {
  const user = await requireRole("CITIZEN");
  const id = parseRef(String(formData.get("ref") ?? ""));
  if (!id) redirect("/citizen");

  const reason = String(formData.get("reason") ?? "").trim();
  const back = `/citizen/${formatRef(id)}`;
  if (reason.length < 10) redirect(`${back}?error=short`);

  const ok = await db.$transaction(async (tx) => {
    const v = await tx.violation.findUnique({ where: { id } });
    if (!v || v.plate !== user.badgeOrPlate || v.status !== "UNPAID") return false;
    await tx.objection.create({ data: { violationId: id, reason } });
    await tx.violation.update({ where: { id }, data: { status: "DISPUTED" } });
    await logAudit(tx, {
      action: "OBJECTION_SUBMITTED",
      refId: formatRef(id),
      actor: `${user.name} (${user.badgeOrPlate})`,
      details: { reason },
    });
    return true;
  });

  redirect(ok ? `${back}?objected=1` : `${back}?error=blocked`);
}

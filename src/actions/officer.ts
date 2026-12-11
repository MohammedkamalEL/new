"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { formatRef, normalizePlate } from "@/lib/format";

/**
 * تسجيل مخالفة. المبلغ لا يُقرأ من الفورم أبداً:
 * يُجلب من جدول الرسوم ويُقفل داخل المخالفة.
 */
export async function createViolation(formData: FormData) {
  const plate = normalizePlate(String(formData.get("plate") ?? ""));
  const officer = String(formData.get("officer") ?? "").trim();
  const fineTypeId = Number(formData.get("fineTypeId"));

  if (!plate || !officer || !Number.isInteger(fineTypeId)) {
    redirect("/officer?error=missing");
  }

  const fine = await db.fineType.findUnique({ where: { id: fineTypeId } });
  if (!fine) redirect("/officer?error=missing");

  const violation = await db.$transaction(async (tx) => {
    const v = await tx.violation.create({
      data: { plate, fineTypeId: fine.id, amount: fine.amount, officer },
    });
    await logAudit(tx, {
      action: "VIOLATION_CREATED",
      refId: formatRef(v.id),
      actor: officer,
      details: { plate, fine: fine.nameAr, amount: fine.amount },
    });
    return v;
  });

  redirect(`/officer?created=${formatRef(violation.id)}`);
}

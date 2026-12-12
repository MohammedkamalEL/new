"use server";

import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { getSession } from "@/lib/auth";
import { formatRef, normalizePlate } from "@/lib/format";

export type DraftSyncResult =
  | { ok: true; ref: string }
  | { ok: false; error: "unauthorized" | "invalid" };

/**
 * مزامنة مسودة محلية: نفس منطق createViolation لكن تعيد الرقم المرجعي
 * بدل التحويل. الرقم والتجزئة يُولَّدان في الخادم فقط، والمبلغ يُجلب من جدول الرسوم.
 */
export async function syncViolationDraft(input: {
  plate: string;
  fineTypeId: number;
  observedAt: string;
}): Promise<DraftSyncResult> {
  const user = await getSession();
  if (!user || user.role !== "OFFICER") return { ok: false, error: "unauthorized" };

  const plate = normalizePlate(String(input?.plate ?? ""));
  const fineTypeId = Number(input?.fineTypeId);
  if (!plate || plate.length > 12 || !Number.isInteger(fineTypeId)) return { ok: false, error: "invalid" };

  const fine = await db.fineType.findUnique({ where: { id: fineTypeId } });
  if (!fine) return { ok: false, error: "invalid" };

  const observed = new Date(String(input?.observedAt ?? ""));
  const observedAtClient = Number.isNaN(observed.getTime()) ? null : observed.toISOString();
  const officer = `${user.name} (${user.badgeOrPlate})`;

  const violation = await db.$transaction(async (tx) => {
    const v = await tx.violation.create({
      data: { plate, fineTypeId: fine.id, amount: fine.amount, officer },
    });
    await logAudit(tx, {
      action: "VIOLATION_CREATED",
      refId: formatRef(v.id),
      actor: officer,
      details: { plate, fine: fine.nameAr, amount: fine.amount, offlineDraft: true, observedAtClient },
    });
    return v;
  });

  return { ok: true, ref: formatRef(violation.id) };
}

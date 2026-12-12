"use server";

import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { formatRef, parseRef } from "@/lib/format";
import { payOnce } from "@/lib/payment";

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
      // معرّف SudaPass التجريبي يُضاف للتفاصيل فقط؛ الإجراء وحقول قاعدة البيانات دون تغيير
      details: user.sudapassId ? { reason, sudapassId: user.sudapassId, authMethod: "SUDAPASS_SIMULATED" } : { reason },
    });
    return true;
  });

  redirect(ok ? `${back}?objected=1` : `${back}?error=blocked`);
}

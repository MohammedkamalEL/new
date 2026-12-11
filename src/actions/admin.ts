"use server";

import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { formatRef } from "@/lib/format";

/** البت في اعتراض: يتغير وضع المخالفة فقط، ولا يُحذف أي سجل */
export async function resolveObjection(formData: FormData) {
  const user = await requireRole("ADMIN");
  const id = Number(formData.get("id"));
  const decision = String(formData.get("decision"));
  const reply = String(formData.get("reply") ?? "").trim();

  if (!Number.isInteger(id) || !reply || (decision !== "ACCEPTED" && decision !== "REJECTED")) {
    redirect("/admin/objections");
  }

  await db.$transaction(async (tx) => {
    const o = await tx.objection.findUnique({ where: { id } });
    if (!o || o.status !== "PENDING") return;

    await tx.objection.update({
      where: { id },
      data: { status: decision, adminReply: reply, resolvedAt: new Date() },
    });
    // مقبول -> المخالفة ملغاة، مرفوض -> تعود غير مدفوعة
    await tx.violation.update({
      where: { id: o.violationId },
      data: { status: decision === "ACCEPTED" ? "CANCELLED" : "UNPAID" },
    });
    await logAudit(tx, {
      action: decision === "ACCEPTED" ? "OBJECTION_ACCEPTED" : "OBJECTION_REJECTED",
      refId: formatRef(o.violationId),
      actor: `${user.name} [${user.verifiedMethod}]`,
      details: { objectionId: id, reply },
    });
  });

  redirect("/admin/objections");
}

import { createHash } from "node:crypto";
import type { Prisma } from "../generated/prisma/client";
import { db } from "./db";

type Tx = Prisma.TransactionClient;

export type AuditAction =
  | "VIOLATION_CREATED"
  | "PAYMENT_SUCCEEDED"
  | "DUPLICATE_PAYMENT_ATTEMPT"
  | "OBJECTION_SUBMITTED"
  | "OBJECTION_ACCEPTED"
  | "OBJECTION_REJECTED"
  | "AUTH_LOGIN";

export const actionLabels: Record<string, string> = {
  VIOLATION_CREATED: "تسجيل مخالفة",
  PAYMENT_SUCCEEDED: "سداد ناجح",
  DUPLICATE_PAYMENT_ATTEMPT: "محاولة دفع مكررة (تم منعها)",
  OBJECTION_SUBMITTED: "تقديم اعتراض",
  OBJECTION_ACCEPTED: "قبول اعتراض",
  OBJECTION_REJECTED: "رفض اعتراض",
  AUTH_LOGIN: "تسجيل دخول موثّق",
};

const GENESIS = "GENESIS";

function hashEntry(e: {
  prevHash: string;
  action: string;
  refId: string;
  actor: string;
  details: string;
  createdAt: Date;
}) {
  return createHash("sha256")
    .update([e.prevHash, e.action, e.refId, e.actor, e.details, e.createdAt.toISOString()].join("|"))
    .digest("hex");
}

/**
 * يضيف سجلاً جديداً فقط (لا يوجد تعديل أو حذف في أي مكان بالتطبيق).
 * كل سجل يحمل تجزئة السجل الذي قبله، فأي تلاعب يكسر السلسلة.
 * يجب استدعاؤها داخل db.$transaction.
 */
export async function logAudit(
  tx: Tx,
  input: { action: AuditAction; refId: string; actor: string; details?: Record<string, unknown> },
) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(7001)`; // ترتيب السلسلة عند التزامن
  const last = await tx.auditLog.findFirst({ orderBy: { id: "desc" }, select: { hash: true } });
  const prevHash = last?.hash ?? GENESIS;
  const createdAt = new Date();
  const details = JSON.stringify(input.details ?? {});
  const hash = hashEntry({ prevHash, action: input.action, refId: input.refId, actor: input.actor, details, createdAt });
  await tx.auditLog.create({
    data: { action: input.action, refId: input.refId, actor: input.actor, details, prevHash, hash, createdAt },
  });
}

/** يتحقق من سلامة سلسلة السجلات من البداية */
export async function verifyChain(): Promise<{ ok: boolean; brokenAtId?: number }> {
  const logs = await db.auditLog.findMany({ orderBy: { id: "asc" } });
  let prev = GENESIS;
  for (const l of logs) {
    if (l.prevHash !== prev || l.hash !== hashEntry({ ...l, prevHash: prev })) {
      return { ok: false, brokenAtId: l.id };
    }
    prev = l.hash;
  }
  return { ok: true };
}

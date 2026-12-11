import { db } from "./db";
import { formatRef } from "./format";
import { signReceipt } from "./receipt";

export type Finding = { title: string; detail: string };

const HOUR = 60 * 60 * 1000;

/** كشف العمليات المشبوهة: مخالفات متقاربة لنفس المركبة + محاولات دفع مكررة */
export async function detectAnomalies(): Promise<Finding[]> {
  const [violations, dupLogs] = await Promise.all([
    db.violation.findMany({
      orderBy: { occurredAt: "desc" },
      take: 1000,
      select: { id: true, plate: true, occurredAt: true },
    }),
    db.auditLog.findMany({ where: { action: "DUPLICATE_PAYMENT_ATTEMPT" }, select: { refId: true } }),
  ]);

  const findings: Finding[] = [];

  const byPlate = new Map<string, { id: number; at: number }[]>();
  for (const v of violations) {
    const list = byPlate.get(v.plate) ?? [];
    list.push({ id: v.id, at: v.occurredAt.getTime() });
    byPlate.set(v.plate, list);
  }
  for (const [plate, list] of byPlate) {
    list.sort((a, b) => a.at - b.at);
    const close = new Set<number>();
    for (let i = 1; i < list.length; i++) {
      if (list[i].at - list[i - 1].at <= HOUR) {
        close.add(list[i - 1].id);
        close.add(list[i].id);
      }
    }
    if (close.size > 0) {
      findings.push({
        title: `مخالفات متقاربة للمركبة ${plate}`,
        detail: `${close.size} مخالفات خلال ساعة: ${[...close].map(formatRef).join("، ")}`,
      });
    }
  }

  const dupCount = new Map<string, number>();
  for (const l of dupLogs) dupCount.set(l.refId, (dupCount.get(l.refId) ?? 0) + 1);
  for (const [ref, n] of dupCount) {
    findings.push({ title: `محاولات دفع مكررة للمرجع ${ref}`, detail: `${n} محاولة تم رفضها بدون خصم إضافي` });
  }

  return findings;
}

/** فحص سلامة البيانات: أي تغيير أو إخفاء لمخالفة يظهر هنا */
export async function checkIntegrity(): Promise<string[]> {
  const [violations, createdLogs] = await Promise.all([
    db.violation.findMany({ include: { payment: true } }),
    db.auditLog.findMany({ where: { action: "VIOLATION_CREATED" } }),
  ]);

  const issues: string[] = [];
  const recorded = new Map<string, { amount?: number }>();
  for (const l of createdLogs) {
    try {
      recorded.set(l.refId, JSON.parse(l.details));
    } catch {
      issues.push(`${l.refId}: تفاصيل سجل التدقيق تالفة`);
    }
  }

  const existing = new Set<string>();
  for (const v of violations) {
    const ref = formatRef(v.id);
    existing.add(ref);
    const rec = recorded.get(ref);
    if (!rec) issues.push(`${ref}: لا يوجد سجل تدقيق لإنشائها`);
    else if (rec.amount !== v.amount) {
      issues.push(`${ref}: المبلغ الحالي (${v.amount}) يختلف عن المبلغ المسجل وقت الإنشاء (${rec.amount})`);
    }
    if (v.payment) {
      const expected = signReceipt({
        receiptNo: v.payment.receiptNo,
        ref,
        amount: v.amount,
        paidAt: v.payment.paidAt,
      });
      if (v.payment.amount !== v.amount || v.payment.signature !== expected) {
        issues.push(`${ref}: بيانات الإيصال ${v.payment.receiptNo} لا تطابق التوقيع`);
      }
    }
  }
  for (const ref of recorded.keys()) {
    if (!existing.has(ref)) issues.push(`${ref}: مخالفة محذوفة من الجدول لكن أثرها باقٍ في السجل`);
  }
  return issues;
}

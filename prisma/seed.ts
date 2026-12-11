import "dotenv/config";
import { db } from "../src/lib/db";
import { logAudit } from "../src/lib/audit";
import { formatRef } from "../src/lib/format";

const FINES = [
  { code: "SPEED", nameAr: "تجاوز السرعة", amount: 50000 },
  { code: "RED_LIGHT", nameAr: "قطع الإشارة الحمراء", amount: 75000 },
  { code: "SEATBELT", nameAr: "عدم ربط حزام الأمان", amount: 20000 },
  { code: "PARKING", nameAr: "الوقوف الممنوع", amount: 30000 },
  { code: "PHONE", nameAr: "استخدام الهاتف أثناء القيادة", amount: 25000 },
  { code: "NO_LICENSE", nameAr: "القيادة بدون رخصة", amount: 100000 },
];

async function main() {
  for (const f of FINES) {
    await db.fineType.upsert({ where: { code: f.code }, update: {}, create: f });
  }

  if ((await db.violation.count()) > 0) {
    console.log("البيانات موجودة مسبقاً — تم تخطي المخالفات التجريبية.");
    return;
  }

  const samples = [
    { plate: "خ1234", code: "SPEED", officer: "ضابط 1001" },
    { plate: "ب5678", code: "RED_LIGHT", officer: "ضابط 1002" },
  ];

  for (const s of samples) {
    const fine = await db.fineType.findUniqueOrThrow({ where: { code: s.code } });
    await db.$transaction(async (tx) => {
      const v = await tx.violation.create({
        data: { plate: s.plate, fineTypeId: fine.id, amount: fine.amount, officer: s.officer },
      });
      await logAudit(tx, {
        action: "VIOLATION_CREATED",
        refId: formatRef(v.id),
        actor: s.officer,
        details: { plate: v.plate, fine: fine.nameAr, amount: v.amount },
      });
    });
  }
  console.log("تم إنشاء البيانات التجريبية: TRF-1001 و TRF-1002");
}

main().finally(() => db.$disconnect());

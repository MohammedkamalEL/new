import { describe, expect, it } from "vitest";
import { SUDAPASS_ACCOUNTS, findCitizen, findSudaPassCitizen } from "./auth-personas";

describe("findSudaPassCitizen", () => {
  it("يبني جلسة مواطن موثّقة عبر SudaPass من الحساب التجريبي", () => {
    expect(findSudaPassCitizen("SP-DEMO-1234")).toEqual({
      id: "SP-DEMO-1234",
      role: "CITIZEN",
      name: "أحمد الطيب",
      badgeOrPlate: "خ1234",
      verifiedMethod: "SUDAPASS",
      sudapassId: "SP-DEMO-1234",
    });
  });

  it("يتجاهل المسافات حول المعرّف ويرفض أي معرّف غير معروف", () => {
    expect(findSudaPassCitizen("  SP-DEMO-5678 ")?.badgeOrPlate).toBe("ب5678");
    expect(findSudaPassCitizen("")).toBeNull();
    expect(findSudaPassCitizen("خ1234")).toBeNull();
    expect(findSudaPassCitizen("SP-DEMO-0000")).toBeNull();
  });

  it("لوحات الحسابات التجريبية تطابق بيانات البذرة (prisma/seed.ts)", () => {
    expect(SUDAPASS_ACCOUNTS.map((a) => a.plate)).toEqual(["خ1234", "ب5678"]);
  });
});

describe("المسار الحالي لا يتأثر", () => {
  it("findCitizen ما زال يقبل رقم المركبة مع الرمز 0000", () => {
    expect(findCitizen("خ 1234", "0000")?.verifiedMethod).toBe("OTP_PLATE");
    expect(findCitizen("خ1234", "1111")).toBeNull();
  });
});

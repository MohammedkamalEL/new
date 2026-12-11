import { normalizePlate } from "./format";

export type UserRole = "OFFICER" | "ADMIN" | "CITIZEN";
export type VerifiedMethod = "MILITARY_CARD" | "FACE_ID" | "OTP_PLATE";

export type SessionUser = {
  id: string;
  role: UserRole;
  name: string;
  /** رقم الشارة للضابط/المدير، ورقم المركبة للمواطن */
  badgeOrPlate: string;
  verifiedMethod: VerifiedMethod;
};

export const methodLabels: Record<VerifiedMethod, string> = {
  MILITARY_CARD: "البطاقة العسكرية",
  FACE_ID: "بصمة الوجه",
  OTP_PLATE: "رمز التحقق + رقم المركبة",
};

export const roleLabels: Record<UserRole, string> = {
  OFFICER: "رجل مرور",
  ADMIN: "إدارة / رقابة",
  CITIZEN: "مواطن",
};

export const roleHome: Record<UserRole, string> = {
  OFFICER: "/officer",
  ADMIN: "/admin",
  CITIZEN: "/citizen",
};

/** رمز التحقق التجريبي (محاكاة فقط — لا يوجد إرسال حقيقي) */
export const DEMO_OTP = "0000";

type OfficerPersona = { id: string; name: string; card: string; pin: string };
type CitizenPersona = { id: string; plate: string; phone: string; name: string };

export const DEMO_PERSONAS = {
  officers: [
    { id: "OFF-1001", name: "ملازم أول / أحمد التجاني", card: "MIL-1001", pin: "1234" },
    { id: "OFF-1002", name: "رقيب / عثمان الحسن", card: "MIL-1002", pin: "1234" },
  ] satisfies OfficerPersona[],
  admin: {
    id: "ADM-01",
    name: "العقيد / طارق المهدي (مدير الرقابة)",
    key: "ADMIN-99",
  },
  citizens: [
    { id: "CIT-1234", plate: "خ1234", phone: "0912345678", name: "مواطن — خ1234" },
    { id: "CIT-5678", plate: "ب5678", phone: "0998765432", name: "مواطن — ب5678" },
  ] satisfies CitizenPersona[],
};

/** MIL-1001 أو 1001 → MIL-1001 */
export function normalizeCard(input: string) {
  const s = input.trim().toUpperCase().replace(/\s+/g, "");
  return /^\d+$/.test(s) ? `MIL-${s}` : s;
}

export function findOfficer(card: string, pin: string): SessionUser | null {
  const p = DEMO_PERSONAS.officers.find((o) => o.card === normalizeCard(card));
  if (!p || p.pin !== pin.trim()) return null;
  return { id: p.id, role: "OFFICER", name: p.name, badgeOrPlate: p.card, verifiedMethod: "MILITARY_CARD" };
}

export function adminSession(): SessionUser {
  const a = DEMO_PERSONAS.admin;
  return { id: a.id, role: "ADMIN", name: a.name, badgeOrPlate: a.key, verifiedMethod: "FACE_ID" };
}

/** أي رقم مركبة مسموح مع الرمز 0000 */
export function findCitizen(plateInput: string, otp: string): SessionUser | null {
  const plate = normalizePlate(plateInput);
  if (!plate || plate.length > 12 || otp.trim() !== DEMO_OTP) return null;
  const p = DEMO_PERSONAS.citizens.find((c) => c.plate === plate);
  return {
    id: p?.id ?? `CIT-${plate}`,
    role: "CITIZEN",
    name: p?.name ?? `مواطن — ${plate}`,
    badgeOrPlate: plate,
    verifiedMethod: "OTP_PLATE",
  };
}

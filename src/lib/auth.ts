import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { SessionUser, UserRole } from "./auth-personas";

export const SESSION_COOKIE = "haqak_session";
export const SESSION_MAX_AGE = 60 * 60 * 8; // 8 ساعات

const roles: UserRole[] = ["OFFICER", "ADMIN", "CITIZEN"];

const secret = () => process.env.AUTH_SECRET ?? process.env.RECEIPT_SECRET ?? "dev-only-secret";
const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

/** الرمز = Base64URL(JSON) + "." + HMAC-SHA256 */
export function signSession(user: SessionUser): string {
  const body = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + SESSION_MAX_AGE * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifySessionToken(token: string | undefined | null): SessionUser | null {
  if (!token) return null;
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return null;

  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<SessionUser> & { exp?: number };
    if (typeof p.exp !== "number" || p.exp < Date.now()) return null;
    if (!p.id || !p.name || !p.badgeOrPlate || !p.verifiedMethod || !roles.includes(p.role as UserRole)) return null;
    return {
      id: p.id,
      role: p.role as UserRole,
      name: p.name,
      badgeOrPlate: p.badgeOrPlate,
      verifiedMethod: p.verifiedMethod,
      ...(typeof p.sudapassId === "string" && p.sudapassId ? { sudapassId: p.sudapassId } : {}),
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  // الجلسة تعتمد على الوقت (انتهاء الصلاحية)، فتُقرأ عند الطلب فقط وليس أثناء التوليد المسبق
  await connection();
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/** يعيد المستخدم أو يحوّل لصفحة الدخول */
export async function requireRole(allowed: UserRole | UserRole[]): Promise<SessionUser> {
  const user = await getSession();
  const list = Array.isArray(allowed) ? allowed : [allowed];
  if (!user || !list.includes(user.role)) redirect("/login?error=unauthorized");
  return user;
}

"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession } from "@/lib/auth";
import { adminSession, findCitizen, findOfficer, findSudaPassCitizen, roleHome, type SessionUser, type UserRole } from "@/lib/auth-personas";

/** مسار داخلي فقط (يمنع التحويل لمواقع خارجية) */
function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "";
}

function authenticate(role: string, f: FormData): SessionUser | null {
  const get = (k: string) => String(f.get(k) ?? "");
  if (role === "OFFICER") return findOfficer(get("card"), get("pin"));
  if (role === "ADMIN") return get("biometric") === "ok" ? adminSession() : null;
  if (role === "CITIZEN") {
    // مسار SudaPass (محاكاة) يعمل بالتوازي مع مسار رقم المركبة + الرمز
    const sp = get("sudapass");
    return sp ? findSudaPassCitizen(sp) : findCitizen(get("plate"), get("otp"));
  }
  return null;
}

/** دخول موحّد (محاكاة): يتحقق من البيانات التجريبية ثم يوقّع الجلسة */
export async function loginWithDigitalId(formData: FormData) {
  const role = String(formData.get("role") ?? "");
  const next = safeNext(String(formData.get("next") ?? ""));
  const user = authenticate(role, formData);

  if (!user) {
    const q = new URLSearchParams({ role: role || "OFFICER", error: "invalid" });
    if (next) q.set("next", next);
    redirect(`/login?${q}`);
  }

  (await cookies()).set(SESSION_COOKIE, signSession(user), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE,
  });

  await db.$transaction((tx) =>
    logAudit(tx, {
      action: "AUTH_LOGIN",
      refId: user.id,
      actor: `${user.name} (${user.badgeOrPlate})`,
      details: {
        role: user.role,
        method: user.verifiedMethod,
        ...(user.sudapassId ? { sudapassId: user.sudapassId, simulated: true } : {}),
      },
    }),
  );

  // لا نحوّل لمسار دور آخر
  const allowedNext = next && next.startsWith(roleHome[user.role as UserRole]) ? next : "";
  redirect(allowedNext || roleHome[user.role]);
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

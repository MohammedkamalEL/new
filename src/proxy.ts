import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import type { UserRole } from "@/lib/auth-personas";

const protectedAreas: { prefix: string; role: UserRole }[] = [
  { prefix: "/officer", role: "OFFICER" },
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/citizen", role: "CITIZEN" },
];

/** حارس الوصول (Next 16: proxy.ts بدل middleware.ts). الصفحات العامة: / و /login و /verify و /receipt */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const area = protectedAreas.find((a) => pathname === a.prefix || pathname.startsWith(`${a.prefix}/`));
  if (!area) return NextResponse.next();

  const user = verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (user?.role === area.role) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", pathname + (search ?? ""));
  url.searchParams.set("reason", "forbidden");
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/officer/:path*", "/admin/:path*", "/citizen/:path*"],
};

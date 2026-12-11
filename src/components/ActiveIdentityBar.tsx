import Link from "next/link";
import { logoutAction } from "@/actions/auth";
import { methodLabels, roleLabels, type SessionUser } from "@/lib/auth-personas";
import { Icon } from "./icons";

/** شارة الهوية النشطة + تبديل/خروج */
export function ActiveIdentityBar({ user }: { user: SessionUser }) {
  return (
    <div className="flex items-center gap-2 pb-2 sm:pb-0">
      <div className="flex min-w-0 items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 ring-1 ring-emerald-200">
        <Icon name="shieldCheck" className="size-4 shrink-0 text-emerald-700" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-xs font-bold text-emerald-950">{user.name}</p>
          <p className="truncate text-[11px] text-emerald-800">
            {roleLabels[user.role]} · {methodLabels[user.verifiedMethod]}
          </p>
        </div>
      </div>
      <Link href="/login" className="rounded-lg px-2 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100">
        تبديل
      </Link>
      <form action={logoutAction}>
        <button
          type="submit"
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
        >
          <Icon name="logOut" className="size-4" />
          خروج
        </button>
      </form>
    </div>
  );
}

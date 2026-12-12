import { logoutAction } from "@/actions/auth";
import type { SessionUser } from "@/lib/auth-personas";
import { Icon } from "./icons";

/** بطاقة هوية مختصرة تظهر في صفحة المواطن عند الدخول عبر SudaPass (محاكاة) */
export function SudaPassIdentityCard({ user }: { user: SessionUser }) {
  if (user.verifiedMethod !== "SUDAPASS" || !user.sudapassId) return null;

  return (
    <section
      aria-label="هوية SudaPass"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-sky-200 bg-sky-50/80 p-4 shadow-sm"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sky-900 text-lg font-bold text-sky-50">
        {user.name.charAt(0)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-sky-950">{user.name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sky-900">
          <span className="inline-flex items-center gap-1 font-semibold">
            <Icon name="shieldCheck" className="size-4" />
            متصل عبر SudaPass · هوية موثّقة
          </span>
          <span>
            المركبة <bdi className="font-semibold tabular-nums">{user.badgeOrPlate}</bdi>
          </span>
          <bdi dir="ltr" className="tabular-nums text-sky-800/70">
            {user.sudapassId}
          </bdi>
        </p>
      </div>
      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-300">
        محاكاة للعرض
      </span>
      <form action={logoutAction}>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-50"
        >
          <Icon name="logOut" className="size-4" />
          خروج من SudaPass
        </button>
      </form>
    </section>
  );
}

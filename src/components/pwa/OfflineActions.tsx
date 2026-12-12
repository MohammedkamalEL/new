"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Icon } from "../icons";
import { getDraftsRaw, parseDrafts, subscribeDrafts } from "@/lib/offline-drafts";
import { useOnline } from "./useOnline";

/** أزرار صفحة عدم الاتصال. الرابط يعمل حتى قبل تحميل JavaScript */
export function OfflineActions() {
  const online = useOnline();
  const raw = useSyncExternalStore(subscribeDrafts, getDraftsRaw, () => "[]");
  const drafts = useMemo(() => parseDrafts(raw), [raw]);

  return (
    <div className="space-y-4">
      <a
        href="/"
        onClick={(e) => {
          e.preventDefault();
          if (navigator.onLine) window.location.reload();
        }}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
      >
        <Icon name="refresh" className="size-4" />
        إعادة المحاولة
      </a>
      <p className="text-sm text-zinc-600" role="status">
        {online ? "عاد الاتصال — يمكنك إعادة المحاولة الآن." : "لا يزال الجهاز غير متصل بالإنترنت."}
      </p>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="flex items-center gap-2 font-bold">
          <Icon name="save" className="size-4" />
          المسودات المحفوظة على هذا الجهاز: <span className="tabular-nums">{drafts.length}</span>
        </p>
        <p className="mt-1 leading-relaxed">
          {drafts.length
            ? "تبقى المسودات محفوظة بأمان، وتُرسل للخادم من صفحة رجل المرور بزر «مزامنة وإرسال الكل» عند عودة الاتصال."
            : "لا توجد مسودات معلّقة."}
        </p>
        <a href="/officer" className="mt-2 inline-flex items-center gap-1 font-semibold underline">
          الذهاب إلى صفحة رجل المرور (عند توفر الاتصال)
        </a>
      </div>
    </div>
  );
}

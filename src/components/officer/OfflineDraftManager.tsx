"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { syncViolationDraft } from "@/actions/offline";
import { formatDate } from "@/lib/format";
import {
  addToDrafts,
  getDraftsRaw,
  newDraftId,
  parseDrafts,
  removeFromDrafts,
  subscribeDrafts,
  writeDrafts,
  type ViolationDraft,
} from "@/lib/offline-drafts";
import { CopyButton } from "../CopyButton";
import { FineSelect } from "../FineSelect";
import { Icon } from "../icons";
import { SubmitButton } from "../SubmitButton";
import { useOnline } from "../pwa/useOnline";
import { Alert, Card, Field, inputClass } from "../ui";

type Fine = { id: number; nameAr: string; amount: number };
type SyncRow = { id: string; plate: string; ref?: string; error?: string };

const errorText = {
  unauthorized: "انتهت الجلسة — سجّل الدخول من جديد ثم أعد المزامنة.",
  invalid: "بيانات المسودة غير صالحة (قد يكون نوع المخالفة غير موجود). احذفها وأعد التسجيل.",
  network: "تعذّر الاتصال بالخادم — بقيت المسودة محفوظة.",
} as const;

/**
 * نموذج تسجيل المخالفة + قائمة المسودات المحلية.
 * عند انقطاع الإنترنت تُحفظ البيانات الخام فقط؛ الرقم المرجعي والتوقيع يصدران من الخادم عند المزامنة.
 */
export function OfflineDraftManager({
  fines,
  officerLabel,
  action,
}: {
  fines: Fine[];
  officerLabel: string;
  action: (formData: FormData) => void | Promise<void>;
}) {
  const router = useRouter();
  const online = useOnline();
  const raw = useSyncExternalStore(subscribeDrafts, getDraftsRaw, () => "[]");
  const drafts = useMemo(() => parseDrafts(raw), [raw]);
  const formRef = useRef<HTMLFormElement>(null);
  const busy = useRef(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [results, setResults] = useState<SyncRow[]>([]);

  function saveDraft(form: HTMLFormElement) {
    const fd = new FormData(form);
    const plate = String(fd.get("plate") ?? "").trim();
    const fineTypeId = Number(fd.get("fineTypeId"));
    const fine = fines.find((f) => f.id === fineTypeId);
    if (!plate || !fine) {
      setNotice("أدخل رقم المركبة واختر نوع المخالفة أولاً.");
      return;
    }
    const draft: ViolationDraft = {
      id: newDraftId(),
      plate,
      fineTypeId,
      fineName: fine.nameAr,
      officer: officerLabel,
      observedAt: new Date().toISOString(),
    };
    writeDrafts(addToDrafts(parseDrafts(getDraftsRaw()), draft));
    const plateInput = form.elements.namedItem("plate");
    if (plateInput instanceof HTMLInputElement) plateInput.value = "";
    setResults([]);
    setNotice(`تم حفظ المخالفة (${plate}) كمسودة محلية. ستُرسل عند المزامنة ولم يُصدر لها رقم مرجعي بعد.`);
  }

  async function syncAll() {
    if (busy.current || !navigator.onLine) return;
    busy.current = true;
    setSyncing(true);
    setNotice(null);
    const out: SyncRow[] = [];
    try {
      for (const d of parseDrafts(getDraftsRaw())) {
        try {
          const r = await syncViolationDraft({ plate: d.plate, fineTypeId: d.fineTypeId, observedAt: d.observedAt });
          if (r.ok) {
            // نحذف المسودة فور نجاح تسجيلها في الخادم
            writeDrafts(removeFromDrafts(parseDrafts(getDraftsRaw()), d.id));
            out.push({ id: d.id, plate: d.plate, ref: r.ref });
          } else {
            out.push({ id: d.id, plate: d.plate, error: errorText[r.error] });
            if (r.error === "unauthorized") break;
          }
        } catch {
          out.push({ id: d.id, plate: d.plate, error: errorText.network });
          break; // لا نكمل مع شبكة منقطعة
        }
      }
    } finally {
      setResults(out);
      setSyncing(false);
      busy.current = false;
      router.refresh();
    }
  }

  const removeDraft = (id: string) => writeDrafts(removeFromDrafts(parseDrafts(getDraftsRaw()), id));

  return (
    <div className="space-y-4">
      {(drafts.length > 0 || results.length > 0) && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-bold text-amber-950">
              <Icon name="save" className="size-5" />
              مسودات معلّقة بانتظار المزامنة
              <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs tabular-nums">{drafts.length}</span>
            </h2>
          </div>

          {drafts.length > 0 && (
            <>
              <ul className="mt-3 space-y-2">
                {drafts.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-amber-200">
                    <div className="min-w-0">
                      <p className="font-bold tabular-nums">{d.plate}</p>
                      <p className="truncate text-xs text-zinc-600">
                        {d.fineName} · <span className="tabular-nums">{formatDate(new Date(d.observedAt))}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeDraft(d.id)}
                      aria-label={`حذف مسودة ${d.plate}`}
                      className="rounded-lg p-2 text-rose-700 hover:bg-rose-50"
                    >
                      <Icon name="trash" className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={syncAll}
                disabled={!online || syncing}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Icon name="cloudUpload" className="size-4" />
                {syncing ? "جارٍ الإرسال…" : "مزامنة وإرسال الكل الآن"}
              </button>
              {!online && <p className="mt-2 text-xs text-amber-900">الزر يعمل عند عودة الاتصال بالإنترنت.</p>}
            </>
          )}

          {results.length > 0 && (
            <ul className="mt-3 space-y-2">
              {results.map((r) => (
                <li key={r.id}>
                  {r.ref ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900 ring-1 ring-emerald-200">
                      <span>
                        {r.plate} ← <b className="tabular-nums">{r.ref}</b>
                      </span>
                      <CopyButton text={r.ref} label="نسخ" />
                    </div>
                  ) : (
                    <Alert tone="error">
                      {r.plate}: {r.error}
                    </Alert>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Card title="مخالفة جديدة" icon="plus">
        <form
          ref={formRef}
          action={action}
          onSubmit={(e) => {
            // لا إرسال دون اتصال: نحفظ مسودة محلية بدلاً من ذلك
            if (!navigator.onLine) {
              e.preventDefault();
              saveDraft(e.currentTarget);
            }
          }}
          className="space-y-4"
        >
          {notice && <Alert tone="info">{notice}</Alert>}
          <Field label="رقم المركبة">
            <input name="plate" required placeholder="مثال: خ 1234" className={inputClass} />
          </Field>
          <FineSelect fines={fines} />
          <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-200">
            <Icon name="shieldCheck" className="size-5 shrink-0 text-emerald-700" />
            <div className="min-w-0">
              <p className="text-xs text-emerald-800">الضابط (من الهوية الموثّقة)</p>
              <p className="truncate text-sm font-bold text-emerald-950">{officerLabel}</p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-zinc-500">
            المبلغ يُجلب تلقائياً من جدول الرسوم ولا يمكن تعديله، والتاريخ والوقت يُسجَّلان تلقائياً.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <SubmitButton className="sm:flex-1">تسجيل المخالفة</SubmitButton>
            <button
              type="button"
              onClick={() => formRef.current && saveDraft(formRef.current)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-amber-900 ring-1 ring-amber-300 transition-colors hover:bg-amber-50"
            >
              <Icon name="save" className="size-4" />
              حفظ كمسودة محلية
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}

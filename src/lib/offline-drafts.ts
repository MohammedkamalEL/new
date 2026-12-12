/**
 * مسودات المخالفات المحلية (تعمل في المتصفح فقط).
 * لا تُولَّد هنا أي أرقام مراجع أو توقيعات: المسودة مجرد بيانات خام
 * تُرسل لاحقاً للخادم الذي يتولى الترقيم وسلسلة التدقيق.
 */
export const DRAFTS_KEY = "haqqak_offline_violation_drafts";
export const DRAFTS_EVENT = "haqak:drafts-changed";

export type ViolationDraft = {
  id: string;
  plate: string;
  fineTypeId: number;
  fineName: string;
  officer: string;
  /** وقت الرصد حسب ساعة الجهاز (للعرض والتدقيق فقط) */
  observedAt: string;
};

export function parseDrafts(raw: string | null | undefined): ViolationDraft[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(
      (d): d is ViolationDraft =>
        !!d &&
        typeof d === "object" &&
        typeof (d as ViolationDraft).id === "string" &&
        typeof (d as ViolationDraft).plate === "string" &&
        Number.isInteger((d as ViolationDraft).fineTypeId) &&
        typeof (d as ViolationDraft).fineName === "string" &&
        typeof (d as ViolationDraft).officer === "string" &&
        typeof (d as ViolationDraft).observedAt === "string",
    );
  } catch {
    return [];
  }
}

export const addToDrafts = (list: ViolationDraft[], draft: ViolationDraft) => [...list, draft];
export const removeFromDrafts = (list: ViolationDraft[], id: string) => list.filter((d) => d.id !== id);

export function newDraftId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `d-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/* ---- التخزين (متصفح فقط، وكل الاستدعاءات محمية بـ try/catch) ---- */

export function getDraftsRaw(): string {
  try {
    return localStorage.getItem(DRAFTS_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function writeDrafts(list: ViolationDraft[]) {
  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(list));
  } catch {
    /* التخزين غير متاح (وضع خاص/ممتلئ) */
  }
  window.dispatchEvent(new Event(DRAFTS_EVENT));
}

export function subscribeDrafts(callback: () => void) {
  window.addEventListener(DRAFTS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(DRAFTS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

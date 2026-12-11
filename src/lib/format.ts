export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const REF_BASE = 1000;

/** id داخلي -> المرجع الظاهر (TRF-1001) */
export const formatRef = (id: number) => `TRF-${REF_BASE + id}`;

/** المرجع الظاهر -> id داخلي (أو null إن كان الشكل غير صحيح) */
export function parseRef(input: string): number | null {
  const m = /^TRF-(\d+)$/i.exec(input.trim());
  if (!m) return null;
  const id = Number(m[1]) - REF_BASE;
  return Number.isSafeInteger(id) && id > 0 && id < 2_147_483_647 ? id : null;
}

/** توحيد رقم المركبة: إزالة المسافات والشرطات وتحويل الأرقام العربية */
export function normalizePlate(input: string) {
  return input
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s\-_.]/g, "")
    .toUpperCase();
}

export const formatMoney = (n: number) =>
  `${new Intl.NumberFormat("en-US").format(n)} ج.س`;

const dateFormatter = new Intl.DateTimeFormat("ar-u-nu-latn", {
  timeZone: "Africa/Khartoum",
  dateStyle: "medium",
  timeStyle: "short",
});
export const formatDate = (d: Date) => dateFormatter.format(d);

export const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

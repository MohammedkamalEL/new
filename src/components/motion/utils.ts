/** يحترم إعداد المستخدم prefers-reduced-motion (يُستدعى داخل الـ effects فقط) */
export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const EASE = "power3.out";

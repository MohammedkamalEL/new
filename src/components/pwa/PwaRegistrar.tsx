"use client";

import { useEffect } from "react";

/** يسجّل عامل الخدمة في الإنتاج فقط (في التطوير يتعارض مع التحديث الفوري) */
export function PwaRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* التسجيل اختياري: التطبيق يعمل بدونه */
    });
  }, []);
  return null;
}

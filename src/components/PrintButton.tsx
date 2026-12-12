"use client";

import { Icon } from "./icons";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-900"
    >
      <Icon name="printer" className="size-4" />
      طباعة الإيصال / حفظ PDF
    </button>
  );
}

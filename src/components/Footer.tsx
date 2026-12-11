import { Icon } from "./icons";

export function Footer() {
  return (
    <footer className="no-print border-t border-zinc-200/70 bg-white/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-3 px-4 py-6 text-sm text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 font-bold text-emerald-900">
          <Icon name="badge" className="size-5" />
          حقك تعرف
        </div>
        <p className="max-w-xl leading-relaxed">
          نموذج تجريبي آمن: كل عملية تُسجَّل في سلسلة تدقيق مشفّرة (Hash Chain)، وكل إيصال يحمل توقيعاً رقمياً
          قابلاً للتحقق. البيانات المعروضة تجريبية.
        </p>
      </div>
    </footer>
  );
}

import type { ReactNode } from "react";

/** عنصر داخل StaggerGrid (للصفوف داخل الجداول أضف data-stagger-item مباشرة على <tr>) */
export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div data-stagger-item className={className}>
      {children}
    </div>
  );
}

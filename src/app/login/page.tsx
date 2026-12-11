import { Suspense } from "react";
import { DigitalIdGate } from "@/components/DigitalIdGate";
import { Loading, PageHeader } from "@/components/ui";
import { first, type SearchParams } from "@/lib/format";

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="الهوية الرقمية" subtitle="تحقّق من هويتك للدخول حسب صلاحيتك." icon="shieldCheck" />
      <Suspense fallback={<Loading />}>
        <Gate searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Gate({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const roleParam = first(sp.role);
  const role = roleParam === "ADMIN" || roleParam === "CITIZEN" ? roleParam : "OFFICER";
  const next = first(sp.next) ?? "";
  const err = first(sp.error);
  const error = err === "invalid" || err === "unauthorized" ? err : first(sp.reason) === "forbidden" ? "forbidden" : undefined;

  // اختيار الدور من المسار المطلوب
  const initialRole = next.startsWith("/admin") ? "ADMIN" : next.startsWith("/citizen") ? "CITIZEN" : role;

  return <DigitalIdGate initialRole={initialRole} next={next} error={error} />;
}

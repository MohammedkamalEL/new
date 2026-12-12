import type { Metadata } from "next";
import { OfflineActions } from "@/components/pwa/OfflineActions";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "لا يوجد اتصال" };

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="لا يوجد اتصال بالإنترنت"
        subtitle="تعذّر الوصول إلى الخادم. بياناتك المحفوظة محلياً لن تضيع."
        icon="wifiOff"
      />
      <Card>
        <OfflineActions />
      </Card>
    </div>
  );
}

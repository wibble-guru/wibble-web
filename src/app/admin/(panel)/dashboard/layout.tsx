import { Suspense } from "react";
import { DashboardTabs } from "@/components/admin/DashboardTabs";

export default function DashboardLayout({ children }: LayoutProps<"/admin/dashboard">) {
  return (
    <>
      <Suspense fallback={<div className="h-9" />}><DashboardTabs /></Suspense>
      {children}
    </>
  );
}

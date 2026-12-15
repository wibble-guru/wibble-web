import { Suspense } from "react";
import { Dashboard } from "@/components/admin/Dashboard";
import { getDashboard } from "@/lib/admin/api";
import { requireAdmin } from "@/lib/admin/session";

export const metadata = { title: "대시보드" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<div role="status" className="animate-pulse py-12 text-center text-ink-3">통계를 불러오고 있어요.</div>}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await requireAdmin();
  return <Dashboard data={await getDashboard()} />;
}

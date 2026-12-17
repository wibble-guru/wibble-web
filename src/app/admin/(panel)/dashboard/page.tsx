import { Suspense } from "react";
import { Dashboard } from "@/components/admin/Dashboard";
import { getDashboard } from "@/lib/admin/api";
import { requireAdmin } from "@/lib/admin/session";
import { ApiRequestError } from "@/lib/api/client";
import { periodSchema } from "@/lib/admin/growth-schema";
import { kst, restoredRange } from "@/lib/admin/dashboard";

type Props = PageProps<"/admin/dashboard">;

export const metadata = { title: "대시보드" };

export default function DashboardPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div role="status" className="animate-pulse py-12 text-center text-ink-3">통계를 불러오고 있어요.</div>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

function invalidRange(error: unknown) {
  if (error instanceof ApiRequestError && error.status === 400) return null;
  throw error;
}

async function Content({ searchParams }: Pick<Props, "searchParams">) {
  await requireAdmin();
  const { from, to, range, compareFrom, compareTo } = await searchParams;
  const period = periodSchema.safeParse({ from, to });
  const custom = compareFrom !== undefined || compareTo !== undefined;
  const comparison = periodSchema.safeParse({ from: compareFrom, to: compareTo });
  if (period.success) {
    let dates = comparison.data;
    let data = await getDashboard(period.data, dates).catch(invalidRange);
    if (!data && dates) {
      dates = undefined;
      data = await getDashboard(period.data).catch(invalidRange);
    }
    if (data) {
      const selected = restoredRange(range, data, data.today, kst(data.openedAt).slice(0, 10));
      return <Dashboard data={data} initialRange={selected} initialComparison={dates} invalidPeriod={custom && !dates} />;
    }
  }
  return <Dashboard data={await getDashboard()} initialRange="7" invalidPeriod={custom || from !== undefined || to !== undefined} />;
}

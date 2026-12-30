import { Suspense } from "react";
import { getInstagramReport, getPlan, listTests } from "@/lib/admin/api";
import { requireAdmin } from "@/lib/admin/session";
import Marketing from "./Marketing";
export const metadata = { title: "마케팅 분석" };
export default function InstagramPage() {
  return (
    <Suspense
      fallback={<p role="status">인스타그램 통계를 불러오고 있어요.</p>}
    >
      <Content />
    </Suspense>
  );
}
async function Content() {
  await requireAdmin();
  const [data, plan, games] = await Promise.all([
    getInstagramReport(),
    getPlan(),
    listTests(),
  ]);
  return (
    <Marketing
      data={data}
      plan={plan}
      games={games
        .filter((g) => g.status === "PUBLISHED")
        .map(({ slug, title }) => ({ slug, title }))}
    />
  );
}

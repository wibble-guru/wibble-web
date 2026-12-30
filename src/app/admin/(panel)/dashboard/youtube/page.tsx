import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin/session";
import { getYouTube } from "@/lib/admin/api";
import Channel from "./Channel";
export const metadata = { title: "유튜브 분석" };
export default function YouTubePage() {
  return (
    <Suspense fallback={<p role="status">유튜브 통계를 불러오고 있어요.</p>}>
      <Content />
    </Suspense>
  );
}
async function Content() {
  await requireAdmin();
  const { report, stale } = await getYouTube();
  return <Channel data={report} stale={stale} />;
}

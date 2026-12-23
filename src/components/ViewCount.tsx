"use client";

import { useSyncExternalStore } from "react";
import { Eye } from "lucide-react";
import { cx, formatCompactCount } from "@/lib/format";
import { currentViews, subscribeViews } from "@/lib/live-views";

/** 집계된 조회 기록이 있을 때만 누적 조회수를 표시한다. */
export function ViewCount({ slug, count: initial, poster = false }: { slug: string; count: number; poster?: boolean }) {
  const count = useSyncExternalStore(subscribeViews, () => currentViews(slug, initial), () => initial);
  if (count <= 0) return null;
  return (
    <span className={cx("inline-flex items-center gap-1 text-caption tabular-nums", poster ? "leading-4 text-white/70" : "text-ink-3")}>
      <Eye size={14} aria-hidden="true" />
      <span className="sr-only">누적 조회수 {count.toLocaleString("ko-KR")}회</span>
      <span aria-hidden="true">{formatCompactCount(count)}</span>
    </span>
  );
}

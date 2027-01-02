"use client";

import { useEffect, useRef, useState } from "react";
import type { TestSummary } from "@/lib/api/schemas";
import { optedOut } from "@/lib/analytics";
import { choose, remember } from "@/lib/recommendations";
import { SlideRail } from "./SlideRail";
import { RAIL_THUMB_CENTER, RankRow, TestCard } from "./TestBits";

export function RecommendedTests({ pool, source, layout }: {
  pool: TestSummary[]; source: string; layout: "rows" | "cards";
}) {
  const limit = layout === "rows" ? 3 : 4;
  const [tests, setTests] = useState<TestSummary[]>([]);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setTests(optedOut() ? pool.slice(0, limit) : choose(pool, source, location.pathname, limit));
    });
    return () => cancelAnimationFrame(frame);
  }, [pool, source, limit]);

  useEffect(() => {
    if (!tests.length || optedOut() || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.intersectionRatio < 0.5 || optedOut()) continue;
        observer.unobserve(e.target);
        remember((e.target as HTMLElement).dataset.test!, "SEEN");
      }
    }, { threshold: 0.5 });
    panel.current?.querySelectorAll("[data-test]").forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [tests]);
  return (
    <section ref={panel} className="flex flex-col gap-4 rounded-xl bg-surface p-6">
      <h2 className="text-title-3">이런 테스트는 어때요?</h2>
      {layout === "rows" ? (
        <ul className="flex flex-col gap-1.5">
          {tests.map((t) => <li data-test={t.slug} key={t.slug}><RankRow test={t} tone="bg" /></li>)}
        </ul>
      ) : (
        <SlideRail label="추천 테스트" arrowTop={RAIL_THUMB_CENTER}
          listClassName="scrollbar-none -mx-6 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0">
          {tests.map((t) => (
            <li data-test={t.slug} key={t.slug} className="w-[136px] shrink-0 snap-start md:w-auto">
              <TestCard test={t} emojiSize={48} sizes="(min-width: 768px) 140px, 136px" />
            </li>
          ))}
        </SlideRail>
      )}
    </section>
  );
}

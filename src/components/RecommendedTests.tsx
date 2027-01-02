"use client";

import { useEffect, useRef, useState } from "react";
import type { TestSummary } from "@/lib/api/schemas";
import { optedOut, trackCard } from "@/lib/analytics";
import { choose, remember, selectTests, type Signals } from "@/lib/recommendations";
import { SlideRail } from "./SlideRail";
import { RAIL_THUMB_CENTER, RankRow, TestCard } from "./TestBits";

export function RecommendedTests({ pool, source, layout, signals }: {
  signals: Signals; pool: TestSummary[]; source: string; layout: "rows" | "cards";
}) {
  const limit = layout === "rows" ? 3 : 4;
  const [tests, setTests] = useState<TestSummary[]>([]);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      // 결과는 판별 주소로 복원하고, 상세 화면은 새로 들어올 때마다 다시 고른다.
      const page = layout === "cards" ? location.pathname : null;
      setTests(optedOut()
        ? selectTests(pool, source, limit, [], Date.now(), signals)
        : choose(pool, source, page, limit, signals));
    });
    return () => cancelAnimationFrame(frame);
  }, [pool, source, limit, layout, signals]);

  useEffect(() => {
    const section = panel.current;
    if (!section || !tests.length || optedOut()) return;
    const cards = new Map<Element, Parameters<typeof trackCard>[0]>();
    const visible = new Set<Element>();
    const seen = new Set<Element>();
    function show(el: Element) {
      const card = cards.get(el);
      if (!card || seen.has(el) || optedOut() || document.hidden) return;
      seen.add(el);
      remember(card.target, "SEEN");
      trackCard(card, false);
    }
    const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.intersectionRatio < 0.5) visible.delete(e.target);
        else {
          visible.add(e.target);
          show(e.target);
        }
      }
    }, { threshold: 0.5 });
    section.querySelectorAll<HTMLElement>("[data-test]").forEach((el, i) => {
      cards.set(el, {
        cardId: crypto.randomUUID(), target: el.dataset.test!, source, slot: i + 1,
        placement: layout === "rows" ? "DETAIL" : "RESULT",
      });
      observer?.observe(el);
    });
    function click(event: MouseEvent) {
      const el = event.target instanceof Element && event.target.closest("a")?.closest("[data-test]");
      if (!el || event.button > 1) return;
      const card = cards.get(el);
      if (!card) return;
      show(el);
      trackCard(card, true, !(event.metaKey || event.ctrlKey || event.shiftKey || event.button));
    }
    const resume = () => visible.forEach(show);
    document.addEventListener("visibilitychange", resume);
    section.addEventListener("click", click, true);
    section.addEventListener("auxclick", click, true);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", resume);
      section.removeEventListener("click", click, true);
      section.removeEventListener("auxclick", click, true);
    };
  }, [tests, source, layout]);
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

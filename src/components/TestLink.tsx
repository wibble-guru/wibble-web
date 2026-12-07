"use client";

import Link from "next/link";
import { useCallback, useState, type CSSProperties, type ReactNode } from "react";
import { testPath } from "@/lib/site";

type Props = {
  slug: string;
  prefetchOn?: "intent" | "visible";
  className: string;
  style?: CSSProperties;
  children: ReactNode;
};

// 가로 슬라이드의 경계에 닿기만 한 옆 배너는 아직 노출되지 않았다.
const VISIBLE_RATIO = 0.01;

export function TestLink({ slug, prefetchOn = "intent", ...props }: Props) {
  const [prefetchedSlug, setPrefetchedSlug] = useState<string | null>(null);
  const observeBanner = useCallback((link: HTMLAnchorElement | null) => {
    if (!link || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.intersectionRatio >= VISIBLE_RATIO)) return;
      setPrefetchedSlug(slug);
      observer.disconnect();
    }, { threshold: VISIBLE_RATIO });
    observer.observe(link);
    return () => observer.disconnect();
  }, [slug]);

  const onIntent = prefetchOn === "intent" ? () => setPrefetchedSlug(slug) : undefined;

  return (
    <Link {...props} href={testPath(slug)} prefetch={prefetchedSlug === slug ? true : "auto"}
      ref={prefetchOn === "visible" ? observeBanner : undefined} onMouseEnter={onIntent} onFocus={onIntent} />
  );
}

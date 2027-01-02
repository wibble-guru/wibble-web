"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { browserOptOut, optedOut, recordVisit, setOptOut } from "@/lib/analytics";

export function SiteAnalytics() {
  const pathname = usePathname();
  const previous = useRef("");
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (/^\/t\/[^/]+$/.test(pathname)) return; // 상세 조회는 GamePlayer의 entryId로 보낸다.
    const result = /^\/t\/([^/]+)\/result\//.exec(pathname);
    recordVisit(result ? "RESULT" : "SITE", crypto.randomUUID(), result?.[1]);
  }, [pathname]);
  return null;
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("wibble-preference", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("wibble-preference", listener);
  };
}

export function AnalyticsPreference() {
  const blocked = useSyncExternalStore(subscribe, browserOptOut, () => false);
  const off = useSyncExternalStore(subscribe, optedOut, () => true);
  return <section className="mx-auto mb-4 max-w-[760px] rounded-xl border border-line bg-surface p-5 text-body-s">
    <h2 className="text-subtitle">이 브라우저의 이용 통계</h2>
    <p className="my-2 text-ink-2">현재 {off ? "수집하지 않아요" : "수집 중이에요"}. 브라우저에서 추적 거부를 켜면 그 설정을 우선해요.</p>
    <p className="mb-3 text-ink-2">통계 수집을 허용하면 추천 노출과 클릭, 이후 플레이를 집계해요. 추천에 쓰는 최근 30일의 이용 기록은 이 브라우저에 저장하고 수집을 중지하면 삭제해요.</p>
    <button disabled={blocked} className="rounded-md bg-brand-50 px-4 py-2 font-bold text-brand-600 disabled:opacity-60" onClick={() => {
      setOptOut(!off);
      window.dispatchEvent(new Event("wibble-preference"));
    }}>{blocked ? "브라우저에서 추적 거부 중" : off ? "통계 수집 허용" : "통계 수집 중지"}</button>
  </section>;
}

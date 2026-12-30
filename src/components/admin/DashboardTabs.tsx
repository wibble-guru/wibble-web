"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { currentTab, dashboardPath, dashboardTabs, tabHref } from "@/lib/admin/dashboard-tabs";
import { cx } from "@/lib/format";

export function DashboardTabs() {
  const path = usePathname();
  const params = useSearchParams();
  const active = currentTab(path, params);
  const selected = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const item = selected.current;
    const bar = item?.parentElement;
    if (!item || !bar || bar.scrollWidth <= bar.clientWidth) return;
    const { left, right } = item.getBoundingClientRect();
    const bounds = bar.getBoundingClientRect();
    bar.scrollLeft += Math.min(0, left - bounds.left) + Math.max(0, right - bounds.right);
  }, [active]);

  return (
    <nav aria-label="대시보드 분석" className="flex justify-between gap-1.5 overflow-x-auto whitespace-nowrap border-b border-[#d6e3f2] sm:justify-start sm:gap-8">
      {dashboardTabs.map(([key, label]) => {
        const href = tabHref(key, params);
        const local = path === dashboardPath && key !== "instagram" && key !== "youtube";
        return (
          <Link key={key} href={href} prefetch={false}
            ref={active === key ? selected : null}
            aria-current={active === key ? "page" : undefined}
            className={cx("shrink-0 border-b-[3px] pb-3 text-[13px] font-bold sm:text-subtitle-s",
              active === key ? "border-primary text-brand-600" : "border-transparent text-ink-3 hover:text-ink")}
            onNavigate={local ? (event) => {
              // 기본 세 탭은 이미 받은 데이터와 정렬 상태를 그대로 사용한다.
              event.preventDefault();
              if (active !== key || params.has("game")) window.history.pushState(null, "", href);
            } : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

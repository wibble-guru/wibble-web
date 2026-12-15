"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cx } from "@/lib/format";
import { SearchIcon } from "./icons";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/", label: "홈", match: (p: string) => p === "/" },
  { href: "/tests", label: "전체 테스트", match: (p: string) => p === "/tests" || p.startsWith("/t/") },
];

/** 데스크톱(≥768px) 상단 내비게이션. 모바일에서는 각 페이지의 상단바·탭바가 대신한다. */
export function PcNav() {
  return (
    <nav className="sticky top-0 z-30 hidden h-[76px] border-b border-line bg-surface md:block">
      <div className="container-page flex h-full items-center gap-10">
        <Logo className="h-[38px]" priority />
        <Suspense fallback={<NavLinks pathname="" />}>
          <ActiveNavLinks />
        </Suspense>
        <form action="/search" role="search" className="flex h-11 w-[280px] items-center gap-2 rounded-lg bg-bg px-[18px] text-ink-3 focus-within:ring-2 focus-within:ring-primary">
          <SearchIcon size={20} />
          <input name="q" type="search" placeholder="테스트 검색" aria-label="테스트 검색"
            className="w-full bg-transparent text-body text-ink outline-none placeholder:text-ink-3" />
        </form>
      </div>
    </nav>
  );
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string }) {
  return (
    <div className="flex flex-1 gap-7">
      {LINKS.map((l) => {
        const active = l.match(pathname);
        return (
          <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}
            prefetch={pathname === "/" && l.href === "/tests" ? true : "auto"}
            className={cx("text-subtitle transition-colors", active ? "text-primary" : "text-ink-2 hover:text-ink")}>
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}

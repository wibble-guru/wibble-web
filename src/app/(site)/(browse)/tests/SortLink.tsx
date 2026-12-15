"use client";

import Link from "next/link";
import { useState } from "react";
import { cx } from "@/lib/format";

type Props = { href: string; active: boolean; children: string };

export function SortLink({ href, active, children }: Props) {
  const [intent, setIntent] = useState<string | null>(null);
  // 카테고리를 바꾼 뒤에는 이전 정렬 링크의 사전 로딩을 이어가지 않는다.
  const prepare = active ? undefined : () => setIntent(href);
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      prefetch={!active && intent === href ? true : "auto"}
      onMouseEnter={prepare} onFocus={prepare} onTouchStart={prepare}
      className={cx("whitespace-nowrap rounded-md px-2 py-1.5 text-body-s md:px-3", active ? "bg-surface text-ink shadow-[0_1px_2px_rgb(28_43_69/0.08)]" : "text-ink-3 hover:text-ink")}>
      {children}
    </Link>
  );
}

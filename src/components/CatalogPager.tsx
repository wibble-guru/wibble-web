import Link from "next/link";
import { catalogHref } from "@/lib/api/catalog-pages";

export function CatalogPager({ href, page, hasNext }: { href: string; page: number; hasNext: boolean }) {
  if (!page && !hasNext) return null;
  const link = "rounded-lg bg-brand-50 px-4 py-3 text-subtitle-s text-primary";
  return (
    <nav aria-label="페이지 이동" className="flex items-center justify-center gap-5 py-6">
      {page > 0 && <Link href={catalogHref(href, page - 1)} prefetch={false} className={link}>이전</Link>}
      <span aria-current="page" className="text-body-s text-ink-3">{page + 1}페이지</span>
      {hasNext && <Link href={catalogHref(href, page + 1)} prefetch={false} className={link}>다음</Link>}
    </nav>
  );
}

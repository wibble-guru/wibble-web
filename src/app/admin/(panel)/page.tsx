import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge, Notice, Panel, buttonClass } from "@/components/admin/ui";
import { listCategories, listTests, type AdminTest } from "@/lib/admin/api";
import { requireAdmin } from "@/lib/admin/session";
import { cx } from "@/lib/format";
import { durationLabel, isDurationCategory, isDurationSort, type DurationSort } from "@/lib/test-duration";
import { testPath } from "@/lib/site";

export const metadata: Metadata = { title: "테스트" };

export default function AdminTestsPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-title-2">테스트</h1>
        <Link href="/admin/tests/new" className={buttonClass.primary}>+ 새 테스트</Link>
      </div>
      <Suspense fallback={<Panel><div className="h-40 animate-pulse rounded-lg bg-brand-50" /></Panel>}>
        <TestList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function TestList({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const sort = isDurationSort(sp.sort) ? sp.sort : "latest";
  const category = isDurationCategory(sp.category) ? sp.category : undefined;
  const [tests, categories] = await Promise.all([listTests(sort, category), listCategories()]);
  const durations = categories.filter((c) => isDurationCategory(c.slug));

  function option(label: string, order: DurationSort | "latest", slug?: string) {
    const active = sort === order && category === slug;
    const params = new URLSearchParams();
    if (slug) params.set("category", slug);
    if (order !== "latest") params.set("sort", order);
    return (
      <Link key={label} href={params.size ? `/admin?${params}` : "/admin"} aria-current={active ? "page" : undefined}
        className={cx("rounded-lg px-3 py-2 text-label", active ? "bg-brand-300 font-bold text-ink" : "text-ink-2 hover:bg-brand-100")}>
        {label}
      </Link>
    );
  }

  return (
    <>
      {sp.deleted && <Notice tone="success">삭제했어요.</Notice>}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <nav aria-label="예상 소요 시간" className="flex flex-wrap gap-1">
            {option("전체", sort)}
            {durations.map((c) => option(c.name, sort, c.slug))}
          </nav>
          <nav aria-label="정렬" className="flex flex-wrap gap-1">
            {option("등록순", "latest", category)}
            {option("짧은순", "shortest", category)}
            {option("긴순", "longest", category)}
          </nav>
        </div>
        {tests.length === 0 ? (
          <p className="py-10 text-center text-body-s text-ink-3">{category ? "이 시간대에 등록된 테스트가 없어요." : "아직 테스트가 없어요."}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {tests.map((t) => <TestRow key={t.slug} test={t} />)}
          </ul>
        )}
      </Panel>
    </>
  );
}

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });

function TestRow({ test }: { test: AdminTest }) {
  const categories = test.categories?.length ? test.categories : test.category ? [test.category] : [];
  const time = durationLabel(test.durationMinutes, categories.map((c) => c.slug));
  const published = test.publishedAt ? new Date(test.publishedAt) : null;
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center md:gap-5">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/admin/tests/${test.slug}`} className="text-subtitle-s hover:text-primary">{test.title}</Link>
          {test.status === "PUBLISHED" ? <Badge tone="on">공개</Badge> : <Badge tone="off">비공개</Badge>}
          {test.gameUrl ? <Badge tone="on">게임 연결됨</Badge> : <Badge tone="warn">게임 없음</Badge>}
          {test.featured && <Badge tone="on">배너</Badge>}
          <Badge tone={time ? "on" : "off"}>{time ?? "시간 미정"}</Badge>
        </div>
        <p className="flex flex-wrap gap-x-3 text-caption text-ink-3">
          <span>/{test.slug}</span>
          {categories.length > 0 && <span>{categories.map((c) => c.name).join(", ")}</span>}
          {published && !Number.isNaN(published.getTime()) && <span>{dateFormat.format(published)} 공개</span>}
          {test.gameUrl && <span className="truncate">{new URL(test.gameUrl).host}</span>}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <a href={testPath(test.slug)} target="_blank" rel="noreferrer" className={buttonClass.secondary}>사이트 ↗</a>
        <Link href={`/admin/tests/${test.slug}`} className={buttonClass.primary}>편집</Link>
      </div>
    </li>
  );
}

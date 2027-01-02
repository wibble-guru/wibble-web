import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CategoryChips, TestGrid } from "@/components/HomeSections";
import { ChipsSkeleton, PosterGridSkeleton } from "@/components/Skeletons";
import { EmptyState } from "@/components/TestBits";
import { getPublicApiOrigin } from "@/lib/api/client";
import { getCategories, getTests, type TestSort } from "@/lib/api/queries";
import { DEFAULT_TEST_SORT, testsPath } from "@/lib/site";
import { isDurationSort } from "@/lib/test-duration";
import { catalogHref, pageIndex } from "@/lib/api/catalog-pages";
import { TopicLinks } from "@/components/TopicLinks";
import { CatalogPager } from "@/components/CatalogPager";
import { SortLink } from "./SortLink";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const page = pageIndex(sp.page);
  const category = first(sp.category);
  const sort = toSort(first(sp.sort));
  const { tests } = await getTests({ sort, category, page });
  const label = category && (await getCategories()).find((c) => c.slug === category)?.name;
  if (!tests.length || (category && !label) || sort !== DEFAULT_TEST_SORT) {
    return { title: label || "전체 테스트", robots: { index: false, follow: true } };
  }
  const title = (label ? label + " 테스트" : "전체 테스트") + (page ? " · " + (page + 1) + "페이지" : "");
  const description = tests.slice(0, 4).map((test) => test.title).join(", ") + " 등 위블의 테스트와 게임을 최신순으로 만나 보세요.";
  const url = catalogHref(testsPath(sort, category), page);
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

// 방문한 정렬·카테고리 조합만 클라이언트 라우터에서 5분간 재사용한다.
export const unstable_dynamicStaleTime = 300;

type Props = PageProps<"/tests">;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const toSort = (v: string | undefined): TestSort => (v === "popular" || isDurationSort(v) ? v : DEFAULT_TEST_SORT);

export default function TestsPage({ searchParams }: Props) {
  const artworkOrigin = getPublicApiOrigin();
  return (
    <div className="flex flex-col pt-1 md:pt-8">
      {artworkOrigin && <link rel="preconnect" href={artworkOrigin} />}
      <Suspense fallback={<TestsSkeleton />}>
        <TestsBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TestsBody({ searchParams }: Pick<Props, "searchParams">) {
  const sp = await searchParams;
  const sort = toSort(first(sp.sort));
  const category = first(sp.category);
  const page = pageIndex(sp.page);
  const [{ tests, hasNext }, categories] = await Promise.all([getTests({ sort, category, page }), getCategories()]);
  const known = !category || categories.some((c) => c.slug === category);
  const shown = known ? tests : [];
  return (
    <>
      <CategoryChips active={category} sort={sort} />
      <PageHead sort={sort} category={category} count={shown.length} paged={page > 0 || hasNext} />
      {shown.length === 0 ? (
        <EmptyState
          title={known && page > 0 ? "이 페이지에는 테스트가 없어요" : known ? "이 카테고리엔 아직 테스트가 없어요" : "없는 카테고리예요"}
          description="곧 새 테스트가 올라와요. 다른 테스트부터 해볼까요?">
          <Link href="/tests" className="inline-flex rounded-lg bg-primary px-5 py-3 text-subtitle-s text-white">전체 테스트 보기</Link>
        </EmptyState>
      ) : (
        <TestGrid tests={shown} catalog />
      )}
      {known && <CatalogPager href={testsPath(sort, category)} page={page} hasNext={hasNext} />}
      {!category && !page && sort === DEFAULT_TEST_SORT && (
        <details className="mt-8">
          <summary className="cursor-pointer py-2 text-label-s text-ink-2">주제별 테스트</summary>
          <TopicLinks />
        </details>
      )}
    </>
  );
}

function PageHead({ sort, category, count, paged }: { paged: boolean; sort: TestSort; category?: string; count: number }) {
  const tab = (s: TestSort, label: string) => (
    <SortLink href={testsPath(s, category)} active={sort === s}>{label}</SortLink>
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 pt-6 md:pb-6 md:pt-8">
      <div className="flex items-baseline gap-2 md:flex-col md:gap-0.5">
        <h1 className="text-title-2 md:text-title-1">{sort === "popular" ? "인기 테스트" : "전체 테스트"}</h1>
        <p className="text-body-s text-ink-3">{paged ? "이 페이지의 테스트" : "테스트"} {count}개</p>
      </div>
      <nav aria-label="정렬" className="flex flex-wrap rounded-lg bg-brand-50 p-1">
        {tab("new", "최신순")}
        {tab("popular", "인기순")}
        {tab("shortest", "짧은순")}
        {tab("longest", "긴순")}
      </nav>
    </div>
  );
}

function TestsSkeleton() {
  return (
    <>
      <ChipsSkeleton />
      <div aria-hidden className="h-[106px] md:h-[136px]" />
      <PosterGridSkeleton />
    </>
  );
}

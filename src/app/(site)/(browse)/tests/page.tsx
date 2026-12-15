import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CategoryChips, TestGrid } from "@/components/HomeSections";
import { ChipsSkeleton, PosterGridSkeleton } from "@/components/Skeletons";
import { EmptyState } from "@/components/TestBits";
import { getPublicApiOrigin } from "@/lib/api/client";
import { getCategories, getTests, type TestSort } from "@/lib/api/queries";
import { testsPath } from "@/lib/site";
import { isDurationSort } from "@/lib/test-duration";
import { cx } from "@/lib/format";

export const metadata: Metadata = { title: "전체 테스트" };

// 방문한 정렬·카테고리 조합만 클라이언트 라우터에서 5분간 재사용한다.
export const unstable_dynamicStaleTime = 300;

type Props = PageProps<"/tests">;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const toSort = (v: string | undefined): TestSort => (v === "popular" || isDurationSort(v) ? v : "new");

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
  const [tests, categories] = await Promise.all([getTests({ sort, category }), getCategories()]);
  const known = !category || categories.some((c) => c.slug === category);
  const shown = known ? tests : [];
  return (
    <>
      <CategoryChips active={category} sort={sort} />
      <PageHead sort={sort} category={category} count={shown.length} />
      {shown.length === 0 ? (
        <EmptyState
          title={known ? "이 카테고리엔 아직 테스트가 없어요" : "없는 카테고리예요"}
          description="곧 새 테스트가 올라와요. 다른 테스트부터 해볼까요?">
          <Link href="/tests" className="inline-flex rounded-lg bg-primary px-5 py-3 text-subtitle-s text-white">전체 테스트 보기</Link>
        </EmptyState>
      ) : (
        <TestGrid tests={shown} catalog />
      )}
    </>
  );
}

function PageHead({ sort, category, count }: { sort: TestSort; category?: string; count: number }) {
  const tab = (s: TestSort, label: string) => (
    <Link href={testsPath(s, category)} aria-current={sort === s ? "page" : undefined}
      className={cx("whitespace-nowrap rounded-md px-2 py-1.5 text-body-s md:px-3", sort === s ? "bg-surface text-ink shadow-[0_1px_2px_rgb(28_43_69/0.08)]" : "text-ink-3 hover:text-ink")}>
      {label}
    </Link>
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 pt-6 md:pb-6 md:pt-8">
      <div className="flex items-baseline gap-2 md:flex-col md:gap-0.5">
        <h1 className="text-title-2 md:text-title-1">{sort === "popular" ? "인기 테스트" : "전체 테스트"}</h1>
        <p className="text-body-s text-ink-3">테스트 {count}개</p>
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

import Link from "next/link";
import { getPublicApiOrigin } from "@/lib/api/client";
import { getCategories, getHomeRanking, type TestSort } from "@/lib/api/queries";
import type { TestSummary } from "@/lib/api/schemas";
import { cx } from "@/lib/format";
import { testsPath } from "@/lib/site";
import { bannerShades } from "@/lib/gradients";
import { bannerArtwork, homeArtworkSource } from "@/lib/home-artwork";
import { isArtworkPath, isBundledArtworkPath } from "@/lib/test-artwork";
import { HeroSlide, TestPoster } from "./Poster";
import { SlideRail } from "./SlideRail";
import { PosterGridSkeleton, PosterRailSkeleton } from "./Skeletons";

function bannerFor(test: TestSummary, priority: boolean) {
  const artwork = bannerArtwork(test.slug, test.bannerImageUrl, test.thumbnailUrl);
  const shades = bannerShades(artwork, test.bannerShadeColor, test.shadeColor);
  const { imageUrl } = artwork;
  const uploaded = isArtworkPath(imageUrl, test.slug);
  // 공개 API만 브라우저에서 바로 읽는다. 내부 API 주소는 사이트 프록시 뒤에 둔다.
  const origin = getPublicApiOrigin();
  const usesCard = isArtworkPath(imageUrl, test.slug, "card");
  const responsive = homeArtworkSource(origin, imageUrl, test.slug, usesCard ? "card" : "banner",
    usesCard ? test.cardImageWidths : test.bannerImageWidths);
  const fallback = uploaded && origin
    ? `${origin}${imageUrl}?revalidate=true${priority ? "&variant=home" : ""}`
    : imageUrl;

  return {
    test: { ...test, thumbnailUrl: responsive?.src ?? fallback, shadeColor: shades.shadeColor },
    // 번들 이미지는 브라우저 요청으로 직접 불러온다.
    unoptimized: uploaded || isBundledArtworkPath(imageUrl) || !!artwork.srcSet || !!responsive,
    srcSet: artwork.srcSet ?? responsive?.srcSet,
    imageClassName: artwork.imageClassName,
    gradientClassName: artwork.gradientClassName,
    leftShade: shades.leftShade,
  };
}

/* ---------- 오늘의 테스트: 배너 슬라이드 (featured) ---------- */

export function Hero({ featured }: { featured: TestSummary[] }) {
  if (!featured.length) return null;
  return (
    <SlideRail label="오늘의 테스트" arrows="hover" counter
      className="overflow-hidden rounded-xl md:rounded-2xl"
      listClassName="scrollbar-none flex snap-x snap-mandatory overflow-x-auto">
      {featured.map((t, i) => {
        return (
          <li key={t.slug} className="h-[196px] w-full shrink-0 snap-start md:h-[340px]">
            <HeroSlide {...bannerFor(t, i === 0)} priority={i === 0} />
          </li>
        );
      })}
    </SlideRail>
  );
}

/* ---------- 이번 주 인기 TOP: 모바일 가로 스크롤 → PC 5열 ---------- */

export async function WeeklyTop() {
  const tests = await getHomeRanking({ sort: "popular", limit: 7 });
  if (tests === null) return <PosterRailSkeleton />;
  if (!tests.length) return null;
  const artworkOrigin = getPublicApiOrigin();
  return (
    <SlideRail label="이번 주 인기 테스트" arrowTop={140}
      listClassName="scrollbar-none -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-5 md:gap-3 md:overflow-visible md:px-0">
      {tests.map((t, i) => (
        <li key={t.slug} className={cx("w-40 shrink-0 snap-start md:w-auto", i >= 5 && "md:hidden")}>
          <TestPoster test={t} artworkOrigin={artworkOrigin} eager={i < 2}
            className="h-[280px] md:h-[330px]" sizes="(min-width: 1248px) 231px, (min-width: 1200px) 221px, (min-width: 768px) calc((100vw - 96px) / 5), 160px" />
        </li>
      ))}
    </SlideRail>
  );
}

/* ---------- 역대 인기 TOP: 한 줄만 표시 (모바일 2개 → PC 4개) ---------- */

export async function AllTimeTop() {
  const tests = await getHomeRanking({ sort: "all-time", limit: 4 });
  if (tests === null) return <PosterGridSkeleton singleRow />;
  if (!tests.length) return null;
  const artworkOrigin = getPublicApiOrigin();
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {tests.map((t, i) => (
        <li key={t.slug} className={cx(i >= 2 && "hidden md:block")}>
          <TestPoster test={t} artworkOrigin={artworkOrigin}
            className="h-[300px] md:h-[330px]" sizes="(min-width: 1248px) 288px, (min-width: 1200px) 276px, (min-width: 768px) calc((100vw - 96px) / 4), calc((100vw - 44px) / 2)" />
        </li>
      ))}
    </ul>
  );
}

/* ---------- 카테고리 칩 ---------- */

export async function CategoryChips({ active, sort }: { active?: string; sort: TestSort }) {
  const categories = await getCategories();
  return (
    <nav aria-label="카테고리" className="flex flex-wrap gap-2">
      <CategoryChip href={testsPath(sort)} label="전체" active={!active} />
      {categories.map((c) => (
        <CategoryChip key={c.slug} href={testsPath(sort, c.slug)} label={c.name} active={active === c.slug} />
      ))}
    </nav>
  );
}

function CategoryChip({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={cx(
        "rounded-full px-3 py-[9px] text-label-l transition-colors md:px-[18px]",
        active ? "bg-brand-300 font-bold text-ink" : "bg-chip text-ink-2 hover:bg-brand-100 hover:text-ink",
      )}>
      {label}
    </Link>
  );
}

/* ---------- 목록 그리드 (전체 테스트·검색): 모바일 2열 → PC 4열 ---------- */

export function TestGrid({ tests, catalog = false }: { tests: TestSummary[]; catalog?: boolean }) {
  const artworkOrigin = catalog ? getPublicApiOrigin() : undefined;
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {tests.map((t, i) => (
        <li key={t.slug}>
          <TestPoster test={t} artworkOrigin={artworkOrigin} eager={catalog && i < 4}
            className="h-[300px] md:h-[330px]" sizes="(min-width: 1248px) 288px, (min-width: 1200px) 276px, (min-width: 768px) calc((100vw - 96px) / 4), calc((100vw - 44px) / 2)" />
        </li>
      ))}
    </ul>
  );
}

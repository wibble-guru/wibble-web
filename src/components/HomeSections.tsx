import Link from "next/link";
import { getPublicApiOrigin } from "@/lib/api/client";
import { getCategories, getHomeRanking, type TestSort } from "@/lib/api/queries";
import type { TestSummary } from "@/lib/api/schemas";
import { cx } from "@/lib/format";
import { homeArtworkSource } from "@/lib/home-artwork";
import { isArtworkPath } from "@/lib/test-artwork";
import { HeroSlide, TestPoster } from "./Poster";
import { SlideRail } from "./SlideRail";
import { PosterGridSkeleton, PosterRailSkeleton } from "./Skeletons";

const HOME_ARTWORK = new Map<string, {
  shadeColor: string;
  bannerImageClassName: string;
  bannerLeftShade?: string;
}>([
  ["12-minute-confession", { shadeColor: "#251710", bannerImageClassName: "object-[70%_center] md:object-top" }],
  ["midnight-store", {
    shadeColor: "#0b1b1e",
    bannerImageClassName: "object-[82%_center] md:object-[center_30%]",
    bannerLeftShade: "rgb(30 46 50 / 55%)",
  }],
]);

// 관리자가 배너를 교체하거나 삭제하면 새 설정을 그대로 사용한다.
const PREVIOUS_PROTOCOL_ZERO_BANNER =
  "/api/psychology-tests/protocol-zero/artwork/banner/8c11ad9088a3beb11989ee8428883730e98766a493759db0ff0424c4087db358";

function bannerFor(test: TestSummary, priority: boolean) {
  if (test.slug === "protocol-zero" && test.bannerImageUrl === PREVIOUS_PROTOCOL_ZERO_BANNER) {
    const banner = (width: number) => `/artwork/protocol-zero/banner-${width}.webp`;
    return {
      test: { ...test, thumbnailUrl: banner(1200), shadeColor: "rgb(21 14 11 / 32%)" },
      unoptimized: true,
      srcSet: [640, 1200, 1920].map((width) => `${banner(width)} ${width}w`).join(", "),
      imageClassName: "object-[center_35%] origin-left scale-[1.07] md:scale-100",
      leftShade: "rgb(51 4 2 / 39%)",
    };
  }

  const localArtwork = HOME_ARTWORK.get(test.slug);
  const useLocal = localArtwork && (!test.thumbnailUrl || isArtworkPath(test.thumbnailUrl));
  const artwork = test.bannerImageUrl || useLocal ? localArtwork : undefined;
  const imageUrl = test.bannerImageUrl ?? (useLocal ? `/artwork/${test.slug}/banner.webp` : test.thumbnailUrl);
  const uploaded = isArtworkPath(imageUrl, test.slug);
  // 공개 API만 브라우저에서 바로 읽는다. 내부 API 주소는 사이트 프록시 뒤에 둔다.
  const origin = getPublicApiOrigin();
  const responsive = homeArtworkSource(origin, imageUrl, test.slug, "banner");
  const fallback = uploaded && origin
    ? `${origin}${imageUrl}${priority ? "?variant=home" : ""}`
    : imageUrl;

  return {
    test: { ...test, thumbnailUrl: responsive?.src ?? fallback, shadeColor: test.shadeColor ?? artwork?.shadeColor },
    unoptimized: uploaded,
    srcSet: responsive?.srcSet,
    imageClassName: artwork?.bannerImageClassName,
    leftShade: artwork?.bannerLeftShade,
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
  const tests = await getHomeRanking({ sort: "popular", limit: 10 });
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

/* ---------- 역대 인기 TOP: 모바일 2열 6개 → PC 4열 8개 ---------- */

export async function AllTimeTop() {
  const tests = await getHomeRanking({ sort: "all-time", limit: 8 });
  if (tests === null) return <PosterGridSkeleton />;
  if (!tests.length) return null;
  const artworkOrigin = getPublicApiOrigin();
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {tests.map((t, i) => (
        <li key={t.slug} className={cx(i >= 6 && "hidden md:block")}>
          <TestPoster test={t} artworkOrigin={artworkOrigin}
            className="h-[300px] md:h-[330px]" sizes="(min-width: 1248px) 288px, (min-width: 1200px) 276px, (min-width: 768px) calc((100vw - 96px) / 4), calc((100vw - 44px) / 2)" />
        </li>
      ))}
    </ul>
  );
}

/* ---------- 카테고리 칩: 왼쪽 정렬, 모바일은 가로 스크롤 ---------- */

export async function CategoryChips({ active, sort }: { active?: string; sort: TestSort }) {
  const categories = await getCategories();
  const href = (category?: string) => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (sort !== "new") params.set("sort", sort);
    const qs = params.toString();
    return qs ? `/tests?${qs}` : "/tests";
  };
  return (
    <nav aria-label="카테고리" className="scrollbar-none -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
      <CategoryChip href={href()} label="전체" active={!active} />
      {categories.map((c) => (
        <CategoryChip key={c.slug} href={href(c.slug)} label={c.name} active={active === c.slug} />
      ))}
    </nav>
  );
}

function CategoryChip({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={cx(
        "shrink-0 snap-start rounded-full px-[18px] py-[9px] text-label-l transition-colors",
        active ? "bg-brand-300 font-bold text-ink" : "bg-chip text-ink-2 hover:bg-brand-100 hover:text-ink",
      )}>
      {label}
    </Link>
  );
}

/* ---------- 목록 그리드 (전체 테스트·검색): 모바일 2열 → PC 4열 ---------- */

export function TestGrid({ tests }: { tests: TestSummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {tests.map((t) => (
        <li key={t.slug}>
          <TestPoster test={t} className="h-[300px] md:h-[330px]" sizes="(min-width: 768px) 288px, 50vw" />
        </li>
      ))}
    </ul>
  );
}

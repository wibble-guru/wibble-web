import { Breadcrumbs } from "./Breadcrumbs";
import { getRecommendations } from "@/lib/api/queries";
import type { TestDetail } from "@/lib/api/schemas";
import { formatCompactCount } from "@/lib/format";
import { sharePreviewFor, sharePreviewImage } from "@/lib/share-preview";
import { absoluteUrl, testPath } from "@/lib/site";
import { isArtworkPath } from "@/lib/test-artwork";
import { PlayIcon } from "./icons";
import { ShareButtons } from "./ShareButtons";
import { SlideRail } from "./SlideRail";
import { HorrorBadge, RAIL_THUMB_CENTER, RankRow, TestCard, TestThumb, WarningChips, isHorror } from "./TestBits";

export function shareImageFor(test: TestDetail, override?: string | null) {
  const preview = sharePreviewFor(test.slug);
  if (!override && preview) return sharePreviewImage(preview);
  const source = override ?? test.shareImageUrl ?? test.thumbnailUrl ?? "/opengraph-image.jpg";
  const url = absoluteUrl(source);
  return isArtworkPath(source) ? { url } : { url, width: 1200, height: 630 };
}

/** 테스트 소개 + 공유 */
export function TestInfo({ test }: { test: TestDetail }) {
  const horror = isHorror(test);
  const share = sharePreviewFor(test.slug) ?? test;
  return (
    <section className="flex flex-col gap-4 rounded-xl bg-surface p-6 [overflow-wrap:anywhere] md:p-8">
      <Breadcrumbs name={test.title} path={testPath(test.slug)} />
      <TestThumb test={test} emojiSize={44} sizes="88px" className="size-[72px] rounded-xl md:size-[88px]" />
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-title-2 md:text-title-1">{test.title}</h1>
        {horror && <HorrorBadge />}
      </div>
      {test.description && <p className="whitespace-pre-line text-body text-ink-2">{test.description}</p>}
      {(test.playCount > 0 || test.durationLabel) && (
        <p className="flex items-center gap-1 text-label text-ink-3">
          <PlayIcon />
          {[test.playCount > 0 && `${formatCompactCount(test.playCount)}회 플레이`, test.durationLabel].filter(Boolean).join(" · ")}
        </p>
      )}
      {horror && <WarningChips warnings={test.warnings} />}
      <hr className="my-1 border-line" />
      <p className="text-label font-bold text-ink-2">친구에게 공유하기</p>
      <ShareButtons slug={test.slug}
        align="start"
        url={absoluteUrl(testPath(test.slug))}
        title={share.title}
        description={share.description || "나도 해볼까?"}
        image={shareImageFor(test)}
      />
    </section>
  );
}

/** "이런 테스트는 어때요?" — 행 목록(테스트 화면) 또는 카드 그리드(결과 화면) */
export async function Recommendations({ slug, layout = "rows" }: { slug: string; layout?: "rows" | "cards" }) {
  const tests = await getRecommendations(slug, 4);
  if (!tests.length) return null;
  return (
    <section className="flex flex-col gap-4 rounded-xl bg-surface p-6">
      <h2 className="text-title-3">이런 테스트는 어때요?</h2>
      {layout === "rows" ? (
        <ul className="flex flex-col gap-1.5">
          {tests.slice(0, 3).map((t) => <li key={t.slug}><RankRow test={t} tone="bg" /></li>)}
        </ul>
      ) : (
        <SlideRail label="추천 테스트" arrowTop={RAIL_THUMB_CENTER}
          listClassName="scrollbar-none -mx-6 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0">
          {tests.map((t) => (
            <li key={t.slug} className="w-[136px] shrink-0 snap-start md:w-auto">
              <TestCard test={t} emojiSize={48} sizes="(min-width: 768px) 140px, 136px" />
            </li>
          ))}
        </SlideRail>
      )}
    </section>
  );
}

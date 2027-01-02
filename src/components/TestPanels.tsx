import { typesFor, typesPath } from "@/lib/result-types";
import Link from "next/link";
import { guides } from "@/lib/game-guides";
import { topics, topicPath } from "@/lib/topics";
import { Breadcrumbs } from "./Breadcrumbs";
import { getHomeRanking, getRecommendations, nextGames } from "@/lib/api/queries";
import type { TestDetail } from "@/lib/api/schemas";
import { formatCompactCount } from "@/lib/format";
import { sharePreviewFor, sharePreviewImage } from "@/lib/share-preview";
import { absoluteUrl, testPath } from "@/lib/site";
import { isArtworkPath } from "@/lib/test-artwork";
import { PlayIcon } from "./icons";
import { ShareButtons } from "./ShareButtons";
import { RecommendedTests } from "./RecommendedTests";
import { HorrorBadge, TestThumb, WarningChips, isHorror } from "./TestBits";

export function shareImageFor(test: TestDetail, override?: string | null) {
  const preview = sharePreviewFor(test.slug);
  if (!override && preview) return sharePreviewImage(preview);
  const source = override ?? test.shareImageUrl ?? test.thumbnailUrl ?? "/opengraph-image.jpg";
  const url = absoluteUrl(source);
  return isArtworkPath(source) ? { url } : { url, width: 1200, height: 630 };
}

/** 테스트 소개 + 공유 */
export function TestInfo({ test }: { test: TestDetail }) {
  const profiles = typesFor(test.slug);
  const guide = guides.get(test.slug);
  const related = topics.filter((topic) => topic.games.includes(test.slug));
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
      {guide && (
        <div className="flex flex-col gap-2 break-keep">
          <h2 className="text-subtitle">어떻게 플레이하나요?</h2>
          <p className="text-body text-ink-2">{guide}</p>
        </div>
      )}
      {profiles && (
        <Link className="text-label font-bold text-primary hover:underline" href={typesPath(test.slug)}>
          결과 유형 {profiles.length}가지 미리 보기 →
        </Link>
      )}
      {related.length > 0 && (
        <nav aria-label="관련 주제" className="flex flex-wrap gap-2">
          {related.map((topic) => (
            <Link key={topic.slug} href={topicPath(topic.slug)} className="rounded-full bg-brand-50 px-3 py-2 text-label text-primary hover:underline">{topic.title}</Link>
          ))}
        </nav>
      )}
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
export async function Recommendations({ slug, categories, layout = "rows" }: { slug: string; categories: string[]; layout?: "rows" | "cards" }) {
  const [tests, weekly, next] = await Promise.all([
    getRecommendations(slug, 100), getHomeRanking({ sort: "popular", limit: 10 }), nextGames(slug),
  ]);
  if (!tests.length) return null;
  return <RecommendedTests key={slug + layout} signals={{ categories, next, weekly: weekly?.map(t => t.slug) ?? [] }} pool={tests} source={slug} layout={layout} />;
}

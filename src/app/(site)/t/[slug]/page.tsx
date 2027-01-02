import { guides } from "@/lib/game-guides";
import { JsonLd } from "@/components/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MobileTitleBar } from "@/components/Chrome";
import { GamePlayer } from "@/components/GamePlayer";
import { ChevronLeftIcon } from "@/components/icons";
import { RowListSkeleton } from "@/components/Skeletons";
import { Recommendations, TestInfo, shareImageFor } from "@/components/TestPanels";
import { getTest } from "@/lib/api/queries";
import { shareMetadata, sharePreviewFor } from "@/lib/share-preview";
import { absoluteUrl, testPath } from "@/lib/site";

type Props = PageProps<"/t/[slug]">;

// 검색 제목에 플레이 방식을 보완하되 기존 공유 카드 문구는 유지한다.
const searchTitles = new Map([
  ["mind-mart", "내 마음의 편의점 · 장바구니 성격 테스트"],
  ["love-gem", "내 사랑의 원석 찾기 · 연애 심리테스트와 원석 궁합"],
  ["common-sense-quiz", "기본 상식 퀴즈 20문제와 정답 해설"],
  ["life-shop", "인생 상점 · 100억으로 알아보는 가치관 테스트"],
  ["year-guess", "추억으로 나이 맞히기 · 출생연도 테스트"],
  ["midnight-store", "심야 편의점 · 야간 근무 수칙 공포 게임"],
  ["manjo", "만조 · 5분 안에 등대를 찾는 공포 탈출 게임"],
  ["velvet-tarot", "해질녘 타로 · 세 장으로 보는 온라인 타로"],
]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const test = await getTest((await params).slug);
  if (!test) return { title: "테스트를 찾을 수 없어요" };
  const guide = guides.get(test.slug);
  const preview = sharePreviewFor(test.slug);
  if (preview) return { ...shareMetadata(preview), description: guide ?? preview.description, title: searchTitles.get(test.slug) ?? preview.title };
  const path = testPath(test.slug);
  return {
    title: test.title,
    description: guide ?? test.description,
    alternates: { canonical: path },
    openGraph: {
      title: test.title,
      description: test.description,
      url: path,
      images: [shareImageFor(test)],
    },
  };
}

/*
 * 처음 보는 slug도 바로 열리도록, params는 Suspense 안에서만 읽는다.
 * (빌드 때 App Shell을 만들고, 첫 방문 시 서버 데이터로 채운 뒤 캐시 — ISR)
 */
export default function TestPage({ params }: Props) {
  return (
    <Suspense fallback={<TestSkeleton />}>
      <TestView params={params} />
    </Suspense>
  );
}

async function TestView({ params }: Pick<Props, "params">) {
  const test = await getTest((await params).slug);
  if (!test) notFound();
  return (
    <>
      <JsonLd data={{
        "@type": "Game", name: test.title, description: guides.get(test.slug) ?? test.description,
        isPartOf: { "@id": absoluteUrl("/#website") }, isAccessibleForFree: true,
        url: absoluteUrl(testPath(test.slug)), image: shareImageFor(test).url, inLanguage: "ko",
      }} />
      <MobileTitleBar
        title={test.title}
        left={<Link href="/" aria-label="홈으로" className="icon-btn"><ChevronLeftIcon /></Link>}
      />
      <main className="container-page flex flex-col gap-6 max-md:px-3 md:mt-10">
        <GamePlayer slug={test.slug} title={test.title} gameUrl={test.gameUrl} theme={test.theme} shareImage={shareImageFor(test)} />
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:gap-5">
          <TestInfo test={test} />
          <Suspense fallback={<RowListSkeleton count={3} />}>
            <Recommendations slug={test.slug} categories={test.categories} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

function TestSkeleton() {
  return (
    <main className="container-page flex flex-col gap-6 pt-[60px] max-md:px-3 md:mt-10 md:pt-0">
      <div className="h-[calc(100dvh-76px)] min-h-[480px] animate-pulse rounded-xl bg-brand-50 md:aspect-video md:h-auto md:min-h-0 md:rounded-2xl" />
    </main>
  );
}

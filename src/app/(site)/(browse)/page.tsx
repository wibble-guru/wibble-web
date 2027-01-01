import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AllTimeTop, Hero, WeeklyTop } from "@/components/HomeSections";
import { HeroSkeleton, PosterGridSkeleton, PosterRailSkeleton } from "@/components/Skeletons";
import { SectionHeader } from "@/components/TestBits";
import { getPublicApiOrigin } from "@/lib/api/client";
import { getInitialFeaturedTests, retryFeaturedTests } from "@/lib/api/queries";
import { TopicLinks } from "@/components/TopicLinks";
import { HomeData, HomeGuide } from "@/components/HomeGuide";
import { topicPath } from "@/lib/topics";
import { SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, testsPath } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  openGraph: { title: SITE_TITLE, siteName: SITE_NAME, url: "/", type: "website", locale: "ko_KR", description: SITE_DESCRIPTION },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  verification: { google: "3t98iuzTfZRSLPV3CDByGDkboG_07Vrw9LnH5V4f1R4" },
};

// 전체 테스트와 같은 5분 동안 홈으로 돌아올 때 배너와 순위를 재사용한다.
export const unstable_dynamicStaleTime = 300;

async function RetryingHero() {
  const featured = await retryFeaturedTests();
  return featured === null ? <HeroSkeleton /> : <Hero featured={featured} />;
}

export default async function HomePage() {
  const artworkOrigin = getPublicApiOrigin();
  const featured = await getInitialFeaturedTests();
  return (
    <div className="flex flex-col gap-7 pt-1 md:gap-14 md:pt-0">
      <HomeData />
      {artworkOrigin && <link rel="preconnect" href={artworkOrigin} />}
      <div className="flex flex-col gap-4 md:gap-6">
        {featured === null ? (
          <Suspense fallback={<HeroSkeleton />}>
            <RetryingHero />
          </Suspense>
        ) : <Hero featured={featured} />}
        <header className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-title-3 md:text-title-2">위블 무료 심리테스트</h1>
            <Link href={topicPath("personality")} className="text-label-s font-bold text-primary hover:underline md:text-label">
              성격·연애 테스트 보기 →
            </Link>
          </div>
          <p className="text-body-s text-ink-2 md:text-body">{SITE_DESCRIPTION}</p>
        </header>
      </div>

      <section className="flex flex-col gap-3.5 md:gap-5">
        <SectionHeader title="이번 주 인기 TOP" href={testsPath("popular")} />
        <Suspense fallback={<PosterRailSkeleton />}>
          <WeeklyTop />
        </Suspense>
      </section>

      <section className="flex flex-col gap-3.5 md:gap-5">
        <SectionHeader title="역대 인기 TOP" href={testsPath("popular")} />
        <Suspense fallback={<PosterGridSkeleton singleRow />}>
          <AllTimeTop />
        </Suspense>
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-title-3 md:text-title-2">주제별 테스트</h2>
        <TopicLinks />
      </section>
      <HomeGuide />
    </div>
  );
}

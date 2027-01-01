import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { RowListSkeleton } from "@/components/Skeletons";
import { TestThumb } from "@/components/TestBits";
import { TopicLinks } from "@/components/TopicLinks";
import { getPublicCatalog } from "@/lib/api/queries";
import { sharePreviewFor, sharePreviewImage } from "@/lib/share-preview";
import { absoluteUrl, SITE_NAME, testPath } from "@/lib/site";
import { findTopic, psychologyTests, topicPath } from "@/lib/topics";

type Props = PageProps<"/topics/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = findTopic((await params).slug);
  if (!topic) notFound();
  const { title, answer: description, slug } = topic;
  const url = topicPath(slug);
  const preview = sharePreviewFor(topic.games[0]);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, locale: "ko_KR", type: "website",
      images: preview && [sharePreviewImage(preview)] },
  };
}

export default function TopicPage({ params }: Props) {
  return <Suspense fallback={<RowListSkeleton count={3} />}><Topic params={params} /></Suspense>;
}

async function Topic({ params }: Pick<Props, "params">) {
  const topic = findTopic((await params).slug);
  if (!topic) notFound();
  const catalog = await getPublicCatalog();
  const tests = topic.games.map((slug) => catalog.get(slug)).filter((test) => test !== undefined);
  if (!tests.length) notFound();
  return (
    <article className="flex flex-col gap-6 py-4 md:gap-8">
      <JsonLd data={{
        "@type": "CollectionPage", name: topic.title, description: topic.answer,
        url: absoluteUrl(topicPath(topic.slug)), inLanguage: "ko", isAccessibleForFree: true,
        isPartOf: { "@id": absoluteUrl("/#website") },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: tests.map((test, i) => ({
            "@type": "ListItem", position: i + 1, name: test.title, url: absoluteUrl(testPath(test.slug)),
          })),
        },
      }} />
      <header className="flex max-w-3xl flex-col gap-3 break-keep">
        <Breadcrumbs name={topic.title} path={topicPath(topic.slug)} />
        <h1 className="text-title-1 md:text-display">{topic.title}</h1>
        <h2 className="text-subtitle">{topic.question}</h2>
        <p className="text-body text-ink-2">{topic.answer}</p>
      </header>
      <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
        {tests.map((test) => (
          <li key={test.slug}>
            <Link href={testPath(test.slug)} className="flex h-full items-start gap-4 rounded-xl bg-surface p-4 hover:ring-2 hover:ring-primary md:p-6">
              <TestThumb test={test} sizes="88px" emojiSize={36} className="size-16 md:size-[88px]" />
              <div className="flex flex-col gap-2 break-keep">
                {psychologyTests.has(test.slug) && <span className="text-label-s font-bold text-brand-600">{psychologyTests.get(test.slug)}</span>}
                <h3 className="text-subtitle">{test.title}</h3>
                <p className="text-body-s text-ink-2">{sharePreviewFor(test.slug)?.description || test.description}</p>
                <span className="text-label text-primary">{test.durationLabel && test.durationLabel + " · "}플레이하기 →</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <TopicLinks current={topic.slug} />
    </article>
  );
}

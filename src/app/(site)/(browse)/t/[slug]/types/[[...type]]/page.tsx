import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { RowListSkeleton } from "@/components/Skeletons";
import { TestThumb } from "@/components/TestBits";
import { shareImageFor } from "@/components/TestPanels";
import { getTest } from "@/lib/api/queries";
import { guides } from "@/lib/game-guides";
import { lookupTypes, typesPath } from "@/lib/result-types";
import { absoluteUrl, testPath } from "@/lib/site";

type Props = PageProps<"/t/[slug]/types/[[...type]]">;

async function resolvePage(params: Props["params"]) {
  const { slug, type } = await params;
  const result = lookupTypes(slug, type);
  if (!result) notFound();
  const game = await getTest(slug);
  if (!game) notFound();
  const { list, profile } = result;
  const title = profile ? `${profile.title} | ${game.title} 결과` : `${game.title} 결과 유형 ${list.length}가지`;
  const guide = guides.get(slug) ?? game.description;
  const description = profile ? [profile.lead, profile.body[0]].join(" ") : guide;
  return { game, slug, list, profile, title, guide, description, path: typesPath(slug, profile?.id) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game, title, description, path } = await resolvePage(params);
  return {
    title, description, alternates: { canonical: path },
    openGraph: { title, description, url: path, images: [shareImageFor(game)] },
  };
}

export default function TypesPage({ params }: Props) {
  return <Suspense fallback={<RowListSkeleton count={4} />}><Types params={params} /></Suspense>;
}

async function Types({ params }: Pick<Props, "params">) {
  const { game, slug, list, profile, title, guide, description, path } = await resolvePage(params);
  const parents = [{ name: game.title, path: testPath(slug) }];
  if (profile) parents.push({ name: "결과 유형", path: typesPath(slug) });
  const match = list.find((item) => item.id === profile?.match);
  return (
    <article className="flex flex-col gap-6 break-keep py-4 md:gap-8">
      <JsonLd data={{
        "@type": profile ? "WebPage" : "CollectionPage", name: title, description,
        url: absoluteUrl(path), inLanguage: "ko", isAccessibleForFree: true,
        isPartOf: { "@id": absoluteUrl("/#website") },
        about: { "@type": "Game", name: game.title, url: absoluteUrl(testPath(slug)) },
        mainEntity: profile ? undefined : {
          "@type": "ItemList", itemListElement: list.map((item, index) => ({
            "@type": "ListItem", position: index + 1, name: item.title, url: absoluteUrl(typesPath(slug, item.id)),
          })),
        },
      }} />
      <Breadcrumbs parents={parents} name={profile?.title ?? "결과 유형"} path={path} />
      <header className="flex flex-col gap-4 rounded-2xl bg-surface p-5 md:p-8">
        <Link href={testPath(slug)} className="flex items-center gap-3 text-label text-primary hover:underline">
          <TestThumb test={game} sizes="48px" emojiSize={24} className="size-12" />
          {game.title}
        </Link>
        <h1 className="text-title-1 md:text-display">{profile?.title ?? title}</h1>
        {profile && (
          <>
            <p className="text-subtitle text-brand-600">{profile.lead}</p>
            {profile.body.map((line) => <p key={line} className="max-w-2xl text-body text-ink-2">{line}</p>)}
            {match && <Link className="text-label text-primary hover:underline" href={typesPath(slug, match.id)}>잘 어울리는 유형 · {match.title} →</Link>}
            <hr className="border-line" />
          </>
        )}
        <p className="max-w-2xl text-body-s text-ink-2">{guide}</p>
        <Link className="self-start rounded-full bg-primary px-5 py-3 text-label font-bold text-white" href={testPath(slug)}>내 결과 알아보기 →</Link>
      </header>
      {profile && <h2 className="text-title-2"><Link href={typesPath(slug)}>결과 유형 {list.length}가지 모두 보기 →</Link></h2>}
      <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
        {list.filter((item) => item !== profile).map((item) => (
          <li key={item.id}>
            <Link prefetch={false} href={typesPath(slug, item.id)} className="flex h-full flex-col gap-2 rounded-xl bg-surface p-5 hover:ring-2 hover:ring-primary">
              <span className="text-subtitle text-primary">{item.title} →</span>
              <span className="text-body-s text-ink-2">{item.lead}</span>
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { shareMetadata, sharePreviewFor, sharePreviews } from "@/lib/share-preview";
import { EntryGate } from "../EntryGate";

type Props = PageProps<"/access/[slug]">;

export function generateStaticParams() {
  return sharePreviews.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const preview = sharePreviewFor((await params).slug);
  if (!preview) notFound();
  return { ...shareMetadata(preview), robots: { index: false, follow: false } };
}

export default async function PreviewGate({ params, searchParams }: Props) {
  const preview = sharePreviewFor((await params).slug);
  if (!preview) notFound();
  return <EntryGate gamePath={preview.gamePath} searchParams={searchParams} />;
}

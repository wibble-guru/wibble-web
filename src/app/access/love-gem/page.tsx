import type { Metadata } from "next";
import { loveGemSharePreview } from "@/lib/share-preview";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { EntryGate } from "../EntryGate";

const { gamePath, imagePath, title, description } = loveGemSharePreview;
const sharePreviewImage = {
  url: absoluteUrl(imagePath),
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "별이 뜬 밤 호수 위에 떠 있는 보랏빛 원석",
};

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl(gamePath) },
  openGraph: {
    title,
    description,
    url: absoluteUrl(gamePath),
    type: "website",
    locale: "ko_KR",
    siteName: SITE_NAME,
    images: [sharePreviewImage],
  },
  twitter: { card: "summary_large_image", title, description, images: [sharePreviewImage] },
  robots: { index: false, follow: false },
};

export default function LoveGemPreviewGate({ searchParams }: PageProps<"/access/love-gem">) {
  return <EntryGate searchParams={searchParams} gamePath={gamePath} />;
}

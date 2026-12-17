import type { Metadata } from "next";
import { yearGuessSharePreview } from "@/lib/share-preview";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { EntryGate } from "../EntryGate";

const { gamePath, imagePath, title, description } = yearGuessSharePreview;
const sharePreviewImage = {
  url: absoluteUrl(imagePath),
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "분홍색 모눈종이 위에 놓인 폴더폰과 너 몇 년생인지 알겠다! 제목",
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

export default function YearGuessPreviewGate({ searchParams }: PageProps<"/access/year-guess">) {
  return <EntryGate searchParams={searchParams} gamePath={gamePath} />;
}

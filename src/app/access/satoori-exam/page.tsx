import type { Metadata } from "next";
import { satooriSharePreview } from "@/lib/share-preview";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { EntryGate } from "../EntryGate";

const { gamePath, imagePath, title, description } = satooriSharePreview;
const sharePreviewImage = {
  url: absoluteUrl(`${imagePath}?v=2`),
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "고글을 쓴 위블 캐릭터가 사투리 고사 답안에 빨간 동그라미를 그리는 모습",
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

export default function SatooriPreviewGate({ searchParams }: PageProps<"/access/satoori-exam">) {
  return <EntryGate searchParams={searchParams} gamePath={gamePath} />;
}

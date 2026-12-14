import type { Metadata } from "next";
import { satooriSharePreview } from "@/lib/share-preview";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { EntryGate } from "../EntryGate";

const { gamePath, imagePath, title, description } = satooriSharePreview;
const sharePreviewImage = {
  url: absoluteUrl(imagePath),
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "경상도 사투리 시험지를 푸는 호랑이",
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

export default function SatooriPreviewGate() {
  return <EntryGate searchParams={Promise.resolve({ next: gamePath })} />;
}

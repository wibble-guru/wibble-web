import Link from "next/link";
import { topics, topicPath } from "@/lib/topics";

export function TopicLinks({ current }: { current?: string }) {
  return (
    <nav aria-label="주제별 테스트" className="flex flex-wrap gap-2">
      {topics.filter(({ slug }) => slug !== current).map(({ slug, title }) => (
        <Link key={slug} href={topicPath(slug)} prefetch={false}
          className="rounded-full bg-brand-50 px-4 py-2 text-label text-ink-2 hover:text-primary">
          {title}
        </Link>
      ))}
    </nav>
  );
}

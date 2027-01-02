import Link from "next/link";
import { absoluteUrl, SITE_NAME } from "@/lib/site";
import { JsonLd } from "./JsonLd";

type Step = { name: string; path: string };

export function Breadcrumbs({ name, path, parents = [] }: Step & { parents?: Step[] }) {
  const trail = [{ name: SITE_NAME, path: "/" }, { name: "전체 테스트", path: "/tests" }, ...parents, { name, path }];
  return (
    <nav aria-label="현재 위치">
      <JsonLd data={{
        "@type": "BreadcrumbList",
        itemListElement: trail.map((step, i) => ({
          "@type": "ListItem", position: i + 1, name: step.name, item: absoluteUrl(step.path),
        })),
      }} />
      <ol className="flex flex-wrap items-center gap-2 text-label-s text-ink-3">
        {trail.map((step, index) => (
          <li className="flex items-center gap-2" key={step.path}>
            {index > 0 && <span aria-hidden>›</span>}
            {step.path === path ? <span aria-current="page">{step.name}</span> : (
              <Link href={step.path} className="text-primary hover:underline">{step.name}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

import { typesFor, typesPath } from "@/lib/result-types";
import type { MetadataRoute } from "next";
import { getPublicCatalog, PAGE_SIZE } from "@/lib/api/queries";
import { catalogHref } from "@/lib/api/catalog-pages";
import { absoluteUrl, testPath } from "@/lib/site";
import { topicPath, topics } from "@/lib/topics";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getPublicCatalog();
  const paths = ["/", "/tests", "/guide"];
  for (let page = 1; page * PAGE_SIZE < catalog.size; page++) {
    paths.push(catalogHref("/tests", page));
  }
  for (const topic of topics) {
    if (topic.games.some((slug) => catalog.has(slug))) paths.push(topicPath(topic.slug));
  }
  for (const slug of catalog.keys()) {
    paths.push(testPath(slug));
    const list = typesFor(slug);
    if (list) paths.push(typesPath(slug), ...list.map((item) => typesPath(slug, item.id)));
  }
  return paths.map((path) => ({ url: absoluteUrl(path) }));
}

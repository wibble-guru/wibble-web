type CatalogPage<T> = { items: T[]; hasNext?: boolean };

/** 전체 테스트는 서버 정렬을 유지하고, 페이지 사이 순위가 바뀌어 겹친 카드는 한 번만 표시한다. */
export async function collectCatalog<T extends { slug: string }>(
  fetchPage: (page: number) => Promise<CatalogPage<T>>,
): Promise<T[]> {
  const tests = new Map<string, T>();
  for (let page = 0; ; page++) {
    const { items, hasNext } = await fetchPage(page);
    const previousSize = tests.size;
    for (const item of items) {
      if (!tests.has(item.slug)) tests.set(item.slug, item);
    }
    if (!hasNext || tests.size === previousSize) return [...tests.values()];
  }
}

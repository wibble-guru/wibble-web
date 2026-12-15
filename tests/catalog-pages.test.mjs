import assert from "node:assert/strict";
import test from "node:test";
import { collectCatalog } from "../src/lib/api/catalog-pages.ts";

test("인기순 8번째 작품까지 한 페이지면 추가 요청 없이 반환한다", async () => {
  const items = Array.from({ length: 8 }, (_, i) => ({ slug: i === 7 ? "midnight-store" : `test-${i}` }));
  const result = await collectCatalog(async (page) => {
    assert.equal(page, 0);
    return { items, hasNext: false };
  });
  assert.deepEqual(result, items);
});

test("100개를 넘는 전체 목록을 서버 순서대로 마지막 페이지까지 읽는다", async () => {
  const all = Array.from({ length: 205 }, (_, i) => ({ slug: `test-${i}` }));
  const result = await collectCatalog(async (page) => ({
    items: all.slice(page * 100, (page + 1) * 100),
    hasNext: page < 2,
  }));
  assert.deepEqual(result, all);
});

test("순위 변동으로 페이지가 겹치면 중복을 제거하고 같은 페이지가 반복되면 멈춘다", async () => {
  const [a, b, c] = ["a", "b", "c"].map((slug) => ({ slug }));
  const result = await collectCatalog(async (page) => {
    assert.ok(page <= 2);
    return { items: page === 0 ? [a, b] : [b, c], hasNext: true };
  });
  assert.deepEqual(result, [a, b, c]);
});

import assert from "node:assert/strict";
import test from "node:test";
import { catalogHref, pageIndex } from "../src/lib/api/catalog-pages.ts";

test("첫 페이지와 잘못된 페이지는 API의 0번이다", () => {
  for (const input of [undefined, "", "1", "0", "-2", "1.2", "12345678", "1e2"]) {
    assert.equal(pageIndex(input), 0);
  }
  assert.equal(pageIndex(["3", "4"]), 2);
});

test("필터와 정렬을 보존하고 첫 페이지로 돌아오면 page를 지운다", () => {
  const base = "/tests?category=lab&sort=shortest";
  assert.equal(catalogHref(base, 0), base);
  assert.equal(catalogHref(base, 1), base + "&page=2");
  assert.equal(catalogHref("/tests", 6), "/tests?page=7");
});

test("한글 검색어와 특수문자를 이중 인코딩하지 않는다", () => {
  const q = "숨은 100%_&+";
  const path = catalogHref("/search?q=" + encodeURIComponent(q), 2);
  const params = new URL(path, "https://example.org").searchParams;
  assert.equal(params.get("q"), q);
  assert.equal(pageIndex(params.get("page")), 2);
});

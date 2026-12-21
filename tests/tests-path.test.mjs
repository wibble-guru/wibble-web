import assert from "node:assert/strict";
import test from "node:test";
import { testsPath } from "../src/lib/site.ts";

test("최신순으로 돌아갈 때 최초 진입 주소를 재사용한다", () => {
  assert.equal(testsPath("new"), "/tests");
  assert.equal(testsPath("new", "quiz"), "/tests?category=quiz");
});

test("정렬·카테고리 조합마다 서로 다른 주소를 사용한다", () => {
  const paths = new Set();
  for (const category of [undefined, "quiz", "mystery"]) {
    for (const sort of ["popular", "new", "shortest", "longest"]) {
      paths.add(testsPath(sort, category));
    }
  }
  assert.equal(paths.size, 12);
  assert.equal(testsPath("popular"), "/tests?sort=popular");
  assert.equal(testsPath("popular", "quiz"), "/tests?category=quiz&sort=popular");
});

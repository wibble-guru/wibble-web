import assert from "node:assert/strict";
import test from "node:test";
import { testsPath } from "../src/lib/site.ts";

test("인기순으로 돌아갈 때 최초 진입 주소를 재사용한다", () => {
  assert.equal(testsPath("popular"), "/tests");
  assert.equal(testsPath("popular", "quiz"), "/tests?category=quiz");
});

test("정렬·카테고리 조합마다 서로 다른 주소를 사용한다", () => {
  const paths = new Set();
  for (const category of [undefined, "quiz", "mystery"]) {
    for (const sort of ["new", "popular", "shortest", "longest"]) {
      paths.add(testsPath(sort, category));
    }
  }
  assert.equal(paths.size, 12);
  assert.equal(testsPath("new"), "/tests?sort=new");
  assert.equal(testsPath("new", "quiz"), "/tests?category=quiz&sort=new");
});

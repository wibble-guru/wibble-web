import assert from "node:assert/strict";
import test from "node:test";
import { durationLabel, isDurationSort } from "../src/lib/test-duration.ts";

test("카드에는 입력한 분 단위 시간만 표시한다", () => {
  assert.equal(durationLabel(2.5), "약 2.5분");
  assert.equal(durationLabel(5), "약 5분");
  assert.equal(durationLabel(7), "약 7분");
  assert.equal(durationLabel(10), "약 10분");
});

test("시간을 입력하지 않거나 올바른 양수가 아니면 시간을 표시하지 않는다", () => {
  for (const minutes of [null, undefined, 0, -1, NaN, Infinity]) {
    assert.equal(durationLabel(minutes), null);
  }
});

test("시간순 쿼리 값만 허용한다", () => {
  assert.equal(isDurationSort("shortest"), true);
  assert.equal(isDurationSort("longest"), true);
  assert.equal(isDurationSort(["shortest", "longest"]), false);
  assert.equal(isDurationSort("popular"), false);
});

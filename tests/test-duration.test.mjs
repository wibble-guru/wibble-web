import assert from "node:assert/strict";
import test from "node:test";
import { durationCategories, durationLabel, isDurationCategory, isDurationSort } from "../src/lib/test-duration.ts";

const short = "duration-lte-5";
const long = "duration-gte-5";

test("분을 입력하면 이전 선택을 대체하고 정확히 5분은 양쪽에 포함한다", () => {
  assert.deepEqual(durationCategories(4.9, [long]), [short]);
  assert.deepEqual(durationCategories(5, []), [short, long]);
  assert.deepEqual(durationCategories(5.1, [short]), [long]);
  assert.deepEqual(durationCategories(0, []), []);
});

test("시간이 없으면 직접 지정한 분류만 쓰고 장르와 섞지 않는다", () => {
  assert.deepEqual(durationCategories(null, ["horror", short]), [short]);
  assert.deepEqual(durationCategories(null, []), []);
  assert.equal(isDurationCategory("sf"), false);
  assert.equal(isDurationCategory(long), true);
});

test("카드에는 예상 시간을 우선 표시하고 분류만 있으면 시간대를 표시한다", () => {
  assert.equal(durationLabel(7, [long]), "약 7분");
  assert.equal(durationLabel(10, ["mystery", long]), "약 10분");
  assert.equal(durationLabel(5, [short, long]), "약 5분");
  assert.equal(durationLabel(null, [short]), "5분 이하");
  assert.equal(durationLabel(null, [long]), "5분 이상");
  assert.equal(durationLabel(null, ["sf"]), null);
});

test("시간순 쿼리 값만 허용한다", () => {
  assert.equal(isDurationSort("shortest"), true);
  assert.equal(isDurationSort("longest"), true);
  assert.equal(isDurationSort(["shortest", "longest"]), false);
  assert.equal(isDurationSort("popular"), false);
});

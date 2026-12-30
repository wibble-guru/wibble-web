import test from "node:test";
import assert from "node:assert/strict";
import {
  checkpoint,
  gain,
  csv,
  median,
} from "../src/lib/admin/instagram-metrics.ts";

const post = { publishedAt: "2026-12-30T15:00:00Z" };
const sample = (minutes, views) => ({
  at: new Date(Date.parse(post.publishedAt) + minutes * 60000).toISOString(),
  views,
});

test("게시 시점부터 계산하며 관측하지 않은 시각은 보간하지 않는다", () => {
  const media = {
    post,
    history: [
      sample(59, 100),
      sample(63, 200),
      sample(67, 210),
      sample(202, 500),
    ],
  };
  assert.equal(checkpoint(media, 10), undefined);
  assert.equal(checkpoint(media, 60).views, 200);
  assert.equal(checkpoint(media, 180), undefined);
  assert.equal(gain(media, 1), null);
});

test("실측 증감은 음수도 유지하며 공백과 0을 구분한다", () => {
  const media = {
    post,
    history: [sample(0, 0), sample(60, 7), sample(120, 5)],
  };
  assert.equal(gain(media, 1), -2);
  assert.equal(gain(media, 2), 5);
  assert.equal(median([9, 3, 1, 8]), 5.5);
  assert.equal(median([]), null);
  assert.equal(csv([[' =1,"a"', null, 0]]), '\ufeff"\' =1,""a""","","0"');
});

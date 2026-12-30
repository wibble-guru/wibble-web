import test from "node:test";
import assert from "node:assert/strict";
import { recent, milestone } from "../src/lib/admin/youtube.ts";
test("초기 기록이 없으면 과거 조회수를 추정하지 않는다", () => {
  const video = {
    published: 100,
    history: [
      [14500, 100, 2, 1],
      [18100, 117, 2, 1],
    ],
  };
  assert.equal(milestone(video, 60), null);
  assert.equal(recent(video, 1), 17);
  assert.equal(recent(video, 3), null);
});
test("조회수 0과 미집계를 구분하고 정정으로 인한 감소를 유지한다", () => {
  const video = {
    published: 100,
    history: [
      [720, 0],
      [3800, 11],
      [7400, 10],
    ],
  };
  assert.equal(milestone(video, 10), 0);
  assert.equal(milestone(video, 30), null);
  assert.equal(recent(video, 1), -1);
});

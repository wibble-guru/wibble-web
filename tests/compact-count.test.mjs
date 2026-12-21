import assert from "node:assert/strict";
import test from "node:test";
import { formatCompactCount } from "../src/lib/format.ts";

test("누적 조회수는 만 미만에서 천 단위로 구분하고 만과 억은 소수점 한 자리에서 버린다", () => {
  assert.equal(formatCompactCount(1), "1");
  assert.equal(formatCompactCount(1176), "1,176");
  assert.equal(formatCompactCount(9999), "9,999");
  assert.equal(formatCompactCount(10000), "1.0만");
  assert.equal(formatCompactCount(12945), "1.2만");
  assert.equal(formatCompactCount(580123), "58.0만");
  assert.equal(formatCompactCount(100000000), "1.0억");
});

import assert from "node:assert/strict";
import test from "node:test";
import { formatPlayCount } from "../src/lib/format.ts";

test("누적 플레이 수는 만 미만에서 천 단위로 구분하고 만과 억은 소수점 한 자리에서 버린다", () => {
  assert.equal(formatPlayCount(1), "1");
  assert.equal(formatPlayCount(1176), "1,176");
  assert.equal(formatPlayCount(9999), "9,999");
  assert.equal(formatPlayCount(10000), "1.0만");
  assert.equal(formatPlayCount(12945), "1.2만");
  assert.equal(formatPlayCount(580123), "58.0만");
  assert.equal(formatPlayCount(100000000), "1.0억");
});

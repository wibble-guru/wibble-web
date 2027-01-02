import test from "node:test";
import assert from "node:assert/strict";
import { choose, clearRecommendations, remember, selectTests } from "../src/lib/recommendations.ts";

const pool = [..."aabcdefghi"].map(slug => ({ slug, categories: [slug] }));
test("현재 항목과 중복을 제외하고 미노출, 이탈, 노출, 완료 순으로 보충한다", () => {
  const actions = ["SEEN", "COMPLETE", "START"].map((action,i) => ({slug:"bcd"[i],action,time:10}));
  const picked = selectTests(pool,"a",10,actions,100).map(t => t.slug);
  assert.equal(new Set(picked).size,8);
  assert.deepEqual(picked.slice(-3),["d","b","c"]);
});
test("같은 결과는 복원하고 다음 판에서 노출 목록을 교체한다", () => {
  clearRecommendations();
  const first = choose(pool,"a","one",4);
  first.forEach(t => remember(t.slug,"SEEN"));
  assert.deepEqual(choose(pool,"a","one",4),first);
  assert.ok(choose(pool,"a","two",4).every(t=>!first.includes(t)));
});

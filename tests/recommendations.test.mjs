import test from "node:test";
import assert from "node:assert/strict";
import { preferences, choose, clearRecommendations, remember, selectTests } from "../src/lib/recommendations.ts";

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

test("일주일 전 완료는 절반으로 반영하고 공유와 다시 플레이를 구분한다", () => {
  const now = 7 * 86400000;
  const actions = ["COMPLETE","START","START","SHARE","SEEN"].map(action=>({slug:"a",action,time:action==="COMPLETE"?0:now}));
  assert.equal(preferences(actions,new Map([["a",["love"]]]),now).get("love"),16.5);
});
test("첫 추천은 관련 항목이고 마지막에는 다른 분야를 탐색한다", () => {
  const tests = [..."abcdef"].map(slug=>({slug,categories:[slug==="f"?"music":"love"]}));
  const picked = selectTests(tests,"a",3,[],100,{categories:["love"],weekly:[]});
  assert.equal(picked[0].categories[0],"love");
  assert.ok(picked.some(t=>t.slug==="f"));
});

test("연속 플레이 순위는 공개 후보 안에서만 적용하고 완료 제외를 우선한다", () => {
  const signals = {categories:[],weekly:[],next:["b","unknown","a"]};
  const actions = [{slug:"b",action:"COMPLETE",time:1}];
  const picked = selectTests(pool,"a",4,actions,10,signals);
  assert.ok(picked.every(t=>!["a","b","unknown"].includes(t.slug)));
  assert.ok(selectTests(pool,"a",4,[],10,signals).some(t=>t.slug==="b"));
});

test("같은 상세 화면에 다시 진입하면 직전에 노출한 게임을 교체한다", () => {
  clearRecommendations();
  const first = choose(pool,"a",null,3);
  first.forEach(t=>remember(t.slug,"SEEN"));
  assert.ok(choose(pool,"a",null,3).every(t=>!first.includes(t)));
});

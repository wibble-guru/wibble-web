import test from "node:test";
import assert from "node:assert/strict";
import { recommendationStats, recommendationCsv } from "../src/lib/admin/dashboard.ts";

test("카드 전환과 전체 연속 플레이는 서로 다른 분모를 사용한다", () => {
  const data = {games:[],recommendations:{
    cards:[{source:"a",target:"b",placement:"DETAIL",impressions:10,clicks:5,starts:3,finishes:2,repeats:1}],
    players:{players:2,plays:7},paths:[{source:"a",target:"b",plays:1},{source:"a",target:null,plays:3}]}};
  const s = recommendationStats(data);
  assert.deepEqual([s.clickRate,s.startRate,s.finishRate,s.repeatRate,s.coverage,s.continuationRate,s.playsPerPlayer],
    [0.5,0.6,2/3,0.1,1,0.25,3.5]);
  assert.match(recommendationCsv(data),/"상세","a","b","10","5","3","2"/);
  data.recommendations.cards=[];
  assert.equal(recommendationStats(data).clickRate,null);
  assert.equal(recommendationStats({}),null);
});

import assert from "node:assert/strict";
import test from "node:test";
import data from "../src/lib/result-types.json" with { type: "json" };
import { guides } from "../src/lib/game-guides.ts";
import { lookupTypes, typesPath } from "../src/lib/result-types.ts";

test("유형별 주소와 짝은 같은 게임의 공통 결과만 가리킨다", () => {
  for (const slug of Object.keys(data)) {
    const { list } = lookupTypes(slug);
    assert.ok(guides.has(slug));
    assert.equal(new Set(list.map((p) => p.id)).size, list.length);
    for (const p of list) {
      assert.match(typesPath(slug, p.id), /^\/t\/[a-z0-9-]+\/types\/[a-z0-9-]+$/);
      assert.ok(p.title && p.lead && p.body.length && p.body.every((line) => typeof line === "string" && line.trim()));
      assert.equal(lookupTypes(slug, [p.id]).profile, p);
      if (p.match) assert.ok(lookupTypes(slug, [p.match])?.profile);
      assert.equal(lookupTypes(slug, [p.id, "extra"]), undefined);
    }
  }
  assert.equal(lookupTypes("constructor"), undefined);
  assert.equal(lookupTypes("love-gem", ["unknown"]), undefined);
  assert.equal(lookupTypes("protocol-zero", ["insufficient"]), undefined);
});

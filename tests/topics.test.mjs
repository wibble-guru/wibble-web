import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { topics, topicPath, findTopic } from "../src/lib/topics.ts";

test("주제마다 다른 주소와 질문, 답변을 제공한다", () => {
  for (const key of ["slug", "title", "question", "answer"]) {
    assert.equal(new Set(topics.map((topic) => topic[key])).size, topics.length);
  }
  for (const topic of topics) {
    assert.match(topicPath(topic.slug), /^\/topics\/[a-z0-9-]+$/);
    assert.equal(findTopic(topic.slug), topic);
    assert.ok(topic.games.length >= 2);
    assert.equal(new Set(topic.games).size, topic.games.length);
    for (const slug of topic.games) assert.ok(existsSync(`src/share-previews/${slug}.json`), slug);
  }
  assert.equal(findTopic("unknown"), undefined);
  assert.equal(findTopic("constructor"), undefined);
});

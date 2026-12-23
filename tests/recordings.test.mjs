import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { answers, match } from "../src/lib/answers.ts";
import { honors } from "../src/lib/content.ts";
import { swordTakes, takes, articulation } from "../src/lib/voice.ts";

test("each spoken answer and sword has one release recording", () => {
  const questions = Object.keys(answers).filter((topic) => topic !== "resume");
  assert.equal(honors.length, swordTakes.length);
  assert.deepEqual([...takes].sort(), [...questions, ...swordTakes].sort());
  const dir = new URL("../public/voice/", import.meta.url);
  assert.deepEqual(readdirSync(dir).sort(), takes.map((id) => id + ".mp3").sort());
  for (const id of takes) {
    const clip = readFileSync(new URL(id + ".mp3", dir));
    assert.ok(clip.length > 10000, id);
    assert.ok(clip.toString("ascii", 0, 3) === "ID3" || clip[0] === 0xff, id);
  }
});

test("questions about the Stack Overflow clone play the NullClass answer", () => {
  assert.equal(match("Tell me about your Stack Overflow clone"), "nullclass");
  assert.equal(match("Community Q&A"), "nullclass");
  assert.equal(match("tech stack"), "tools");
});

test("avatar mouth returns to rest between lines", () => {
  const samples = new Uint8Array(256);
  assert.deepEqual(articulation(samples, 48000), { open: 0, round: 0 });
  samples[3] = 225;
  samples[10] = 204;
  const { open, round } = articulation(samples, 48000);
  assert.ok(open > 0 && open <= 1 && round > 0 && round <= open);
});

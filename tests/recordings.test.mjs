import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import cues from "../src/lib/mouth-cues.json" with { type: "json" };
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

test("mouth tracks match the shipped audio and stay within the rig limits", () => {
  assert.deepEqual(Object.keys(cues).sort(), [...takes].sort());
  for (const id of takes) {
    const file = readFileSync(new URL("../public/voice/" + id + ".mp3", import.meta.url));
    const track = cues[id];
    assert.equal(track.digest, createHash("sha256").update(file).digest("hex"), id);
    assert.equal(track.ends.length, track.shapes.length, id);
    assert.match(track.shapes, /^[A-HX]+X$/, id);
    assert.ok(track.ends.every((t, i) => t > (track.ends[i - 1] ?? 0)), id);
    const end = track.ends.at(-1);
    assert.ok(Math.abs(end - 4 * track.energy.length) <= 4, id);
    let wide = false, rounded = false;
    for (let i = 0; i < end; i++) {
      const { open, round } = articulation(track, i / 100);
      assert.ok(open >= 0 && round >= 0 && open + round <= 1, id);
      if (open > .4) wide = true;
      if (round > .2) rounded = true;
    }
    assert.ok(wide && rounded, id);
    assert.deepEqual(articulation(track, end / 100), { open: 0, round: 0 });
  }
});

test("lip closures, quiet gaps and seeks use the media clock, not frame history", () => {
  const track = { shapes: "DAFX", ends: [20, 30, 50, 60], energy: Array(15).fill(100) };
  const closed = { open: 0, round: 0 };
  assert.deepEqual(articulation(track, .24), closed);
  assert.ok(articulation(track, .34).round > .4);
  assert.deepEqual(articulation(track, .55), closed);
  assert.ok(articulation(track, .12).open > .9);
  track.energy.fill(0);
  assert.deepEqual(articulation(track, .12), closed);
});

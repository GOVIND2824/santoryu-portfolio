import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { swordTakes, takes } from "../src/lib/voice.ts";
import { answers } from "../src/lib/answers.ts";
import { honors } from "../src/lib/content.ts";

// Generate against the final encoded takes, never the untrimmed sessions.
const dir = ".qa/sync";
mkdirSync(dir, { recursive: true });
const tracks = {};
for (const id of takes) {
  const base = dir + "/" + id;
  const source = "public/voice/" + id + ".mp3";
  if (!process.argv.includes("--reuse")) {
    const line = answers[id]?.[1] ?? honors[swordTakes.indexOf(id)].text;
    writeFileSync(base + ".txt", line);
    execFileSync(process.env.FFMPEG || "ffmpeg", [
      "-loglevel", "error", "-y", "-i", source, "-ac", "1", "-ar", "16000", base + ".wav",
    ]);
    execFileSync(process.env.RHUBARB || "rhubarb", [
      "--quiet", "-d", base + ".txt", "-f", "json",
      "-o", base + ".json", base + ".wav",
    ]);
  }
  const { mouthCues } = JSON.parse(readFileSync(base + ".json", "utf8"));
  const pcm = execFileSync(process.env.FFMPEG || "ffmpeg", [
    "-loglevel", "error", "-i", base + ".wav", "-f", "s16le", "pipe:1",
  ]);
  // One energy value per 40 ms. Give long vowels dynamics without letting
  // background noise or an unvoiced consonant force the jaw open.
  const energy = [];
  for (let i = 0; i < pcm.length; i += 1280) {
    const end = Math.min(pcm.length, i + 1280);
    let sum = 0;
    for (let j = i; j < end; j += 2) sum += (pcm.readInt16LE(j) / 32768) ** 2;
    const db = 10 * Math.log10(2 * sum / (end - i));
    energy.push(Math.max(0, Math.min(100, Math.round((db + 56) * 2.5))));
  }
  tracks[id] = {
    digest: createHash("sha256").update(readFileSync(source)).digest("hex"),
    ends: mouthCues.map(c => Math.round(c.end * 100)),
    shapes: mouthCues.map(c => c.value).join(""),
    energy,
  };
}
writeFileSync("src/lib/mouth-cues.json", JSON.stringify(tracks) + "\n");

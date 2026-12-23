import type { Topic } from "./answers";

export const swordTakes = ["wado", "sandai", "enma"] as const;
export type Take = Exclude<Topic, "resume"> | (typeof swordTakes)[number];
export type Recordings = Partial<Record<Take, string>>;

// Only these approved lines can be exposed to the player. Auditions and
// pronunciation references live outside public/ and never enter this list.
export const takes: Take[] = [
  "intro", "studies", "roles", "tools", "projects", "research", "experience",
  "cuesg", "nullclass", "quali", "match", "galaxy", "honors",
  "languages", "training", "contact", ...swordTakes,
];

export type Mouth = { open: number; round: number };
export function articulation(samples: Uint8Array, sampleRate: number): Mouth {
  const hz = sampleRate / (samples.length * 2);
  let low = 0, mid = 0, high = 0;
  for (let i = 1; i < samples.length && i * hz < 4400; i++) {
    const value = samples[i] / 255;
    if (i * hz < 550) low = Math.max(low, value);
    else if (i * hz < 1600) mid = Math.max(mid, value);
    else high = Math.max(high, value);
  }
  const open = Math.min(1, Math.max(0, (low * .45 + mid * .65 + high * .23 - .29) * 1.45));
  return { open, round: Math.max(0, low - .65 * mid - .3 * high) * open };
}

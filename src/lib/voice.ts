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
type Track = { ends: number[]; shapes: string; energy: number[] };

// Both morphs lower the same jaw, so the weights share one range.
const shapes: Record<string, readonly [number, number]> = {
  X: [0, 0], A: [0, 0], B: [.21, 0], C: [.63, .04], D: [.98, 0],
  E: [.22, .65], F: [.02, .56], G: [.12, .04], H: [.46, .07],
};

export function articulation(track: Track, seconds: number): Mouth {
  const { ends, shapes: sequence, energy } = track;
  const time = seconds * 100;
  if (!(time >= 0 && time < ends[ends.length - 1])) return { open: 0, round: 0 };
  let lo = 0, hi = ends.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ends[mid] <= time) lo = mid + 1;
    else hi = mid;
  }
  // Anticipate the next sound slightly, but preserve short lip closures.
  const i = time < (ends[lo - 1] ?? 0) + 2 ? lo - 1 : lo;
  const boundary = ends[i] ?? 0;
  const lead = Math.min(4, (boundary - (ends[i - 1] ?? 0)) * .55);
  const t = Math.max(0, Math.min(1, (time - boundary + lead) / (lead + 2)));
  const blend = t * t * (3 - 2 * t);
  const [a, b] = shapes[sequence[i]] ?? shapes.X;
  const [c, d] = shapes[sequence[i + 1]] ?? shapes.X;
  const sample = Math.max(0, time / 4 - .5);
  const j = Math.floor(sample);
  const level = (energy[j] ?? 0) * (1 - (sample - j)) + (energy[j + 1] ?? 0) * (sample - j);
  const strength = Math.min(1, level / 17) * (.65 + .0035 * level);
  return {
    open: (a + (c - a) * blend) * strength,
    round: (b + (d - b) * blend) * strength,
  };
}

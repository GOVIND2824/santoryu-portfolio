import type { Mouth, swordTakes } from "@/lib/voice";

export type Sword = (typeof swordTakes)[number];
export type Framing = "scene" | "portrait" | "full";
export type AvatarState = {
  route: string;
  chapter: number;
  frame: Framing;
  paused: boolean;
  blocked: boolean;
  light: boolean;
  focused: boolean;
  speaking: boolean;
  sword: Sword | null;
  mouth: () => Mouth | null;
};

export type AvatarControls = {
  zoom: (factor: number) => void;
  reset: () => void;
  power: (active: boolean) => void;
  update: (next: AvatarState) => void;
  dispose: () => void;
};

// Only the viewport and device decide detail. Frame timing must never
// permanently lower resolution after a navigation or GPU upload.
export function avatarPixelRatio(
  width: number, height: number, density: number, light: boolean, expanded: boolean,
) {
  const budget = light
    ? (expanded ? 2_400_000 : 1_600_000)
    : (expanded ? 4_000_000 : 2_800_000);
  const ideal = Math.min(2.25, Math.max(expanded ? 1.5 : 1.25, density));
  return Math.min(ideal, Math.sqrt(budget / Math.max(1, width * height)));
}

// Leave negative space toward the copy. The camera and the rim light follow
// the chapter; each view stays anchored on the same working skeleton.
export const scenes = {
  "/":          { height:.573, size:.541, width:.555, yaw:.113, tilt:1.565, rim:0x57ffb7, warmth:0xffe0ae, turn:-.06 },
  "/about":     { height:.492, size:.597, width:.398, yaw:-.465, tilt:1.45, rim:0xadfff1, warmth:0xffe9c3, turn:-.14 },
  "/projects":  { height:.34,  size:.78,  width:.491, yaw:.486, tilt:1.51, rim:0x83e6ff, warmth:0xffc27d, turn:.13 },
  "/experience":{ height:.45,  size:.61,  width:.408, yaw:-.824, tilt:1.66, rim:0xb196ff, warmth:0xffb88e, turn:-.153 },
  "/arsenal":   { height:.55,  size:.494, width:.359, yaw:.456, tilt:1.51, rim:0x98ffd6, warmth:0xffd596, turn:.065 },
  "/contact":   { height:.51,  size:.566, width:.358, yaw:-.155, tilt:1.57, rim:0xff9659, warmth:0xffcb90, turn:-.035 },
};

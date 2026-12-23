import type { Mesh, Object3D, Scene, WebGLRenderer } from "three";
import type { Surface } from "./finish";

export function equip(scene: Scene, arsenal: Object3D, motion: Surface, renderer: WebGLRenderer): {
  fire: Mesh;
  update(time: number, turn: number, lift: number, flick: number, power: number): void;
  dispose(): void;
};

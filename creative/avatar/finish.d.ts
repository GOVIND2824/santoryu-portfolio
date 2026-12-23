import type { Mesh, Vector2, Vector3 } from "three";

export interface Surface {
  time: { value: number };
  power: { value: number };
  eyes: { value: Vector2 };
  blink: { value: number };
  wind: { value: Vector3 };
}

export function finishFigure(figure: Mesh): Surface;

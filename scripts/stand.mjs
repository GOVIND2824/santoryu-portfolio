// Separate GLB so the Arsenal doesn't pay for the entrance furniture.
import * as T from "three";
import { exportModel } from "./export-model.mjs";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";

const ebony = new T.MeshStandardMaterial({
  color: 0x191721,
  roughness: 0.27,
  metalness: 0.24,
});
const brass = new T.MeshStandardMaterial({
  color: 0xe7a544,
  roughness: 0.29,
  metalness: 0.81,
});
const gilt = new T.MeshStandardMaterial({
  color: 0xffda81,
  roughness: 0.23,
  metalness: 0.69,
});
const inset = new T.MeshStandardMaterial({ color: 0x480f0d, roughness: 0.55 });
const batches = new Map();
const place = (geo, material, x, y, z) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  g.translate(x, y, z);
  if (!batches.has(material)) batches.set(material, []);
  batches.get(material).push(g);
};
function bar(x, y, z, w, h, d, material, r = 0.012) {
  place(new RoundedBoxGeometry(w, h, d, 1, r), material, x, y, z);
}
const pi = Math.PI;
const tiers = [1.13, 1.97, 2.81];
for (const x of [-1.49, 1.72]) {
  bar(x, 0.055, 0, 0.48, 0.11, 1.24, brass, 0.029);
  bar(x, 0.15, 0, 0.46, 0.13, 1.19, ebony, 0.035);
  bar(x, 0.23, 0, 0.38, 0.042, 1.06, gilt);
  bar(x, 0.32, -0.04, 0.35, 0.16, 0.86, ebony, 0.045);
  bar(x, 1.59, -0.209, 0.188, 2.61, 0.22, ebony, 0.034);
  for (const side of [-1, 1])
    bar(x + side * 0.077, 1.6, -0.104, 0.012, 2.48, 0.012, brass);
  bar(x, 2.9, -0.209, 0.185, 0.065, 0.21, brass);
  // The scabbard arcs slightly upward to the right.
  const seat = 0.24 * ((x + 1.73) / 5.44) ** 2 - 0.029 * x;
  for (const h of tiers) {
    const y = h + seat;
    bar(x, y - 0.207, 0.015, 0.17, 0.1, 0.56, ebony, 0.023);
    bar(x, y - 0.15, 0.04, 0.157, 0.025, 0.32, inset);
    bar(x, y - 0.092, 0.244, 0.17, 0.23, 0.12, ebony, 0.028);
    bar(x, y + 0.023, 0.244, 0.164, 0.042, 0.113, brass);
    bar(x, y - 0.093, 0.302, 0.069, 0.069, 0.013, gilt);
  }
}
bar(0.115, 0.471, -0.145, 3.21, 0.39, 0.23, ebony, 0.042);
for (const y of [0.321, 0.619])
  bar(0.115, y, -0.027, 3.08, 0.016, 0.018, brass);
function medallion(x, r) {
  for (const dir of [-1, 1]) {
    const z = -0.145 + dir * 0.118;
    place(new T.TorusGeometry(r, 0.012, 6, 42), brass, x, 0.47, z);
    for (let k = 0; k < 10; k++) {
      const angle = (k * pi) / 5;
      place(
        new T.SphereGeometry(1, 10, 6)
          .scale(r * 0.39, r * 0.13, 0.018)
          .rotateZ(angle),
        brass,
        x + r * 0.5 * Math.cos(angle),
        0.47 + r * 0.5 * Math.sin(angle),
        z,
      );
    }
    place(new T.SphereGeometry(0.034, 12, 7), gilt, x, 0.47, z + dir * 0.017);
  }
}
medallion(0.115, 0.17);
for (const dir of [-1, 1]) {
  medallion(0.115 + dir * 1.27, 0.09);
  for (const side of [-1, 1]) {
    const points = [
      [0.27, 0.48],
      [0.48, 0.53],
      [0.84, 0.403],
      [1.09, 0.49],
      [0.98, 0.536],
      [0.948, 0.48],
    ];
    for (const mirror of [1, -1]) {
      const line = points.map(
        ([x, y]) =>
          new T.Vector3(
            0.115 + dir * x,
            0.47 + mirror * (y - 0.47),
            -0.145 + side * 0.125,
          ),
      );
      place(
        new T.TubeGeometry(new T.CatmullRomCurve3(line), 28, 0.015, 6, false),
        brass,
        0,
        0,
        0,
      );
    }
  }
}
const rack = new T.Group();
for (const [material, parts] of batches)
  rack.add(new T.Mesh(mergeVertices(mergeGeometries(parts)), material));
await exportModel(rack, "stand");

// Build the three stylized gallery props, keeping their moving layers separate.
import * as T from "three";
import { exportModel } from "./export-model.mjs";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
const pi = Math.PI,
  tau = 2 * pi;
const configs = [
  ["Wado", 0xfff9de, 0xf7f5df, 0x10101b],
  ["Sandai", 0x981221, 0x21141d, 0xef3125],
  ["Enma", 0x661aa3, 0x753aba, 0x241230],
];
const mat = (color, metalness = 0.12, roughness = 0.55) =>
  new T.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    side: T.DoubleSide,
  });
const trim = mat(0xeeb54a, 0.79, 0.24),
  shine = mat(0xffda83, 0.62, 0.2),
  edge = mat(0x5e311c, 0.59, 0.37),
  black = mat(0x23191b, 0.4, 0.34);
const arc = (x) => 0.24 * ((x + 1.73) / 5.44) ** 2;
const scene = new T.Scene();

for (const [idx, [key, color, cord, inlay]] of configs.entries()) {
  const ribbon = mat(cord, 0.03, 0.74),
    silk = mat(inlay),
    lacquer = mat(color, 0.33, 0.22);
  const rope = mat([0xe9ddbc, 0x501118, 0xd04432][idx], 0.03, 0.71);
  const base = new T.Group(),
    moving = new T.Group();
  base.name = key;
  moving.name = key + "Cover";
  scene.add(base, moving);
  let layer = base;
  const batches = new Map([
    [base, new Map()],
    [moving, new Map()],
  ]);
  function place(geom, material, x = 0, y = 0, z = 0) {
    const batch = batches.get(layer);
    if (!batch.has(material)) batch.set(material, []);
    const g = geom.index ? geom.toNonIndexed() : geom;
    g.deleteAttribute("uv");
    g.translate(x, y, z);
    batch.get(material).push(g);
  }
  function band(x, r, w, m, flatten = 0.7) {
    const y = layer === moving ? arc(x) : 0;
    place(
      new T.CylinderGeometry(r, r, w, 28).rotateZ(pi / 2).scale(1, 1, flatten),
      m,
      x,
      y,
    );
  }
  function loop(x, r, tint, thick = 0.008, sides = 36) {
    const y = layer === moving ? arc(x) : 0;
    place(
      new T.TorusGeometry(r, thick, 6, sides).rotateY(pi / 2).scale(1, 1, 0.74),
      tint,
      x,
      y,
    );
  }
  function tube(points, r, m, segments = 28) {
    const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    place(new T.TubeGeometry(path, segments, r, 6, false), m);
  }
  function flower(x, y, z, r, p) {
    for (let n = 0; n < p; n++) {
      const a = (tau * n) / p;
      place(
        new T.SphereGeometry(1, 8, 5)
          .scale(r * 0.48, r * 0.22, 0.008)
          .rotateZ(a),
        trim,
        x + 0.53 * r * Math.cos(a),
        y + 0.53 * r * Math.sin(a),
        z,
      );
    }
    place(new T.SphereGeometry(0.016, 9, 6), shine, x, y, z);
  }
  // Alternating strips curve around the form, with highlights along the weave.
  band(-2.77, 0.118, 1.9, silk);
  for (let j = 0; j < 13; j++) {
    const x = -3.62 + j * 0.135;
    for (const dir of [1, -1]) {
      const geo = new T.TorusGeometry(0.13, 0.032, 7, 22)
        .rotateY(pi / 2)
        .scale(1, 1, 0.84)
        .rotateZ(dir * 0.57);
      place(geo, ribbon, x);
    }
  }
  for (const [x, r, w] of [
    [-3.75, 0.157, 0.165],
    [-1.976, 0.158, 0.14],
    [-1.73, 0.125, 0.19],
  ]) {
    band(x, r, w, trim);
    for (const d of [-1, 1]) {
      loop(x + d * w * 0.42, r, edge);
      loop(x + d * w * 0.28, r, shine, 0.006);
    }
  }
  for (const side of [1, -1]) {
    flower(-3.75, 0, side * 0.114, 0.055, 5);
    for (const x of [-3.26, -2.42]) flower(x, 0, 0.113 * side, 0.053, 5);
  }
  // The end cap faces the viewer when the rack turns or the hilt is inspected.
  band(-3.836, 0.133, 0.012, edge);
  loop(-3.845, 0.119, shine, 0.008);
  band(-3.845, 0.103, 0.009, black);
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6;
    place(
      new T.SphereGeometry(1, 10, 6).scale(0.01, 0.041, 0.016).rotateX(a),
      trim,
      -3.854,
      0.052 * Math.cos(a),
      0.038 * Math.sin(a),
    );
  }
  place(new T.SphereGeometry(0.02, 10, 6), shine, -3.86, 0, 0);
  if (idx === 2) {
    const shape = new T.Shape();
    for (let n = 0; n <= 108; n++) {
      const a = (tau * n) / 108,
        radius = 0.31 + 0.064 * Math.cos(3 * a);
      const f = n === 0 ? "moveTo" : "lineTo";
      shape[f](Math.cos(a) * radius, Math.sin(a) * radius);
    }
    for (let j = 0; j < 3; j++) {
      const a = (j * tau) / 3,
        h = new T.Path();
      h.absarc(0.224 * Math.cos(a), 0.224 * Math.sin(a), 0.076, 0, tau, true);
      shape.holes.push(h);
    }
    place(
      new T.ExtrudeGeometry(shape, {
        depth: 0.06,
        bevelSize: 0.013,
        bevelThickness: 0.012,
        bevelSegments: 2,
        curveSegments: 8,
      }).rotateY(pi / 2),
      trim,
      -1.89,
    );
  } else if (idx === 1) {
    band(-1.855, 0.256, 0.086, edge, 1);
    for (const side of [-1, 1]) {
      for (const r of [0.226, 0.176]) {
        place(
          new T.TorusGeometry(r, 0.013, 6, 36).rotateY(pi / 2),
          trim,
          -1.855 + side * 0.046,
        );
      }
      for (let j = 0; j < 16; j++) {
        const a = (j * tau) / 16;
        place(
          new T.SphereGeometry(0.013, 8, 5),
          shine,
          -1.855 + side * 0.05,
          0.2 * Math.cos(a),
          0.2 * Math.sin(a),
        );
      }
    }
    for (let j = 0; j < 4; j++) {
      const a = (j * pi) / 2;
      place(
        new T.TorusGeometry(0.111, 0.038, 8, 20).rotateY(pi / 2),
        trim,
        -1.855,
        0.207 * Math.cos(a),
        0.207 * Math.sin(a),
      );
    }
  } else {
    band(-1.85, 0.337, 0.067, trim, 0.94);
    for (const x of [-1.885, -1.815]) {
      loop(x, 0.318, shine, 0.011);
      loop(x, 0.277, edge);
      loop(x, 0.23, shine, 0.01);
    }
  }
  layer = moving;
  const path = new T.CatmullRomCurve3(
    Array.from({ length: 44 }, (_, j) => {
      const x = -1.73 + (5.44 * j) / 43;
      return new T.Vector3(x, arc(x), 0);
    }),
  );
  place(new T.TubeGeometry(path, 80, 0.144, 24).scale(1, 1, 0.716), lacquer);
  for (const [x, w] of [
    [-1.63, 0.135],
    [3.65, 0.16],
    ...(idx === 1
      ? [
          [0.24, 0.078],
          [2.68, 0.078],
        ]
      : []),
  ]) {
    band(x, 0.153, w, trim);
    for (const s of [-1, 1]) {
      loop(x + s * w * 0.43, 0.154, edge);
      loop(x + s * w * 0.25, 0.15, shine);
    }
  }
  for (const x of [-1.46, 3.48])
    loop(x, 0.144, idx === 1 ? black : trim, 0.013);
  for (let n = 0; n < 10; n++) loop(-1.19 + n * 0.041, 0.157, rope, 0.025, 24);
  for (const side of [1, -1]) {
    if (idx === 2)
      for (const x of [-0.37, 0.83, 2.07, 3.2])
        flower(x, arc(x), side * 0.109, 0.114, 6);
    if (idx === 1)
      for (let n = 0; n < 7; n++) {
        const x = -0.26 + 0.52 * n;
        place(
          new T.SphereGeometry(0.025, 8, 6),
          black,
          x,
          arc(x),
          0.106 * side,
        );
      }
  }
  for (const d of [-1, 1]) {
    tube(
      [
        [-1.05, -0.08, 0.125],
        [-1.1 + d * 0.18, -0.21, 0.15],
        [-1.1 + d * 0.34, -0.22, 0.175],
        [-1.12 + d * 0.3, -0.115, 0.18],
        [-1, -0.105, 0.15],
      ],
      0.022,
      rope,
    );
    const x = d === 1 ? -0.3 : -1.36;
    tube(
      [
        [-1.05, -0.08, 0.15],
        [-0.98, -0.24, 0.13],
        [-0.98 + d * 0.21, -0.34, 0.1],
        [x, -0.3 + d * 0.115, 0.1],
      ],
      0.022,
      rope,
    );
    place(
      new T.CylinderGeometry(0.033, 0.033, 0.086, 12).rotateZ(pi * 0.36),
      trim,
      x,
      -0.3 + d * 0.115,
      0.1,
    );
  }
  for (const [group, parts] of batches) {
    for (const [material, geometries] of parts) {
      const part = new T.Mesh(
        mergeVertices(mergeGeometries(geometries)),
        material,
      );
      group.add(part);
    }
  }
}
await exportModel(scene, "arsenal");

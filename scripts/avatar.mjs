import assert from "node:assert/strict";
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { quantize, reorder } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { softenForearm } from "../creative/avatar/cuff.js";

// Keep the rig, positions and shader coordinates in the same rest space as the
// hand and belt sockets. A generic glTF position transform would break the fit.
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read("creative/avatar/tailored.glb");
const figure = (root) => root.listNodes().find(n => n.getName() === "Figure");
const body = figure(doc.getRoot()).getMesh().listPrimitives()[0];
softenForearm(body.getAttribute("POSITION").getArray(), body.getAttribute("NORMAL").getArray());
const vertices = body.getAttribute("POSITION").getCount();
for (const mesh of doc.getRoot().listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute("POSITION").getArray();
    for (let i = 0; i < pos.length; i++) pos[i] = Math.round(pos[i] * 131072) / 131072;
  }
}
await doc.transform(
  reorder({ encoder: MeshoptEncoder, target: "size" }),
  quantize({
    pattern: /^(TEXCOORD|JOINTS|WEIGHTS|COLOR)_0$/,
    patternTargets: /^NORMAL$/,
    quantizeTexcoord: 15, quantizeWeight: 12, quantizeNormal: 8,
  }),
);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({
  method: EXTMeshoptCompression.EncoderMethod.FILTER,
});
const path = "public/models/santoryu.glb";
await io.write(path, doc);
const check = (await io.read(path)).getRoot();
const actor = figure(check);
const prim = actor.getMesh().listPrimitives()[0];
assert.equal(prim.getAttribute("_DETAIL").getCount(), vertices);
assert.equal(prim.getAttribute("POSITION").getCount(), vertices);
assert.equal(prim.listTargets().length, 2);
assert.equal(actor.getSkin().listJoints().length, 13);
assert.equal(check.listAnimations().length, 1);
console.log("Avatar:", vertices, "vertices,", io.lastWriteBytes, "bytes");

import { mkdir } from "node:fs/promises";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { NodeIO } from "@gltf-transform/core";
import {
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};

export async function exportModel(model, name) {
  const data = await new GLTFExporter().parseAsync(model, { binary: true });
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  const doc = await io.readBinary(new Uint8Array(data));
  await doc.transform(
    meshopt({ encoder: MeshoptEncoder, quantizePosition: 16 }),
  );
  await mkdir("public/models", { recursive: true });
  await io.write("public/models/" + name + ".glb", doc);
  console.log(name, data.byteLength, "->", io.lastWriteBytes, "bytes");
}

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

// Only the small compressed sword file is shared. Each scene owns its parsed
// meshes, so leaving the entrance cannot dispose a sword in Zoro's hand.
let swordBytes: Promise<ArrayBuffer> | undefined;

async function fetchModel(name: string, signal?: AbortSignal) {
  const response = await fetch("/models/" + name + ".glb", { signal });
  if (!response.ok) throw new Error("Cannot load " + name);
  return response.arrayBuffer();
}

export async function loadModel(name: "arsenal" | "stand" | "santoryu", signal: AbortSignal) {
  if (name === "arsenal" && !swordBytes) {
    swordBytes = fetchModel("arsenal").catch((error) => {
      swordBytes = undefined;
      throw error;
    });
  }
  const bytes = name === "arsenal" ? await swordBytes! : await fetchModel(name, signal);
  signal.throwIfAborted();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return loader.parseAsync(bytes, "");
}

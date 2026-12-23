"use client";

import { useEffect, useRef } from "react";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { loadModel } from "@/lib/models";

type Props = {
  onFail: () => void;
  onReady: () => void;
};

function addShadows(rack: T.Group) {
  const circle = document.createElement("canvas");
  circle.width = circle.height = 64;
  const ctx = circle.getContext("2d");
  if (!ctx) return;
  const shade = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
  shade.addColorStop(0, "#000");
  shade.addColorStop(1, "#0000");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(circle);
  const geometry = new T.PlaneGeometry();
  const material = new T.MeshBasicMaterial({ map, transparent: true, opacity: .86, depthWrite: false });
  for (const [x, width, depth] of [[0,6.35,2.4],[-1.49,1.34,2.27],[1.72,1.34,2.27]]) {
    const patch = new T.Mesh(geometry,material);
    patch.position.set(x,0,0);
    patch.scale.set(width,depth,1);
    patch.rotation.x = -Math.PI/2;
    rack.add(patch);
  }
  return map;
}

// Project the nearest foot onto the deck, leaving the entry controls clear.
function fit(anchor: T.Group, camera: T.PerspectiveCamera) {
  const h = 2 * camera.position.z * Math.tan(T.MathUtils.degToRad(camera.fov/2));
  const portrait = camera.aspect <= 1.1;
  const scale = h * Math.min(camera.aspect * .115, portrait ? .119 : .143);
  const {x, y} = anchor.rotation;
  const depth = Math.sin(y)*1.96 + Math.cos(y)*.62;
  const footY = -(1.54 * Math.cos(x) + depth * Math.sin(x)) * scale;
  const footZ = (depth * Math.cos(x) - 1.54 * Math.sin(x)) * scale;
  const limit = -(portrait ? .166 : .25) * h * (1 - footZ / camera.position.z);
  anchor.position.y = Math.max(-(portrait ? .148 : .214) * h + scale * 1.54,limit - footY);
  anchor.scale.setScalar(scale);
}

export default function GateRack({ onFail, onReady }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const request = new AbortController();
    const { signal } = request;
    const scene = new T.Scene();
    let observer: ResizeObserver | undefined;
    let renderer: T.WebGLRenderer | undefined;
    let reflections: T.WebGLRenderTarget | undefined;
    let shadow: T.Texture | undefined;
    let frame = 0;
    async function prepare() {
      // Skip speculative mounts that React disposes within the same turn.
      await Promise.resolve();
      if (signal.aborted) return;
      const [stand, blades] = await Promise.all([
        loadModel("stand", signal),
        loadModel("arsenal", signal),
      ]);
      if (signal.aborted) return;
      const rack = stand.scene;
      rack.position.y = -1.54;
      const pivot = new T.Group();
      pivot.rotation.set(.15,.38,0);
      pivot.add(rack);
      scene.add(pivot);
      ["Wado","Sandai","Enma"].forEach((name,i) => {
        const pair = new T.Group();
        pair.add(blades.scene.getObjectByName(name)!, blades.scene.getObjectByName(name + "Cover")!);
        pair.position.set(0,2.81 - i*.84,.03);
        pair.rotation.z = -.029;
        rack.add(pair);
      });
      shadow = addShadows(rack);
      const gl = renderer = new T.WebGLRenderer({ canvas: el, alpha: true, antialias: true });
      gl.toneMapping = T.ACESFilmicToneMapping;
      el.addEventListener("webglcontextlost", onFail, { once:true,signal });
      const camera = new T.PerspectiveCamera(30,1,.1,50);
      camera.position.z = 12;
      const studio = new RoomEnvironment();
      const generator = new T.PMREMGenerator(gl);
      reflections = generator.fromScene(studio,.035,.1,100,{size:64});
      studio.dispose();
      generator.dispose();
      scene.environment = reflections.texture;
      scene.environmentIntensity = .65;
      const sun = new T.DirectionalLight(0xfff2d8,1.85);
      sun.position.set(-3,5,4);
      const rim = new T.DirectionalLight(0x78ffe5,3.2);
      rim.position.set(1,4,-4);
      const lamp = new T.PointLight(0xffad59,14);
      lamp.position.set(4,1.6,2);
      scene.add(new T.HemisphereLight(0xd4ffff,0x382126,.61),sun,rim,lamp);

      // No animation loop, raycasting, or shadow-map passes at the entrance.
      let first = true;
      function draw() {
        const w = el.clientWidth, h = el.clientHeight;
        if (!w || !h || signal.aborted) return;
        gl.setDrawingBufferSize(w,h,Math.min(window.devicePixelRatio,2,Math.sqrt(2_100_000/(w*h))));
        camera.aspect = w/h;
        camera.updateProjectionMatrix();
        fit(pivot,camera);
        gl.render(scene,camera);
        if (first) {
          first = false;
          frame = requestAnimationFrame(onReady);
        }
      }
      observer = new ResizeObserver(draw);
      observer.observe(el);
    }
    void prepare().catch(() => { if (!signal.aborted) onFail(); });
    return () => {
      request.abort();
      cancelAnimationFrame(frame);
      observer?.disconnect();
      scene.traverse((item) => {
        if (!(item instanceof T.Mesh)) return;
        item.geometry.dispose();
        item.material.dispose();
      });
      shadow?.dispose();
      reflections?.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
    };
  },[onReady,onFail]);
  return <canvas className="gateRack" ref={canvas} aria-hidden="true" />;
}

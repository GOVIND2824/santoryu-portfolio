"use client";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import {
  ReflectionStudio,
  SwordBoundary,
  useSword,
} from "@/components/SwordAssets";
import { easing } from "maath";
import * as T from "three";
type Props = {
  selected: number | null;
  light: boolean;
  still: boolean;
  visible: boolean;
  onSelect: (i: number) => void;
  zoom: number;
  reset: number;
  onFail: () => void;
};

const aura = ["#6dffce", "#ff4f31", "#ba51ff"];
// Keep the ink contour and reflected light sharp at every inspection zoom.
const steel = {
  vertexShader: `
    varying vec3 local;
    varying vec3 n;
    void main(){
      local=position;
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec3 local;
    varying vec3 n;
    uniform float clock;
    uniform vec3 accent;
    void main(){
      float t=(local.x+1.72)/5.38;
      float y=(local.y-.24*t*t)/(.089*max(.05,min(1.,(1.-t)/.06)));
      float wave=sin(local.x*23.)*.075+sin(local.x*41.)*.04;
      vec3 ink=mix(vec3(.008,.018,.032),accent*.19,.55);
      float reflection=pow(abs(dot(normalize(n),normalize(vec3(.3,.65,.87)))),8.);
      vec3 color=mix(ink,vec3(.46,.58,.66),smoothstep(.06,.13,-y+wave));
      color+=.4*reflection+.7*accent*exp(-abs(y-wave+.1)*18.);
      color+=vec3(.84,.96,1.)*smoothstep(.75,.87,abs(y));
      color+=vec3(.8)*exp(-abs(local.x+y*.21-mod(clock*2.,10.)+3.)*6.);
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};
// A curved, faceted ribbon for the stylized silver and lacquer surfaces.
function ribbon(start: number, end: number, r: number) {
  const points: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= 64; i++) {
    const f = i / 64;
    const x = start + (end - start) * f;
    const y = 0.24 * f * f;
    const h = r * (f > 0.94 && r < 0.1 ? Math.max(0.02, (1 - f) / 0.06) : 1);
    for (let j = 0; j <= 12; j++) {
      const theta = (j / 12) * Math.PI * 2;
      points.push(x, y + h * Math.cos(theta), h * 0.64 * Math.sin(theta));
      if (i && j) {
        const a = i * 13 + j;
        indices.push(a - 14, a - 13, a, a - 14, a, a - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function Model({
  i,
  selected,
  light,
  still,
  zoom,
  onSelect,
  reset,
}: Props & { i: number }) {
  const group = useRef<T.Group>(null!),
    cover = useRef<T.Group>(null!),
    glow = useRef<T.Group>(null!);
  const { viewport } = useThree();
  const show = selected === i;
  const width = Math.min(viewport.width, viewport.height * 1.86);
  const metal = useMemo(() => ribbon(-1.72, 3.66, 0.089), []);
  const uniforms = useMemo(
    () => ({ clock: { value: 0 }, accent: { value: new T.Color(aura[i]) } }),
    [i],
  );
  const parts = useSword(i);
  const drag = useRef({ x: 0, y: 0, down: false, turn: 0, roll: 0, moved: 0 });
  const progress = useRef(0);
  useEffect(() => {
    drag.current.turn = drag.current.roll = 0;
    drag.current.down = false;
  }, [reset]);
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    uniforms.clock.value = still ? 0 : t;
    const dt = Math.min(0.25, delta);
    const travel = still
      ? show
        ? 1
        : 0
      : T.MathUtils.clamp(
          progress.current + (show ? dt : -dt * 1.7) / 1.5,
          0,
          1,
        );
    progress.current = travel;
    const amount = T.MathUtils.smootherstep(travel, 0.11, 1);
    const other = selected !== null && !show;
    const scale = width * 0.119 * (show ? zoom : 1);
    const k = still ? 0.001 : 0.16;
    const { turn, roll } = drag.current;
    const sway = still ? 0 : Math.sin(t * 0.58 + i) * 0.025;
    easing.damp3(
      group.current.position,
      [
        (-0.02 * Math.sin(amount * Math.PI) +
          (show ? 0.24 * (zoom - 1) * Math.cos(turn) : 0)) *
          width,
        other
          ? (i === 0 ? 1 : -1) * viewport.height
          : show
            ? Math.min(0.09 * viewport.height, 1)
            : (0.96 - i) * width * 0.127,
        0,
      ],
      k,
      delta,
    );
    easing.damp3(group.current.scale, [scale, scale, scale], k, delta);
    easing.damp(
      group.current.rotation,
      "z",
      show ? 0.29 + sway : 0.135 + sway * 0.24,
      k,
      delta,
    );
    easing.damp(
      group.current.rotation,
      "y",
      show ? turn - 0.23 : (still ? 0 : state.pointer.x * 0.11) - 0.23,
      k,
      delta,
    );
    easing.damp(
      group.current.rotation,
      "x",
      show ? roll : 0.2 + (still ? 0 : state.pointer.y * 0.13),
      k,
      delta,
    );
    cover.current.position.x = amount * 6.1;
    cover.current.position.y = amount * amount * 0.29;
    cover.current.rotation.z = amount * 0.089;
    cover.current.visible = amount < 0.93;
    glow.current.visible = show && travel > 0.14 && travel < 0.85 && !still;
    glow.current.position.x = cover.current.position.x - 1.74;
  });
  return (
    <group
      ref={group}
      visible={selected === null || show}
      scale={width * 0.115}
      position={[0, (0.96 - i) * width * 0.127, 0]}
      onPointerDown={(e) => {
        if (selected !== null && !show) return;
        e.stopPropagation();
        drag.current = {
          ...drag.current,
          x: e.clientX,
          y: e.clientY,
          moved: 0,
          down: true,
        };
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (!d.down) return;
        e.stopPropagation();
        d.down = false;
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
        if (d.moved < 6 && !show) onSelect(i);
      }}
      onPointerCancel={() => {
        drag.current.down = false;
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d.down) return;
        const x = e.clientX - d.x,
          y = e.clientY - d.y;
        d.moved += Math.abs(x) + Math.abs(y);
        d.turn += x * 0.015;
        d.roll += y * 0.015;
        d.x = e.clientX;
        d.y = e.clientY;
      }}
      onPointerOver={(e) => {
        (e.nativeEvent.target as HTMLElement).style.cursor = show
          ? "grab"
          : "pointer";
      }}
      onPointerOut={(e) => {
        (e.nativeEvent.target as HTMLElement).style.cursor = "";
      }}
    >
      <mesh visible={false}>
        <boxGeometry args={[7.55, 0.54, 0.45]} />
      </mesh>
      <mesh geometry={metal} castShadow>
        <shaderMaterial {...steel} uniforms={uniforms} side={T.DoubleSide} />
      </mesh>
      <primitive object={parts.body} />
      <group ref={cover}>
        <primitive object={parts.cover} />
      </group>
      <group ref={glow}>
        <Sparkles
          count={light ? 10 : 36}
          scale={[1.1, 1.25, 0.55]}
          speed={2}
          color="#ffaf50"
          size={4}
        />
        <pointLight color="#ff8b29" intensity={1.8} distance={2} />
      </group>
    </group>
  );
}
export default function Relics(props: Props) {
  return (
    <SwordBoundary onFail={props.onFail}>
      <Canvas
        orthographic
        frameloop={props.visible ? "always" : "never"}
        dpr={props.light ? [1, 1.35] : [1, 1.75]}
        shadows={props.light ? false : "soft"}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 0, 15], zoom: 60, near: 0.1, far: 100 }}
        onCreated={({ gl }) =>
          gl.domElement.addEventListener("webglcontextlost", props.onFail, {
            once: true,
          })
        }
      >
        <ReflectionStudio />
        <ambientLight intensity={0.39} />
        <directionalLight
          castShadow={!props.light}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.009}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          position={[-3, 6, 4]}
          intensity={2.38}
        />
        <directionalLight
          position={[-4, -2, 2]}
          color="#9df5df"
          intensity={0.83}
        />
        <Suspense fallback={null}>
          <Float
            speed={props.still ? 0 : 1}
            rotationIntensity={0}
            floatIntensity={0.22}
          >
            {[0, 1, 2].map((i) => (
              <Model key={i} i={i} {...props} />
            ))}
          </Float>
        </Suspense>
      </Canvas>
    </SwordBoundary>
  );
}

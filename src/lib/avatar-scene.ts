import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { loadModel } from "@/lib/models";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { finishFigure } from "@avatar/finish.js";
import { equip } from "@avatar/equipment.js";
import { avatarPixelRatio, scenes, type AvatarState, type AvatarControls } from "@/lib/avatar";

const { clamp, damp, lerp, smoothstep } = T.MathUtils;
const V = T.Vector3;

function release(objects: T.Object3D[]) {
  const materials = new Set<T.Material>();
  const geometry = new Set<T.BufferGeometry>();
  for (const root of objects) root.traverse((item) => {
    if (item instanceof T.SkinnedMesh) item.skeleton.dispose();
    if (!(item instanceof T.Mesh)) return;
    geometry.add(item.geometry);
    for (const mat of [item.material].flat()) materials.add(mat);
  });
  for (const geo of geometry) geo.dispose();
  for (const mat of materials) {
    if (mat instanceof T.MeshStandardMaterial && mat.map) {
      const image = mat.map.source.data;
      if (typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) image.close();
      mat.map.dispose();
    }
    mat.dispose();
  }
}

export async function mountAvatar(canvas: HTMLCanvasElement, initial: AvatarState,
  signal: AbortSignal, ready: () => void, fail: () => void, tap: () => void,
): Promise<AvatarControls | undefined> {
  const parts: GLTF[] = [];
  async function read(file: "santoryu" | "arsenal") {
    const gltf = await loadModel(file, signal);
    if (signal.aborted) release([gltf.scene]);
    else parts.push(gltf);
    return gltf;
  }
  let renderer: T.WebGLRenderer | undefined;
  try {
    const [actor, arsenal] = await Promise.all([read("santoryu"),read("arsenal")]);
    if (signal.aborted) return;
    renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:"high-performance" });
    canvas.addEventListener("webglcontextlost",fail,{once:true,signal});
    return stage(renderer,actor,arsenal,initial,signal,ready,fail,tap);
  } catch (error) {
    release(parts.map(part => part.scene));
    renderer?.dispose();
    if (!signal.aborted) throw error;
  }
}

function stage(renderer: T.WebGLRenderer, actor: GLTF, arsenal: GLTF, initial: AvatarState,
  signal: AbortSignal, ready: () => void, fail: () => void, tap: () => void,
): AvatarControls {
  const canvas = renderer.domElement;
  const scene = new T.Scene();
  scene.add(actor.scene);
  const mixer = new T.AnimationMixer(actor.scene);
  mixer.clipAction(actor.animations[0]).play();
  const bone = (name: string) => actor.scene.getObjectByName(name)!;
  const head = bone("Head"), chest = bone("Chest"), shoulder = bone("ShoulderR");
  const rest = head.quaternion.clone();
  const chestPose = chest.quaternion.clone();
  const shoulderPose = shoulder.quaternion.clone();
  const body = bone("Figure") as T.SkinnedMesh;
  const surface = finishFigure(body);
  const lips: T.Mesh[] = [], lids: T.Mesh[] = [];
  actor.scene.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    if (object.name !== "Nail_beds") object.material.roughness = .94;
    object.material.side = T.FrontSide;
    if (object.morphTargetDictionary?.Blink !== undefined) lids.push(object);
    if (object.morphTargetDictionary?.Open !== undefined) lips.push(object);
  });
  const gear = equip(scene,arsenal.scene,surface,renderer);
  // Keep studio reflections on the fittings, not the cel-shaded skin.
  if (body.material instanceof T.MeshStandardMaterial) {
    body.material.envMapIntensity = .025;
    if (body.material.map) {
      body.material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
  }
  scene.environmentIntensity = .27;
  function light(color:number,power:number,x:number,y:number,z:number) {
    const lamp = new T.DirectionalLight(color,power);
    lamp.position.set(x,y,z);
    scene.add(lamp);
    return lamp;
  }
  scene.add(new T.HemisphereLight(0xedfff7,0xb57573,.87));
  light(0xffebd7,1.57,-3,4,5);
  const rim = light(0x57ffb7,3,2,2,-4);
  const warm = light(0xffe0ae,1.4,-3,1,-3);
  const camera = new T.PerspectiveCamera(31,1,.018,18);
  const controls = new OrbitControls(camera,canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = .145;
  controls.rotateSpeed = .84;
  const gaze = new T.Vector2(), impact = new T.Vector2(), speed = new V();
  const wind = surface.wind.value;
  const orbit = new T.Spherical(), target = new V(), from = new V();
  let settings = initial;
  let running = true, visible = true, started = false;
  let raf = 0, previous = 0, elapsed = 0, blinkAt = 2.6, burst = -10, nod = -2;
  let pitch = 0, yaw = 0, twist = 0, lift = 0, energy = 0, open = 0, round = 0;
  let startAngle = 0, startTilt = 0, radius = 0, destAngle = 0, destTilt = 0;
  let homeRadius = 1, homeHeight = 0, closeRadius = 0, travel = 1;
  let lastSpin = 0, lastRise = 0, pageY = window.scrollY;
  let width = 0, height = 0, density = 0, activeUntil = 0;
  const tone = new T.Color(), fill = new T.Color();
  let chapter = scenes[settings.route as keyof typeof scenes] ?? scenes["/"];
  function isActive() {
    return running && !signal.aborted && !document.hidden && visible && !settings.blocked;
  }
  function wake() {
    if (!raf && isActive()) raf = requestAnimationFrame(draw);
  }
  function frame(instant = false) {
    const {frame: view, focused, paused} = settings;
    const inline = view === "scene";
    const narrow = camera.aspect < .85;
    const full = view === "full" && !focused;
    const story = inline && !focused;
    const hero = settings.route === "/";
    const half = full ? Math.max(1.29,.714 / camera.aspect) :
      story ? Math.max(chapter.size,chapter.width / camera.aspect) :
      Math.max(.52,.34 / camera.aspect);
    const cy = full ? -.053 : story ? chapter.height :
      narrow ? .56 : .567;
    target.set(full ? -.041 : story && hero ? -.132 : -.018,cy,0);
    homeHeight = cy;
    homeRadius = half / Math.tan(T.MathUtils.degToRad(camera.fov/2));
    destAngle = story ? chapter.yaw : full ? -.135 : .08;
    destTilt = story ? chapter.tilt : 1.51;
    startAngle = controls.getAzimuthalAngle();
    startTilt = controls.getPolarAngle();
    radius = controls.getDistance();
    from.copy(controls.target);
    travel = instant || paused ? 1 : 0;
    closeRadius = full ? 1.94 : .814;
    controls.minDistance = travel === 1 ? closeRadius : Math.min(closeRadius,radius);
    controls.maxDistance = Math.max(5,homeRadius,travel === 1 ? 0 : radius);
    controls.minPolarAngle = 1.04;
    controls.maxPolarAngle = 2.04;
    controls.enableZoom = !inline;
    controls.enableDamping = !paused;
    canvas.style.touchAction = inline ? "pan-y pinch-zoom" : "none";
    if (travel === 1) {
      controls.target.copy(target);
      camera.position.setFromSphericalCoords(homeRadius,destTilt,destAngle).add(target);
      controls.update();
      lastSpin = controls.getAzimuthalAngle();
      lastRise = controls.getPolarAngle();
    }
    wake();
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = avatarPixelRatio(w, h, window.devicePixelRatio, settings.light, settings.frame !== "scene");
    const changed = width !== w || height !== h;
    if (!changed && density === ratio) return;
    width = w;
    height = h;
    density = ratio;
    renderer.setDrawingBufferSize(width, height, density);
    if (!changed) { wake(); return; }
    camera.aspect = width/height;
    camera.updateProjectionMatrix();
    frame(true);
  }
  window.addEventListener("resize",resize,{signal});
  function cancelMove() {
    if (travel >= 1) return;
    travel = 1;
    controls.minDistance = closeRadius;
    controls.target.copy(target);
    camera.position.setFromSphericalCoords(homeRadius,destTilt,destAngle).add(target);
    controls.update();
  }
  function zoom(factor:number) {
    cancelMove();
    const r = clamp(controls.getDistance()*factor,controls.minDistance,controls.maxDistance);
    camera.position.sub(controls.target).setLength(r).add(controls.target);
    controls.update();
    wake();
  }
  controls.addEventListener("start",cancelMove);
  function interact() {
    activeUntil = performance.now() + 400;
    wake();
  }
  controls.addEventListener("change",interact);
  function react() {
    if (settings.blocked || settings.paused) return;
    nod = elapsed;
    impact.y = .25;
    wake();
  }
  let x = 0, y = 0, dragged = true;
  canvas.addEventListener("pointerdown",e=>{
    if (!e.isPrimary) { dragged=true; return; }
    x=e.clientX; y=e.clientY; dragged=e.button!==0;
  },{signal});
  canvas.addEventListener("pointercancel",()=>{dragged=true;},{signal});
  canvas.addEventListener("click",e=>{
    if (e.detail && (dragged || Math.hypot(e.clientX-x,e.clientY-y)>6)) return;
    react();
    tap();
  },{signal});
  canvas.addEventListener("keydown",e=>{
    if (e.key === "Enter" || e.key === " ") {
      if (!e.repeat) { react(); tap(); }
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      cancelMove();
      camera.position.sub(controls.target).applyAxisAngle(camera.up,e.key === "ArrowLeft" ? -.19 : .19).add(controls.target);
      controls.update();
      wake();
    } else if (e.key === "Home") frame();
    else if (e.key === "+" || e.key === "=") zoom(.8);
    else if (e.key === "-") zoom(1.25);
    else return;
    e.preventDefault();
  },{signal});
  window.addEventListener("pointermove",e=>{
    if (!dragged && Math.hypot(e.clientX-x,e.clientY-y)>6) dragged=true;
    if (!isActive() || settings.paused) return;
    interact();
    gaze.set(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1);
    impact.x = clamp(impact.x+(e.movementX || 0)/190,-1,1);
    impact.y = clamp(impact.y-(e.movementY || 0)/190,-1,1);
  },{signal,passive:true});
  document.addEventListener("pointerleave",()=>gaze.set(0,0),{signal});
  window.addEventListener("scroll",()=>{
    if (isActive() && !settings.paused) {
      interact();
      impact.y=clamp(impact.y+(window.scrollY-pageY)/115,-1,1);
      gaze.y=clamp(gaze.y+(window.scrollY-pageY)/430,-.7,.7);
    }
    pageY=window.scrollY;
  },{signal,passive:true});
  document.addEventListener("toggle",e=>{
    if (e.target instanceof HTMLDetailsElement && e.target.open) react();
  },{signal,capture:true});
  document.addEventListener("visibilitychange",()=>{previous=0;wake();},{signal});
  const bounds = new ResizeObserver(resize);
  bounds.observe(canvas);
  const visibility = new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    previous=0;
    wake();
  });
  visibility.observe(canvas);
  resize();
  // The first frame is rendered even behind a film, but idle motion is suspended.
  if (width && height) render(0);
  function draw(ms:number) {
    raf=0;
    if (!isActive()) return;
    const delta = previous ? ms-previous : 16;
    // Spend frames on gestures, poses, and speech. Idle breathing and cloth
    // can run at 30 fps (24 on smaller devices) at the same spatial detail.
    const busy = settings.speaking || ms < activeUntil || travel < 1 || elapsed-burst < 3.4 || elapsed-nod < .7;
    const interval = busy ? 15 : settings.light ? 39 : 31;
    if (previous && !settings.paused && delta < interval) { wake(); return; }
    previous=ms;
    try {
      render(Math.min(.075,delta*.001));
    } catch (err) {
      console.error(err);
      fail();
      return;
    }
    if (!settings.paused || travel<1) wake();
  }
  function render(dt:number) {
    if (travel<1) {
      travel = Math.min(1,travel+dt/.68);
      const k = T.MathUtils.smootherstep(travel,0,1);
      const arc = Math.atan2(Math.sin(destAngle-startAngle),Math.cos(destAngle-startAngle));
      orbit.set(lerp(radius,homeRadius,k),lerp(startTilt,destTilt,k),startAngle+arc*k);
      controls.target.lerpVectors(from,target,k);
      camera.position.setFromSpherical(orbit).add(controls.target);
      if (travel===1) controls.minDistance=closeRadius;
    }
    controls.update();
    const angle=controls.getAzimuthalAngle(), tilt=controls.getPolarAngle();
    const spin=Math.atan2(Math.sin(angle-lastSpin),Math.cos(angle-lastSpin));
    const rise=tilt-lastRise;
    lastSpin=angle; lastRise=tilt;
    const paused=settings.paused;
    if (!paused) elapsed+=dt;
    const age=elapsed-burst;
    const power=paused ? 0 : smoothstep(age,0,.25)*(1-smoothstep(age,1.85,3.4));
    surface.time.value=elapsed;
    surface.power.value=power;
    if (!paused && dt>0) {
      const inv=1/Math.max(.008,dt);
      const lateral=clamp((travel<1?.25:1)*spin*inv*.122+impact.x*.52,-1,1);
      const vertical=clamp(rise*inv*.21+impact.y*.5,-1,1);
      const count=Math.ceil(dt/.009);
      for(let i=0;i<count;i++) {
        const step=dt/count;
        speed.x+=((lateral-wind.x)*99-speed.x*12)*step;
        speed.y+=((vertical-wind.y)*126-speed.y*13)*step;
        speed.z+=((lateral-wind.z)*256-speed.z*10)*step;
        wind.addScaledVector(speed,step);
      }
      impact.multiplyScalar(Math.exp(-8*dt));
    }
    const front=Math.max(0,Math.cos(angle));
    const attention=settings.focused ? .21 : 1;
    const horizontal=front*(gaze.x*attention+Math.sin(angle)*.63);
    const beat=paused ? 0 : Math.sin(Math.PI*clamp((elapsed-nod)/.7,0,1))**2;
    const inScene=settings.frame==="scene" && !settings.focused;
    const turn=inScene ? chapter.turn : 0;
    const pace=paused || !started ? 1 : 1-Math.exp(-dt*5.3);
    twist=lerp(twist,turn,pace);
    lift=lerp(lift,inScene && settings.sword ? .039 : 0,pace);
    energy=lerp(energy,inScene && settings.sword ? .57 : 0,pace);
    rim.color.lerp(tone.set(inScene ? chapter.rim : 0x62ffbf),pace);
    warm.color.lerp(fill.set(inScene ? chapter.warmth : 0xffce89),pace);
    rim.intensity=3.2+power*4.8+energy;
    // Three skips writes on constant keyframes. Restore the last unmodified
    // pose before mixing, or an additive shoulder turn accumulates each frame.
    chest.quaternion.copy(chestPose);
    shoulder.quaternion.copy(shoulderPose);
    mixer.setTime(elapsed);
    chestPose.copy(chest.quaternion);
    shoulderPose.copy(shoulder.quaternion);
    chest.rotateY(twist*.41);
    shoulder.rotateX(lift+power*.027);
    gear.update(elapsed,wind.x,wind.y,wind.z,power);
    const eyes=surface.eyes.value;
    if(!paused) {
      eyes.x=damp(eyes.x,horizontal,14,dt);
      eyes.y=damp(eyes.y,gaze.y*front*attention,12,dt);
      yaw=damp(yaw,horizontal*.13,5,dt);
      pitch=damp(pitch,gaze.y*.066*front*attention,5,dt);
    }
    // Each pose already blends across sounds using the media clock. A second
    // frame-based damping pass would put the jaw behind fast consonants.
    const speech=paused || !settings.speaking ? null : settings.mouth();
    open=speech?.open ?? 0;
    round=speech?.round ?? 0;
    head.quaternion.copy(rest);
    head.rotateY(yaw+twist);
    head.rotateX(pitch+.067*beat-.012*Math.sin(elapsed*1.57)+.056*power+.061*energy);
    const blink=paused ? 0 : 1-smoothstep(Math.abs(elapsed-blinkAt),.027,elapsed<blinkAt?.105:.166);
    surface.blink.value=blink;
    for(const lid of lids) lid.morphTargetInfluences![lid.morphTargetDictionary!.Blink]=blink;
    if (elapsed>blinkAt+.2) blinkAt=elapsed+3.1+1.9*Math.random();
    for(const part of lips){
      const {Open,Round}=part.morphTargetDictionary!;
      part.morphTargetInfluences![Open]=open;
      part.morphTargetInfluences![Round]=round;
    }
    if (travel===1) {
      const close=clamp((homeRadius-controls.getDistance())/Math.max(.01,homeRadius-closeRadius),0,1);
      const y=lerp(homeHeight,settings.frame==="full" ? .46 : .79,close);
      camera.position.y+=y-controls.target.y;
      controls.target.y=y;
    }
    renderer.render(scene,camera);
    if (!started) { started=true;ready(); }
  }
  return {
    reset:()=>frame(),
    zoom,
    power(active) { burst=active ? elapsed : -10; wake(); },
    update(next) {
      const prev=settings;
      settings=next;
      chapter=scenes[next.route as keyof typeof scenes] ?? scenes["/"];
      const arrival=prev.route!==next.route || prev.chapter!==next.chapter;
      if (arrival || next.paused || next.blocked || next.focused) burst=-10;
      if (prev.light!==next.light || prev.frame!==next.frame) resize();
      if (arrival || prev.frame!==next.frame || prev.focused!==next.focused) {
        frame(next.paused);
        react();
      }
      if (prev.sword!==next.sword) {
        react();
        if (next.sword && !next.paused) burst=elapsed;
      }
      if (prev.paused!==next.paused) {
        controls.enableDamping=!next.paused;
        if (next.paused) cancelMove();
      }
      if (prev.blocked!==next.blocked) previous=0;
      wake();
    },
    dispose() {
      running=false;
      cancelAnimationFrame(raf);
      bounds.disconnect();
      visibility.disconnect();
      controls.dispose();
      mixer.stopAllAction();
      mixer.uncacheRoot(actor.scene);
      gear.dispose();
      release([scene,arsenal.scene]);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

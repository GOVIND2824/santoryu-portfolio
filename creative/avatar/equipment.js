import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { fitBelt, sheathMounts, mouthOffset, wrapWaist } from "./sash.js";

const V = (x,y,z) => new T.Vector3(x,y,z);
const gold = new T.MeshStandardMaterial({color:0xf2b644,metalness:.83,roughness:.22});
const pale = new T.MeshStandardMaterial({color:0xffda87,metalness:.76,roughness:.17});
const bronze = new T.MeshStandardMaterial({color:0x683517,metalness:.73,roughness:.34});
const lining = new T.MeshStandardMaterial({color:0x140a1b,roughness:.86});

function shadows(scene) {
  const mat=new T.ShaderMaterial({
    vertexShader:`
      varying vec2 local;
      void main(){
        local=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 local;
      void main(){
        float distance2=dot(local,local);
        float opacity=.62*exp(-5.*distance2)+.38*exp(-15.*distance2);
        gl_FragColor=vec4(.002,.003,.004,opacity);
      }`,
    depthWrite:false,transparent:true
  });
  const shape=new T.PlaneGeometry(.49,.89).rotateX(-Math.PI/2);
  for(const side of [-1,1]){
    const shadow=mesh(scene,shape,mat,side*.323,-.873,.084);
    shadow.rotation.y=side<0?-.57:.76;
    shadow.name="Contact";
    shadow.renderOrder=-1;
  }
}

function weltStitches(scene) {
  // Sample the actual outline, not a generic oval: the boots have different toe angles.
  const position=scene.getObjectByName("Figure").geometry.attributes.position;
  const thread=[];
  for (const side of [-1,1]) {
    const center=V(side*.322,-.852,.086);
    const ring=new Map();
    for(let i=0;i<position.count;i++) {
      const p=V(0,0,0).fromBufferAttribute(position,i);
      if(Math.abs(p.y+.852)>.00001 || p.x*side<0) continue;
      const angle=Math.atan2(p.z-center.z,p.x-center.x);
      ring.set(angle,p.sub(center).multiplyScalar(1.003).add(center));
    }
    if(ring.size<12) continue;
    const path=new T.CatmullRomCurve3([...ring.keys()].sort((a,b)=>a-b).map(a=>ring.get(a)),true);
    const samples=path.getSpacedPoints(156);
    for (let i=0;i<156;i+=2) {
      const a=samples[i],b=samples[i+1];
      const axis=V(0,1,0);
      const rot=new T.Quaternion().setFromUnitVectors(axis,b.clone().sub(a).normalize());
      const c=a.clone().lerp(b,.5);
      thread.push(new T.CylinderGeometry(.00067,.00067,a.distanceTo(b)*1.36,4,1,true)
        .applyQuaternion(rot).translate(c.x,c.y,c.z));
    }
  }
  if(thread.length) {
    const stitch=new T.MeshStandardMaterial({color:0xab7954,roughness:.89});
    mesh(scene,mergeGeometries(thread),stitch).name="Boot stitching";
  }
}

function mesh(parent, geometry, material, x=0,y=0,z=0) {
  const part = new T.Mesh(geometry,material);
  part.position.set(x,y,z);
  parent.add(part);
  return part;
}

// Socket transforms are measured in the supplied scan's rest space.
function socket(scene, name, position, bone) {
  const parent = scene.getObjectByName(bone);
  const pivot = new T.Group();
  pivot.name = name;
  pivot.position.fromArray(position);
  parent.attach(pivot);
  const swing = new T.Group();
  swing.name = name+" swing";
  pivot.add(swing);
  return swing;
}

function orient(group, axis, outward, size) {
  const a=V(...axis).normalize();
  const b=V(...outward).cross(a).normalize();
  group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,V(0,0,0).crossVectors(a,b)));
  group.scale.setScalar(size);
}

// A flat spine, two bevels, and a much thinner cutting edge meet at the tip.
// The line follows the same 5.38-unit span and curvature as the Arsenal blade.
function profile(t) {
  const end = Math.max(0,(t-.928)/.072);
  const half = (.112-.026*t)*(1-end*end);
  const center = -.24*t*t - (.112-.026*t)*end*end;
  return [-1.73+5.38*t,center,half];
}

function blade(motion) {
  const points=[],uv=[],indices=[];
  const contour=[[-1,-.016],[-.52,-.029],[.37,-.019],[.94,-.003],[1,0],[.94,.003],[.37,.019],[-.52,.029],[-1,.016]];
  for(let i=0;i<=112;i++) {
    const t=i/112;
    const [x,y,r]=profile(t);
    for(let j=0;j<contour.length;j++) {
      const [level,thickness]=contour[j];
      points.push(x,y+level*r,thickness*r/.112);
      uv.push(t,level);
      if (i) {
        const a=i*contour.length+j, b=i*contour.length+(j+1)%contour.length;
        indices.push(a-9,b-9,b,a-9,b,a);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const facets=geometry.toNonIndexed();
  geometry.dispose();
  facets.computeVertexNormals();
  if(!motion) {
    const colors=[];
    const coords=facets.getAttribute("uv");
    for(let k=0;k<coords.count;k++){
      const h=coords.getY(k);
      const color=h>.9 ? 0xf5ffff : h>0 ? 0xb5cced : h<-.93 ? 0x76688d : 0x392e54;
      colors.push(...new T.Color(color).toArray());
    }
    facets.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    const steel=new T.Mesh(facets,new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.26,side:T.DoubleSide}));
    steel.name="Enma steel";
    return steel;
  }
  const material = new T.ShaderMaterial({
    uniforms:{time:motion.time,power:motion.power},side:T.DoubleSide,
    vertexShader:`
      varying vec2 vSteel;
      varying vec3 vNormal, vEye;
      void main(){
        vSteel=uv;
        vNormal=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vEye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float time,power;
      varying vec2 vSteel;
      varying vec3 vNormal,vEye;
      void main(){
        float s=vSteel.x, h=vSteel.y;
        vec3 n=normalize(vNormal);
        vec3 dir=normalize(vEye);
        vec3 ray=reflect(-dir,n);
        float light=.5+.5*cos(ray.y*11.+ray.x*4.);
        float hamon=.02+.151*sin(54.*s)+.061*sin(113.*s+.42)+.04*cos(28.*s);
        float boundary=smoothstep(-.025,.025,h-hamon);
        vec3 color=mix(vec3(.019,.015,.046)+vec3(.084,.058,.15)*light,
                       mix(vec3(.17,.24,.33),vec3(.74,.81,.94),light),boundary);
        color+=.12*vec3(.54,.43,.87)*exp(-abs(h-hamon)*15.);
        color+=vec3(.16,.15,.22)*smoothstep(.93,.99,-h);
        color+=vec3(.19,.19,.23)*exp(-abs(h+.53)*30.);
        color+=vec3(.33,.44,.59)*smoothstep(.71,.97,h);
        float spec=exp(-abs(s+.038*h-fract(time*.265)*1.56+.22)*35.);
        color+=vec3(.64,.68,.88)*spec;
        color+=vec3(.12,.88,.43)*power*(smoothstep(.21,1.,h)+.27*spec);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const steel=new T.Mesh(facets,material);
  steel.name="Enma steel";
  return steel;
}

function wake(motion) {
  const points=[],bands=[],indices=[];
  for (let j=0;j<3;j++) {
    for (let i=0;i<=96;i++) {
      const t=i/96, [x,y,r]=profile(t);
      const n=points.length/3;
      for (const side of [-1,1]) {
        points.push(x,y+r,0);
        bands.push(t,side,j);
      }
      if(i) indices.push(n-2,n-1,n,n-1,n+1,n);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geometry.setAttribute("ribbon",new T.Float32BufferAttribute(bands,3));
  geometry.setIndex(indices);
  const material = new T.ShaderMaterial({
    uniforms: {time:motion.time,power:motion.power},
    vertexShader:`
      attribute vec3 ribbon;
      uniform float time,power;
      varying vec3 band;
      void main(){
        band=ribbon;
        float t=band.x, layer=band.z;
        float pulse=sin(31.*t-7.4*time+layer*2.1)+.45*sin(54.*t-11.*time);
        float spread=pow(max(sin(t*3.141593),0.),.52);
        float lift=layer==0. ? 0. : (.113+.09*layer+.12*pulse);
        vec3 p=position;
        p.y+=spread*power*(lift+band.y*(layer==0. ? .16 : .067+.035*pulse));
        p.z+=spread*layer*.048*pulse;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float time,power;
      varying vec3 band;
      void main(){
        float t=band.x;
        float flame=pow(max(1.-abs(band.y),0.),2.);
        float scale=band.z==0. ? 1. : smoothstep(-.68,.56,sin(t*23.-time*7.+band.z));
        vec3 color=mix(vec3(.015,.91,.43),vec3(.69,1.,.79),pow(flame,3.));
        gl_FragColor=vec4(color,power*flame*scale*smoothstep(0.,.08,t)*smoothstep(0.,.08,1.-t));
      }`,
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
  });
  const trails=new T.Mesh(geometry,material);
  trails.frustumCulled=false;
  trails.visible=false;
  return trails;
}

function earring(scene,i) {
  const jewelry=socket(scene,"Left ear "+(i+1),[.061+.0045*i,.772+.0028*i,.068-.0095*i],"Head");
  const loop = new T.TorusGeometry(.006,.00138,8,22).rotateY(.58);
  const drop = new T.LatheGeometry([
    [.0001,-.057],[.0027,-.056],[.00395,-.053],[.0038,-.048],
    [.00205,-.016],[.0026,-.012],[.0013,-.01],[.0013,-.006]
  ].map(([a,b])=>new T.Vector2(a,b)),14);
  const link = new T.TorusGeometry(.0032,.001,7,16).rotateY(1.94).translate(0,-.007,0);
  mesh(jewelry,mergeGeometries([loop,link,drop]),gold);
  mesh(jewelry,mergeGeometries([-.014,-.05,-.054].map((h,k)=>
    new T.TorusGeometry(k===0?.00242:.00384,.00056,6,12).rotateX(Math.PI/2).translate(0,h,0)
  )),pale);
  return jewelry;
}

function emptyThroat(group) {
  // The gallery prop is normally closed; hollow out the visible end of the loose saya.
  const collar=new T.TorusGeometry(.128,.029,10,40).rotateY(Math.PI/2).scale(1,1,.72);
  mesh(group,collar,gold,-1.724);
  mesh(group,new T.CircleGeometry(.113,32).rotateY(-Math.PI/2).scale(1,1,.7),lining,-1.726);
  mesh(group,new T.TorusGeometry(.101,.007,8,32).rotateY(Math.PI/2).scale(1,1,.7),bronze,-1.729);
}

function cordDetail(arsenal, motion) {
  const touched = new Set();
  arsenal.traverse(part=>{
    if(!part.isMesh) return;
    const material=part.material;
    const cover=part.parent.name.endsWith("Cover");
    if(cover && (material.roughness>.66 || material.color.getHex()===0xeeb54a)) {
      // Keep the knots tied. Only the hanging strands and their metal tips yield.
      const weights=[];
      const positions=part.geometry.attributes.position;
      const point=V(0,0,0);
      part.updateMatrix();
      for (let j=0;j<positions.count;j++) {
        point.fromBufferAttribute(positions,j).applyMatrix4(part.matrix);
        const tip=point.x> -1.6 && point.x<-.14 && point.z>.046 && point.z<.15;
        weights.push(tip ? T.MathUtils.smoothstep(-point.y,.22,.392)/part.scale.x : 0);
      }
      part.geometry.setAttribute("slack",new T.Float32BufferAttribute(weights,1));
      part.material=material.clone();
      part.material.onBeforeCompile=shader=>{
        shader.uniforms.time=motion.time;
        shader.uniforms.wind=motion.wind;
        shader.vertexShader="attribute float slack; uniform vec3 wind; uniform float time;\n"+shader.vertexShader
          .replace("#include <begin_vertex>",`
            #include <begin_vertex>
            transformed.z+=slack*(.032*sin(2.3*time)+.126*wind.x+.071*wind.z);
            transformed.x+=slack*(.022*cos(time*2.8)+.081*wind.y);
          `);
      };
    } else if (!cover && material.roughness>.7 && !touched.has(material)) {
      touched.add(material);
      material.onBeforeCompile=shader=>{
        shader.vertexShader="varying vec3 braid;\n"+shader.vertexShader
          .replace("#include <begin_vertex>","#include <begin_vertex>\n braid=position;");
        shader.fragmentShader="varying vec3 braid;\n"+shader.fragmentShader
          .replace("#include <map_fragment>",`
            #include <map_fragment>
            float fiber=braid.x*980.+braid.y*562.+braid.z*480.;
            float twist=braid.x*538.-braid.y*325.;
            diffuseColor.rgb*=1.+.17*sin(fiber)*(1.-smoothstep(.8,3.,fwidth(fiber)))
              +.07*cos(twist)*(1.-smoothstep(.8,3.,fwidth(twist)));
          `);
      };
    }
  });
}

export function suspensionPose(out,i,time,turn,lift,flick,power) {
  const idle=.008*Math.sin(time*1.56-.38*i);
  return out.set(.021*lift+idle,.097*turn+.015*flick+.002*power,.037*turn+.013*lift+idle);
}

export function equip(scene, arsenal, motion, renderer) {
  weltStitches(scene);
  let map;
  if (renderer) {
    shadows(scene);
    cordDetail(arsenal,motion);
    const studio=new RoomEnvironment();
    const generator=new T.PMREMGenerator(renderer);
    map=generator.fromScene(studio,.04);
    scene.environment=map.texture;
    scene.environmentIntensity=.57;
    studio.dispose();
    generator.dispose();
  }
  const earrings=[0,1,2].map(i=>earring(scene,i));
  const hand=socket(scene,"Palm socket",[-.294,.698,.141],"HandR");
  const wrist=scene.getObjectByName("HandR");
  const rest=wrist.quaternion.clone();
  const turnAngle=new T.Euler();
  const wristTurn=new T.Quaternion();
  const raised = new T.Group();
  orient(raised,[1,.322,-.872],[.87,0,1],.155);
  const grip=arsenal.getObjectByName("Enma");
  // Keep the ornamented guard full-size and take in only the wrapped shaft.
  grip.children.forEach(part=>{
    if (part.material.roughness>=.54) {
      part.scale.y*=.87;
      part.scale.z*=.8;
    }
  });
  const fire=motion ? wake(motion) : null;
  raised.add(grip,blade(motion));
  if (fire) raised.add(fire);
  raised.position.set(1.855,0,0).applyQuaternion(raised.quaternion).multiplyScalar(.155);
  hand.add(raised);
  wrapWaist(socket(scene,"Obi",[0,0,0],"Spine"));
  const weapons=sheathMounts.map(([name,position,direction,size])=>{
    const pivot=socket(scene,name+" suspension",position,"Spine");
    const assembly=new T.Group();
    orient(assembly,direction,[-.72,0,1],size);
    // Turn the Sandai knot away from the open mouth of Enma.
    if(name==="Sandai") assembly.rotateX(-.67);
    pivot.add(assembly);
    const holder=new T.Group();
    holder.position.x=mouthOffset;
    holder.add(arsenal.getObjectByName(name+"Cover"));
    if(name==="Enma") emptyThroat(holder);
    else holder.add(arsenal.getObjectByName(name));
    assembly.add(holder);
    fitBelt(assembly,name);
    return pivot;
  });
  function update(time,turn,lift,flick,power){
    for (const [i,pivot] of weapons.entries()){
      suspensionPose(pivot.rotation,i,time,turn,lift,flick,power);
    }
    for(const [i,piece] of earrings.entries()){
      const f=i-1;
      piece.rotation.set(.091*f+.06*Math.sin(time*2.9+i*.36)+lift*.27,
        -.15*f, .275+.172*f+.037*Math.sin(time*2.3+i*.4)+.31*flick+.08*turn);
    }
    // The hand and hilt share the same pivot; never twist steel through the fingers.
    turnAngle.set(.011*lift,.012*flick,.017*turn+.021*power);
    wrist.quaternion.copy(rest).multiply(wristTurn.setFromEuler(turnAngle));
    if(fire) fire.visible=power>.008;
  }
  update(0,0,0,0,0);
  return {fire,update,dispose:()=>map?.dispose()};
}

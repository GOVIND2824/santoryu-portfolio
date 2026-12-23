import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Position each pivot on the fabric, not on the guard. The unobstructed
// stretch of lacquer between the throat rings and cord is x=-1.447..-1.215.
export const mouthOffset=1.33;
export const sheathMounts=[
  ["Wado",[-.301,.232,.142],[-.51,-.711,-.484],.147],
  ["Enma",[-.254,.192,.221],[-.42,-.793,-.444],.155],
  ["Sandai",[-.188,.175,.278],[-.434,-.785,-.428],.147],
];

const silk=new T.MeshStandardMaterial({vertexColors:true,roughness:.69});
silk.name="Crimson woven sash";
silk.onBeforeCompile=shader=>{
  shader.vertexShader="varying vec3 obi;\n"+shader.vertexShader.replace("#include <begin_vertex>",
    "#include <begin_vertex>\n obi=position*length(modelMatrix[0].xyz);");
  shader.fragmentShader="varying vec3 obi;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
    #include <color_fragment>
    vec2 fiber=vec2(obi.y+.16*obi.z,obi.x+.47*obi.z);
    fiber*=1620.;
    vec2 twill=sin(fiber)*(1.-smoothstep(vec2(.84),vec2(3.),fwidth(fiber)));
    diffuseColor.rgb*=1.+.052*(twill.x+twill.y);
  `);
};
const silkColor=new T.Color(0x861536);
const thread=new T.MeshStandardMaterial({color:0xe6ac68,roughness:.61,metalness:.21});
thread.name="Ochre running stitch";
const tau=2*Math.PI;

function panel(parent,name,rows,cols,sample,loop) {
  const points=[],colors=[],indices=[];
  for(let i=0;i<rows;i++){
    for(let j=0;j<cols;j++){
      const [x,y,z,shade]=sample(i,j);
      points.push(x,y,z);
      const color=silkColor.clone().multiplyScalar(shade);
      colors.push(...color.toArray());
      if(i===rows-1 && !loop) continue;
      const a=i*cols+j,b=i*cols+(j+1)%cols,c=(a+cols)%(rows*cols),d=(b+cols)%(rows*cols);
      indices.push(a,b,c,c,b,d);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const part=new T.Mesh(geo,silk);
  part.name=name;
  parent.add(part);
  return part;
}

function keeperPoint(along,thickness,angle) {
  const x=along+.005*Math.sin(2*angle+.4);
  const y=.24*((x+1.73-mouthOffset)/5.44)**2;
  const fold=thickness*(1+.08*Math.sin(angle*3+along*30));
  return new T.Vector3(x,y+(.146+fold)*Math.cos(angle),(.105+fold)*Math.sin(angle));
}

// Each short length of thread dips back under the rolled edge at both ends.
function sewEdges(parent,name,edges) {
  const stitches=[];
  const step=tau/24;
  for(const [along,ridge] of edges) {
    for(let i=0;i<24;i++){
      const points=[-.32,0,.32].map(f=>keeperPoint(along,ridge+(f?-.003:.003),step*(i+f)));
      stitches.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),4,.0037,5,false));
    }
  }
  const trim=new T.Mesh(mergeGeometries(stitches),thread);
  trim.name=name+" keeper stitching";
  parent.add(trim);
}

export function fitBelt(parent,name) {
  // A closed oval cross-section fits the flattened saya. Two raised hems
  // and the compressed middle fold are carried by the same mount as the prop.
  const section=[
    [-.098,.005,.44],[-.1,.018,.82],[-.094,.033,1.11],[-.083,.038,1.22],
    [-.074,.036,.9],[-.069,.031,.54],[-.064,.034,.86],[-.047,.041,1.09],
    [-.026,.038,1.03],[.005,.027,.66],[.013,.026,.57],[.022,.034,.86],
    [.038,.043,1.2],[.06,.044,1.18],[.072,.04,.87],[.079,.035,.54],
    [.084,.04,1.06],[.096,.037,1.22],[.101,.022,.84],[.099,.005,.44],
    [.094,0,.32],[-.093,0,.32],
  ];
  panel(parent,name+" keeper",section.length,56,(i,j)=>{
    const [along,thickness,light]=section[i];
    const angle=tau*j/56;
    return [...keeperPoint(along,thickness,angle).toArray(),light*(.65+.13*Math.sin(angle))];
  },true);
  sewEdges(parent,name,[section[3],section[16]]);

  // A folded tab goes from the body-facing side of each loop into the
  // actual waist sash. It widens towards the hip, like a bound obi fold.
  const left=name==="Wado",right=name==="Sandai";
  const edge=[
    [-.93,-1,1],[-1,-.76,1.13],[-1,.76,.93],[-.95,1,.65],
    [-.75,1,.56],[.75,1,.56],[.95,1,.65],[1,.76,.86],[1,-.76,1.16],
    [.93,-1,1.06],[.79,-1,.6],[.64,-1,1.03],[.34,-1,1.18],[.18,-1,.77],
    [-.05,-1,.98],[-.49,-1,1.08],[-.78,-1,.68],
  ];
  panel(parent,name+" sash tuck",17,edge.length,(i,j)=>{
    const [u,w,l]=edge[j];
    const t=i/16;
    const x=u*(.092+.052*t)-(right?.147:.04)*t*t;
    const y=w*(.066+.045*t)+(left?.215:right?-.038:.002)*t;
    const z=-.121-(left?.48:.42)*t+.009*Math.sin(8*u+t*2);
    return [x,y,z,l*(.69-.26*Math.cos(5*t))];
  },false);
}

// The two scanned swords were moulded into the front of the sash. A shaped
// replacement fold covers the old channels and continues under the side knot.
export function wrapWaist(parent) {
  const profile=[
    [-.74,173,269,161,125],[-.51,167,279,174,145],[-.34,160,282,182,165],
    [-.18,153,282,182,166],[.06,145,280,182,164],[.32,137,281,191,172],
    [.54,126,282,206,185],[.74,119,283,219,195],[.90,116,284,232,204],
    [1.06,120,282,238,209],[1.29,131,279,232,210],[1.54,145,278,222,196],
    [1.78,153,278,197,176],[1.98,170,267,157,146],[2.2,185,251,98,86]
  ];
  const keys=profile.map(v=>v[0]);
  const splines=[1,2,3,4].map(j=>new T.CubicInterpolant(keys,profile.map(row=>row[j]*.001),1));
  const folds=[
    [0,-.046,.41],[.001,-.012,.51],[.024,-.002,.82],[.058,.003,1.08],
    [.111,.004,1.04],[.158,.002,.81],[.192,-.003,.61],[.207,-.004,.57],
    [.229,.002,.84],[.265,.005,1.12],[.342,.007,1.17],[.41,.006,1.08],
    [.474,.002,.82],[.517,-.004,.65],[.538,-.006,.56],[.551,-.005,.62],
    [.583,.001,1.01],[.613,.002,1.02],[.64,.001,.93],[.702,-.003,.69],
    [.771,.001,.85],[.816,.004,1.12],[.858,.004,1.14],[.901,.002,.87],
    [.934,-.002,.69],[.957,0,1.09],[.983,.001,1.16],[.998,-.002,.88],
    [1,-.009,.71],[1,-.03,.47],[.79,-.052,.49],[.3,-.054,.48],
  ];
  panel(parent,"Obi folds",129,folds.length,(i,j)=>{
    const theta=keys[0]+i*(keys.at(-1)-keys[0])/128;
    const [bottom,top,waist,rim]=splines.map(s=>s.evaluate(theta)[0]);
    const [v,offset,value]=folds[j];
    const wave=.15*Math.sin(theta*3.3+v*3)+.10*Math.sin(theta*5.3+v*2.4);
    const height=bottom+(top-bottom)*(v+wave*v*(1-v)*1.22);
    const round=T.MathUtils.smoothstep(v,.305,1);
    const warp=Math.sin(6*theta+7*v)*.0017+Math.cos(11*theta-5*v)*.001;
    const r=waist+(rim-waist)*round+offset+warp;
    return [-.015-r*Math.sin(theta),height,.077+r*Math.cos(theta),value*(.85+.06*Math.sin(3*theta))];
  },false);
}

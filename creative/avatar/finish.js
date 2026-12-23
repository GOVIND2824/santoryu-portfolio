import { Vector2, Vector3 } from "three";
import { softenForearm } from "./cuff.js";

// Rest-space coordinates keep the effects attached to this scan while it is skinned.
export function finishFigure(figure) {
  const motion = {
    time: { value: 0 },
    power: { value: 0 },
    eyes: { value: new Vector2() },
    blink: { value: 0 },
    wind: { value: new Vector3() },
  };
  const material = figure.material;
  const {position,normal}=figure.geometry.attributes;
  // The web copy has this correction baked in before normal compression.
  if(!normal.normalized) softenForearm(position.array,normal.array);
  material.map.anisotropy = 4;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, motion);
    const shared = `
      uniform float time, power;
      uniform vec3 wind;
      varying vec3 vRest;
      varying vec3 tailoring;
    `;
    shader.vertexShader = "attribute vec3 _detail;\n" + shared + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vRest = position;
      tailoring = _detail;
      // Rest-space weights keep the shoulders, sash knot and boot shafts pinned.
      vec3 p = position;
      float gust=sin(time*1.68+p.y*4.)+.43*sin(time*3.27+p.x*7.);
      float tips=smoothstep(.846,.951,p.y);
      float hem=(1.-smoothstep(-.47,.135,p.y))*smoothstep(-.555,-.491,p.y)
          * (1.-smoothstep(.37,.42,abs(p.x)));
      hem*=max(smoothstep(-.476,-.368,p.y),_detail.z);
      float belt=smoothstep(.105,.209,p.x)*smoothstep(.108,.173,p.z)
          * (1.-smoothstep(-.181,.23,p.y))*smoothstep(-.31,-.23,p.y);
      float tie=smoothstep(.278,.354,p.x)*smoothstep(.33,.383,p.y)
          * (1.-smoothstep(.474,.5,p.y))*(1.-smoothstep(-.035,.003,p.z));
      float ripple=sin(13.*p.x+9.*p.z-time*2.7);
      float flutter=sin(32.*p.y+12.*p.z+time*4.8);
      vec2 flow=vec2(gust,ripple)*(1.+.8*power);
      transformed.xz+=tips*(flow*.0037+wind.xz*.013);
      transformed.xz+=belt*(flow*.009+vec2(wind.x*.038,abs(wind.z)*.023+wind.y*.015));
      transformed.xz+=hem*(.006*flow+vec2(p.z,-p.x)*(.17*wind.x+.018*flutter*abs(wind.z)));
      transformed.y+=hem*(.012*abs(wind.x)*ripple+.006*wind.y);
      transformed.yz+=tie*(.006*flow+.004*flutter+vec2(.023*wind.y+.011*wind.z,-.031*wind.x));
    `);
    shader.fragmentShader = shared + `
      uniform vec2 eyes;
      uniform float blink;
      float thread(float phase) {
        return sin(phase)*(1.-smoothstep(1.,3.1,fwidth(phase)));
      }
      float fleck(vec3 p) {
        p=fract(p*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z)-.5;
      }
      float crease(float a, float w) {
        float aa=clamp(fwidth(a),.16,2.5);
        return (1.-smoothstep(w*.28,w+aa,abs(a)))*min(1.,w/aa);
      }
      vec3 gripSkin(vec3 rest, float ao) {
        // Millimetres in the hilt frame used by the sculpt.
        vec3 v=(rest-vec3(-.294,.698,.141))*1000.;
        float x=dot(v,vec3(.732435,.235844,-.638683));
        float y=dot(v,vec3(-.177931,.971791,.1548));
        float z=dot(v,vec3(.657175,.000261,.753738));
        float center=x< -108.7 ? -121. : x< -83.8 ? -96.8 : x< -57.45 ? -70.8 : -44.45;
        float dy=x< -108.7 ? -4. : x< -83.8 ? -.6 : x< -57.45 ? 1.4 : 1.;
        float off=x-center;
        float d=y-dy;
        float tip=d-4.+.019*off*off+.06*off;
        float knuckle=.76*(d-33.)-.65*(z-27.)-.015*off*off;
        float distal=crease(tip,.68)+.45*crease(tip-2.6,.51)+.38*crease(tip+2.6,.43);
        float joint=crease(knuckle,.64)+.53*crease(knuckle-2.7,.54)+.41*crease(knuckle+2.3,.52);
        float finger=smoothstep(18.,26.,z)*(1.-smoothstep(38.,41.,z))*(1.-smoothstep(4.,10.,abs(off)));
        float grooves=(.8*distal+joint)*finger;
        float thumb=.9*(x+36.)-.44*(y+6.)-.018*(y+6.)*(y+6.);
        grooves+=smoothstep(47.,55.,z)*(1.-smoothstep(3.,11.,abs(y+6.)))*
          (crease(thumb,.75)+.6*crease(thumb+2.8,.55));
        float line=y+37.+.23*(x+84.)-.008*(x+84.)*(x+84.);
        grooves+=.64*crease(line,.86)*smoothstep(7.,15.,z)*(1.-smoothstep(16.,29.,abs(x+93.)));
        float red=exp(-.0027*off*off-.009*(d-29.)*(d-29.))*smoothstep(8.,31.,z);
        red+=.42*exp(-.007*tip*tip)*finger;
        vec3 skin=mix(vec3(.871,.494,.316),vec3(.86,.381,.251),red);
        float contact=1.-smoothstep(1.12,1.7,length(vec2(y/21.,z/16.)));
        skin*=mix(vec3(.56,.38,.29),vec3(1.),1.-.76*contact);
        return skin*vec3(1.,.75+.25*ao,.7+.30*ao)*ao*(1.-.38*grooves);
      }
    ` + shader.fragmentShader.replace("#include <map_fragment>", `
      #include <map_fragment>
      float eyeDetail = 0.0;
      vec3 rest=vRest;
      vec3 dye=diffuseColor.rgb;
      float height=rest.y;
      float headZone=step(.701,height);
      float hair=headZone*max(step(.89,height),step(dye.r*1.33,dye.g)*step(.079,dye.g));
      float fabric=step(dye.r*1.31,dye.g)*step(dye.b*.88,dye.g)*(1.-headZone);
      float band=step(.158,rest.x)*smoothstep(.392,.41,height)*(1.-smoothstep(.473,.49,height))
        *max(1.-smoothstep(.008,.034,dye.g),smoothstep(.301,.319,rest.x));
      float sash=step(1.9*dye.g,dye.r)*step(dye.b*1.05,dye.r)*(1.-step(.076,dye.g))
        *step(-.27,height)*step(height,.3);
      float wrist=step(.579,height)*step(rest.x,-.285)*step(.114,rest.z);
      float repair=step(-.25,rest.x)*step(rest.x,.021)*step(.133,rest.z)
        *step(.165,height)*step(height,.276-.03*smoothstep(.14,.21,-rest.x));
      float boot=1.-step(-.605,height);
      float bandTails=smoothstep(.315,.326,rest.x)*smoothstep(.35,.362,height)*(1.-smoothstep(.479,.489,height))*(1.-smoothstep(-.019,.006,rest.z));
      band=max(band,bandTails);
      sash=max(sash,repair);
      float warp=thread((rest.x+.38*rest.z)*2020.+rest.y*94.);
      float weft=thread(rest.y*1670.+rest.z*368.);
      float threadShade=thread((rest.y+.22*rest.z-.12*rest.x)*765.);
      float grain=fleck(floor(rest*1340.))*(1.-smoothstep(.001,.004,length(fwidth(rest))));
      float brushed=thread(rest.x*1460.+sin(rest.z*74.+height*28.)*5.);
      float panelID=tailoring.x;
      if(panelID>.5 && panelID<1.5){
        dye=vec3(.842,.482,.336);
        wrist=1.;
        fabric=0.;
        sash=0.;
      } else if(panelID>1.5 && panelID<2.5) {
        repair=1.;
        sash=1.;
      } else if((panelID>2.5 && panelID<3.5 && height<.14) ||
                (height>.021 && height<.151 && rest.x<-.17 && rest.z>.015 && rest.z<.207 && (dye.r>dye.g*.79 || dye.b>dye.g))) {
        dye=vec3(.016,.079,.049);
        fabric=1.;
        sash=0.;
      }
      if(wrist>.5){
        vec3 base=mix(vec3(.871,.494,.316),dye,.51*smoothstep(.16,.33,dye.g));
        dye=mix(base,vec3(.871,.494,.316),smoothstep(.559,.595,height));
      }
      if (height<-.295 && height>-.535 && dye.r>dye.g && dye.r>.15) {
        dye=vec3(.019,.082,.048);
        fabric=1.;
      }
      if(panelID>2.5 && panelID<3.5 && height>=.14){
        repair=1.;
        sash=1.;
      }
      if (height>.399 && height<.598 && rest.x<-.311 && rest.z>.055) {
        // The rolled sleeve is tilted. Its front lip is lower than the back.
        float lip=height+.62*(rest.z-.142)-.225*(rest.x+.388)-.503;
        lip-=.012*smoothstep(.025,.045,rest.x+.388);
        vec2 offset=rest.xz-vec2(-.388,.144+.15*max(height-.51,0.));
        float cuff=length(offset*vec2(.922,1.));
        float limit=.0438+.34*max(0.,height-.51);
        float edge=min(lip,limit-cuff+.32*max(0.,lip));
        float skin=smoothstep(-.00068,.00068,edge);
        vec3 cloth=vec3(.012,.073,.045)*(.85+min(.22,dye.g*.18));
        cloth*=.58+.42*smoothstep(.0004,.0038,abs(edge));
        float piping=crease((edge+.0057)*1000.,.54);
        cloth+=piping*vec3(.015,.033,.019);
        vec3 arm=vec3(.871,.494,.316)*(.83+.17*smoothstep(0.,.009,edge));
        dye=mix(cloth,arm,skin);
        fabric=1.-skin;
      }
      if(height>-.06 && height<.211 && rest.x>.212 && rest.z<.135){
        float lip=.1505+.353*rest.z+.186*(rest.x-.29)-height;
        float edge=min(lip,.051-length((rest.xz-vec2(.289,.037))*vec2(.93,1.))+.6*max(.15-height,0.));
        float skin=smoothstep(-.0007,.0007,edge);
        vec3 arm=mix(vec3(.855,.485,.312),dye,.55*smoothstep(.23,.42,dye.g)*step(dye.g,dye.r)*(1.-smoothstep(.075,.12,height)));
        vec3 cloth=vec3(.012,.067,.044)*(.62+.38*smoothstep(.0005,.005,abs(edge)));
        cloth+=crease((edge+.006)*1000.,.71)*vec3(.01,.03,.02);
        dye=mix(cloth,arm*(.8+.2*smoothstep(0.,.01,edge)),skin);
        fabric=1.-skin;
      }
      if(height>.279 && height<.446 && abs(rest.x+.01)<.152 && rest.z>.125){
        float center=rest.x+.0095;
        float top=.443+.0006*cos(28.*center)-.022*center;
        float behind=.225-.135*(height-.3)-2.38*center*center-rest.z;
        float opening=min(.088-abs(center),height-.301-.64*abs(center));
        float inner=min(min(behind,opening),top-height);
        float lift=smoothstep(-.0009,.0009,inner);
        float rib=fract((center+.011*height+.0022*sin(height*62.))/.035);
        float weave=1.-smoothstep(.017,.064,abs(rib-.5));
        float edgeLine=1.-smoothstep(.012,.051,abs(rib-.61));
        float hem=1.-smoothstep(.001,.002,abs(top-height-.006));
        float fold=.90+.08*sin(height*97.+.9*sin(center*29.))+.044*cos(height*162.+center*22.);
        vec3 wrap=vec3(.18,.34,.069)*fold*(1.-.44*weave-.29*edgeLine-.25*hem);
        wrap*=.66+.34*smoothstep(-.002,.011,min(behind,opening));
        wrap*=1.+.06*threadShade;
        float lapel=step(.119,dye.r)+step(.24,dye.g)+step(dye.g*.67,dye.r)+step(dye.g,dye.b);
        float collar=1.-smoothstep(.089,.106,abs(center));
        if ((height<top || (height<.443 && collar<.5)) && !(rest.x>.101 && rest.z>.19 && height<.303)) {
          vec3 cloth=mix(dye,vec3(.012,.069,.044),clamp(lapel+1.-smoothstep(.086,.10,abs(center)),0.,1.));
          if(height<.335) cloth=vec3(.012,.072,.044);
          dye=mix(cloth,wrap,lift);
          fabric=1.;
          sash=0.;
        } else if (height>=top && abs(center)<.084 && rest.z<.203-2.*center*center) {
          dye=vec3(.84,.464,.293)*(.77+.23*smoothstep(0.,.004,height-top));
          fabric=0.;
        }
      }
      if(height>.265 && height<.304 && rest.x>.071 && rest.x<.217 && rest.z>.155) {
        if((dye.r>dye.g*.83 && dye.b>dye.g*.82) || height<.289+.095*(rest.x-.117)) {
          sash=1.;
          fabric=0.;
        }
      }
      if (fabric>.5 && band<.5 && sash<.5) {
        float dark=1.-smoothstep(.098,.23,dye.g);
        dye*=mix(vec3(.84,1.035,.96),vec3(.73,1.04,.91),dark);
        dye*=1.+.057*(warp+weft)+.040*threadShade+.14*grain;
        float seam=tailoring.y;
        float binding=1.-smoothstep(.008,.0098,seam);
        float dash=step(.34,fract((rest.x*1.15+rest.z)*105.));
        float stitches=(1.-smoothstep(.0004,.00125,abs(seam-.006)))*dash;
        dye=mix(dye,dye*(.54+.09*threadShade)+stitches*vec3(.076,.109,.069),binding*tailoring.z);
      }
      if(band>.12){
        dye=mix(dye,vec3(.009,.0095,.015)*(.81+min(.48,6.*dye.g))*(1.+.086*threadShade+.19*grain),band);
      }
      if(sash>.5){
        float fold=.75+.25*cos(127.*height-21.*rest.x+4.*sin(rest.x*8.));
        vec3 patched=vec3(.225,.005,.026)*fold;
        dye=mix(vec3(.204,.006,.028)*(.56+.55*min(1.,dye.r*5.)),patched,repair);
        dye*=1.+.054*threadShade+.036*(weft+warp)+.125*grain;
      }
      if(hair>.5) {
        dye=height>.865 && dye.r>dye.g ? vec3(.07,.244,.028) : dye;
        dye*=vec3(.78,1.035,.79)*(1.+.075*brushed+.05*grain);
      }
      if(boot>.5){
        float welt=1.-smoothstep(.0006,.0015,abs(height+.850));
        float outsole=1.-smoothstep(-.856,-.854,height);
        vec3 hide=vec3(.019,.015,.016)*(.79+.165*grain+.17*min(dye.r*50.,1.));
        vec2 foot=vec2(abs(rest.x),rest.z);
        vec2 toe=rest.x<0. ? vec2(.539,.842) : vec2(.692,.722);
        float along=dot(foot,toe)-(rest.x<0. ? .098 : .121);
        float across=dot(foot,vec2(toe.y,-toe.x))-(rest.x<0. ? .226 : .173);
        float tread=step(.128,along)*(1.-smoothstep(.13,.21,abs(fract((along-.47*abs(across))*66.)-.5)));
        float soleLight=.99-.4*tread-.26*(1.-step(.093,along));
        dye=mix(hide,soleLight*vec3(.018,.013,.011),outsole)+welt*vec3(.086,.046,.021);
      }
      if(panelID>.5 && panelID<1.5) dye=gripSkin(rest,tailoring.y);
      diffuseColor.rgb=dye;
      // Reconstruct the visible eye inside the existing lash contours.
      if (vRest.y > .788 && vRest.y < .815 && vRest.x < -.023 && vRest.x > -.067 && vRest.z > .127) {
        float t = clamp((vRest.x+.065)/.039,0.0,1.0);
        float curve = pow(max(sin(3.14159*t),0.0),.72);
        float top = .8065-.0072*t+.00195*curve;
        float bottom = .8058-.006*t-.00845*curve;
        float edge = min(top-vRest.y,vRest.y-bottom);
        float aa = clamp(fwidth(vRest.y),.00012,.00115);
        float shape = smoothstep(-aa,aa,edge)*smoothstep(0.0,.09,curve);
        vec2 p = (vRest.xy - vec2(-.0454,.8015) - eyes*vec2(.0052,-.00145)) / vec2(.006,.0063);
        float r = length(p);
        float iris = 1.0-smoothstep(.88,1.06,r);
        vec3 sclera = mix(vec3(.78,.71,.6),vec3(.29,.26,.24),smoothstep(.62,.98,(vRest.y-bottom)/max(.0001,top-bottom)));
        vec3 tone = mix(vec3(.065,.073,.061),vec3(.004,.007,.006),smoothstep(.58,.93,r));
        tone = mix(tone,vec3(.002),1.0-smoothstep(.37,.54,r));
        tone += vec3(.95,.99,.92)*(1.0-smoothstep(.08,.21,length(p-vec2(-.29,.20))));
        diffuseColor.rgb = mix(diffuseColor.rgb,mix(sclera,tone,iris),shape);
        eyeDetail = shape*iris*smoothstep(.29,.6,r)*(1.0-blink);
      }
      // Cover tiny outlying peach flecks on the green hair tips.
      if(vRest.y>.891 && abs(vRest.x)<.12 && vRest.z>-.06 && diffuseColor.r>diffuseColor.g)
        diffuseColor.rgb = vec3(.085,.285,.033);
    `).replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.84,.7,fabric);
      roughnessFactor=mix(roughnessFactor,.53,sash);
      roughnessFactor=mix(roughnessFactor,.59,hair);
      roughnessFactor=mix(roughnessFactor,.43+.086*grain,boot);
      roughnessFactor=mix(roughnessFactor,.91,band);
    `).replace("#include <opaque_fragment>", `
      vec3 viewDir = normalize(vViewPosition);
      float facing = max(dot(normal,viewDir),0.);
      float ink = 1.0-smoothstep(.06,.31,facing);
      float key = dot(normal,normalize(mat3(viewMatrix)*vec3(-.55,.8,.65)));
      float shadow = smoothstep(-.14,-.035,key);
      float light = smoothstep(.48,.57,key);
      vec3 grade = mix(vec3(.65,.72,.77),vec3(.98,.98,.98),shadow)+.13*light;
      outgoingLight *= grade;
      float rim = pow(1.0-facing,3.0)*smoothstep(-.43,.44,normal.x+.34*normal.y);
      outgoingLight += vec3(.07,.35,.21)*rim*(.59+power*2.2)*(1.-.8*boot)*(1.-.87*wrist);
      outgoingLight += (fabric*.012+sash*.018)*pow(1.-facing,1.65)*vec3(.87,1.,.93);
      outgoingLight *= 1.0-.58*ink;
      outgoingLight += eyeDetail*power*vec3(.08,.84,.25);
      #include <opaque_fragment>
    `);
  };
  return motion;
}

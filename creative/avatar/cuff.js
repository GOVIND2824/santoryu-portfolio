import { MathUtils } from "three";

// The scan has shared normals across the inside of the sleeve and the
// forearm. Keep the bent cuff, but shade the exposed arm as a smooth taper.
export function softenForearm(positions,normals){
  const {smoothstep,lerp}=MathUtils;
  for(let i=0;i<positions.length;i+=3){
    const x=positions[i],y=positions[i+1],z=positions[i+2];
    if(x<.221 || y<.103 || y>.211 || z>.115) continue;
    const lip=leftLip(x,y,z);
    const radius=Math.hypot((x-.289)*.93,z-.037);
    const w=.96*smoothstep(y,.103,.136)*smoothstep(lip,-.009,-.002)*
      (1-smoothstep(radius,.045,.056));
    if(w===0) continue;
    const a=(x-.289+.164*(y-.167))*.93**2;
    const c=z-.037+.27*(y-.167);
    const b=.164*a+.27*c-.002;
    const scale=w/Math.hypot(a,b,c);
    const nx=lerp(normals[i],0,w)+a*scale;
    const ny=lerp(normals[i+1],0,w)+b*scale;
    const nz=lerp(normals[i+2],0,w)+c*scale;
    const length=Math.hypot(nx,ny,nz);
    normals[i]=nx/length;
    normals[i+1]=ny/length;
    normals[i+2]=nz/length;
  }
}

export function leftLip(x,y,z){
  return .1505+.353*z+.186*(x-.29)-y;
}

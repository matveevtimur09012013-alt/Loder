// Baked, original cosmic storm panorama. No per-pixel procedural shader in the render loop.
const TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
function hash(x,y,z=0){
 let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z+37,1597334677);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;
}
function noise(x,y,seed){
 const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,tx=u*u*(3-2*u),ty=v*v*(3-2*v);
 return mix(mix(hash(ix,iy,seed),hash(ix+1,iy,seed),tx),mix(hash(ix,iy+1,seed),hash(ix+1,iy+1,seed),tx),ty);
}
function fbm(x,y,seed){
 let sum=0,weight=.54;
 for(let i=0;i<5;i++){sum+=noise(x,y,seed+i*19)*weight;const a=x*1.71-y*1.13;y=x*1.13+y*1.71;x=a;weight*=.48}
 return sum;
}
// A localized, distant storm: the vortex occupies only a small solid angle.
export const VORTEX_AXIS=Object.freeze([.36,.79,-.4962862078].map(v=>v/Math.hypot(.36,.79,-.4962862078)));
const axis=VORTEX_AXIS;
const tangent=[-axis[2],0,axis[0]],tl=Math.hypot(...tangent);
for(let i=0;i<3;i++)tangent[i]/=tl;
const bitangent=[axis[1]*tangent[2],axis[2]*tangent[0]-axis[0]*tangent[2],-axis[1]*tangent[0]];
export function vortexInfluence(radius){return 1-smooth(.12,.31,radius)}
export function skyColor(x,y,z){
 const dot=x*axis[0]+y*axis[1]+z*axis[2],radius=Math.acos(clamp(dot,-1,1));
 const influence=vortexInfluence(radius);
 // Warp the cloud coordinates locally, never stretch the entire sky into spiral bands.
 let sx=x,sy=y,sz=z;
 if(influence>0){
  const tx=x*tangent[0]+z*tangent[2],ty=x*bitangent[0]+y*bitangent[1]+z*bitangent[2];
  const angle=Math.atan2(ty,tx)+2.8*influence;
  const rr=Math.sin(radius),c=Math.cos(radius);
  sx=axis[0]*c+rr*(tangent[0]*Math.cos(angle)+bitangent[0]*Math.sin(angle));
  sy=axis[1]*c+rr*bitangent[1]*Math.sin(angle);
  sz=axis[2]*c+rr*(tangent[2]*Math.cos(angle)+bitangent[2]*Math.sin(angle));
 }
 // Layered, irregular cloud masses, with small-scale turbulent edges.
 const px=sx*8.4+sy*2.2,py=sz*8.4-sy*1.7;
 const wx=(fbm(px*.53+17,py*.53-11,31)-.5)*2.4;
 const wy=(fbm(px*.53-13,py*.53+7,77)-.5)*2.4;
 const u=px+wx,v=py+wy;
 const broad=fbm(u*.56,v*.56,93);
 const detail=fbm(u*1.55+4,v*1.55-7,151);
 const wisps=fbm(u*3.7-9,v*3.7+5,221);
 const density=broad*.58+detail*.32+wisps*.10;
 const cloud=smooth(.30,.68,density);
 const edge=smooth(.48,.73,density)*(1-smooth(.72,.91,density));
 const fine=smooth(.48,.80,detail*.55+wisps*.45);
 const localRing=Math.exp(-((radius-.085)*(radius-.085))/.0017)*influence;
 const eye=smooth(.018,.066,radius);
 const above=smooth(-.06,.31,y);
 const horizon=1-smooth(.015,.43,y);
 // Dark thunderclouds with luminous purple edges and occasional lavender highlights.
 const glow=cloud*.50+edge*.38+fine*cloud*.16;
 const flash=smooth(.65,.88,density+.09*fine)*.65;
 const coreMask=mix(1,eye,influence);
 const ring=localRing*(.27+.73*detail)*eye;
 const r=13+horizon*12+above*((glow*116+flash*95)*coreMask+ring*122);
 const g=7+horizon*4+above*((glow*24+flash*61)*coreMask+ring*35);
 const b=23+horizon*15+above*((glow*141+flash*90)*coreMask+ring*143);
 return [clamp(r,0,255),clamp(g,0,255),clamp(b,0,255)];
}
export function generateSkyPanorama(width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<4||height<2||width!==height*2||width>2048)throw Error('Invalid sky panorama size');
 const out=new Uint8ClampedArray(width*height*4);
 // Match Three.js SphereGeometry UV orientation, including a closed longitude seam.
 const cs=new Float64Array(width),sn=new Float64Array(width);
 for(let x=0;x<width;x++){const phi=TAU*x/(width-1);cs[x]=-Math.cos(phi);sn[x]=Math.sin(phi)}
 for(let y=0;y<height;y++){
  const theta=Math.PI*y/(height-1),sy=Math.sin(theta),dy=Math.cos(theta);
  for(let x=0;x<width;x++){
   const i=(y*width+x)*4;
   // Duplicate longitude zero exactly: avoid floating-point hash differences on seam.
   const j=x===width-1?0:x;
   const color=skyColor(cs[j]*sy,dy,sn[j]*sy);out[i]=color[0];out[i+1]=color[1];out[i+2]=color[2];out[i+3]=255;
  }
 }
 return out;
}
export function createOtherworldSky(THREE,profile='medium'){
 const width=profile==='low'?1024:2048,height=width/2;
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height);
 image.data.set(generateSkyPanorama(width,height));ctx.putImageData(image,0,0);
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;map.name='otherworld-panorama';
 const material=new THREE.MeshBasicMaterial({map,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(80,40,24),material);
 dome.name='otherworld-sky';dome.renderOrder=-1000;dome.frustumCulled=false;dome.castShadow=false;dome.receiveShadow=false;
 return dome;
}
export function skyBlend(x,z,location){
 if(location==='BASEMENT'||location==='STAIRS')return 0;
 // Only the yard receives the strong violet ambient tint.
 return smooth(0,1.4,Math.max(8-x,x-32,6-z,z-24));
}

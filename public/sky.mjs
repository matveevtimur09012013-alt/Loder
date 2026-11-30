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
// The spiral is tilted toward the northeast and can be seen without looking straight up.
const axis=[.36,.79,-.4962862078],len=Math.hypot(...axis);
for(let i=0;i<3;i++)axis[i]/=len;
const tangent=[-axis[2],0,axis[0]],tl=Math.hypot(...tangent);
for(let i=0;i<3;i++)tangent[i]/=tl;
const bitangent=[axis[1]*tangent[2],axis[2]*tangent[0]-axis[0]*tangent[2],-axis[1]*tangent[0]];
export function skyColor(x,y,z){
 const dot=x*axis[0]+y*axis[1]+z*axis[2];
 const radius=Math.acos(clamp(dot,-1,1));
 const tx=x*tangent[0]+z*tangent[2],ty=x*bitangent[0]+y*bitangent[1]+z*bitangent[2];
 const angle=Math.atan2(ty,tx);
 // Wind distorted cloud bands, spiraling inward around a dark central opening.
 const twist=angle-3.45*Math.log(radius+.13);
 const px=Math.cos(twist)*radius,py=Math.sin(twist)*radius;
 const warpX=(fbm(px*3+17,py*3-11,31)-.5)*.31;
 const warpY=(fbm(px*3-13,py*3+7,77)-.5)*.31;
 const u=(px+warpX)*5.2,v=(py+warpY)*5.2;
 const cloud=fbm(u,v,93);
 const fine=fbm(u*2.15+4,v*2.15-7,151);
 const filament=smooth(.36,.71,cloud*.68+fine*.32);
 const spiral=.5+.5*Math.cos(twist*3+radius*8+cloud*4.3);
 const bands=smooth(.25,.94,spiral)*smooth(.09,.30,radius)*(1-smooth(1.1,1.95,radius));
 const rim=Math.exp(-((radius-.22)*(radius-.22))/.011);
 const eye=smooth(.055,.23,radius);
 const above=smooth(-.12,.28,y);
 const glow=clamp((filament*.69+bands*.33+rim*.23)*eye);
 const lightning=smooth(.62,.91,filament*.76+bands*.24)*(.6+.4*fine);
 const star=hash(Math.floor(x*2200),Math.floor(y*2200),Math.floor(z*2200))>.9995?1:0;
 const haze=1-smooth(.02,.55,y);
 const r=mix(19,12,above)+above*(glow*119+lightning*83)+haze*11+star*24*eye*above;
 const g=mix(10,5,above)+above*(glow*25+lightning*49)+haze*3+star*21*eye*above;
 const b=mix(30,24,above)+above*(glow*151+lightning*75)+haze*14+star*30*eye*above;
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
 const width=profile==='high'?2048:profile==='low'?512:1024,height=width/2;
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

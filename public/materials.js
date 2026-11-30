// Original, seamless material maps, persisted between visits.
import {cachedResource,validTextureMaps} from './resource-cache.mjs';
const SPECS={
 grass:{kind:'earth',seed:12,base:[58,65,49]},
 ground:{kind:'tile',seed:23,base:[116,120,113]},
 wall:{kind:'plaster',seed:35,base:[119,123,113],paint:[77,91,82]},
 inner:{kind:'plaster',seed:46,base:[144,145,132],paint:[86,105,99]},
 ceiling:{kind:'ceiling',seed:47,base:[102,107,101]},
 wood:{kind:'wood',seed:57,base:[94,77,60]},
 board:{kind:'wood',seed:67,base:[105,89,69]},
 metal:{kind:'metal',seed:78,base:[103,111,109]},
 plate:{kind:'plate',seed:79,base:[86,91,87]},
 stone:{kind:'concrete',seed:89,base:[99,105,103]},
 cloth:{kind:'cloth',seed:90,base:[79,84,78]},
 monster:{kind:'cloth',seed:103,base:[77,66,61]}
};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t)};
const fract=n=>n-Math.floor(n);
const wrap=(n,p)=>((n%p)+p)%p;
function hash(x,y,seed){
 let h=Math.imul(x+seed*17,374761393)^Math.imul(y+seed*31,668265263);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967295;
}
// Periodic lattice noise has no sinusoidal ripples or seams.
function noise(u,v,nx,ny,seed){
 const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),tx=fract(x),ty=fract(y);
 const sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty);
 return mix(mix(hash(wrap(ix,nx),wrap(iy,ny),seed),hash(wrap(ix+1,nx),wrap(iy,ny),seed),sx),
 mix(hash(wrap(ix,nx),wrap(iy+1,ny),seed),hash(wrap(ix+1,nx),wrap(iy+1,ny),seed),sx),sy);
}
function fbm(u,v,seed){return noise(u,v,4,4,seed)*.46+noise(u,v,9,9,seed+1)*.29+noise(u,v,21,21,seed+2)*.16+noise(u,v,53,53,seed+3)*.09}
export function generateMaterialMaps(name,size,detail=true){
 const spec=SPECS[name];if(!spec||!Number.isInteger(size)||size<2||size>1024)throw Error('Invalid material or texture size');
 const {kind,seed,base}=spec,color=new Uint8ClampedArray(size*size*4),surface=detail?new Uint8ClampedArray(color.length):null,height=detail?new Uint8ClampedArray(color.length):null;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,cloud=fbm(u,v,seed),fine=noise(u,v,109,109,seed+7),grain=hash(x,y,seed+11)-.5;
  const patch=smooth(.47,.72,fbm(u+.37,v+.21,seed+13));
  const drip=smooth(.58,.84,noise(u,v,68,5,seed+20))*smooth(.34,.66,noise(u,v,13,3,seed+21));
  let rgb=base,d=(cloud-.5)*40+(fine-.5)*13+grain*5,r=.84,h=.52+(fine-.5)*.12,metal=0,dirt=patch*.3;
  if(kind==='plaster'){
   // Wall height: worn institutional paint below, exposed plaster above.
   const worldY=fract(1-v)*4,painted=1-smooth(1.05,1.12,worldY+(cloud-.5)*.08);
   const chipped=smooth(.62,.79,fbm(u+.19,v-.13,seed+38)+noise(u,v,37,32,seed+39)*.13);
   const paint=painted*(1-chipped);
   rgb=base.map((c,i)=>mix(c,spec.paint[i],paint));
   const exposed=smooth(.69,.84,noise(u,v,17,16,seed+41)*.65+cloud*.35);
   rgb=rgb.map((c,i)=>mix(c,[105,100,90][i],exposed*.8));
   const damp=(1-smooth(.05,.56,worldY))*.62+smooth(2.35,3.22,worldY)*.25;
   dirt=clamp(patch*.45+drip*.55+damp*(.45+cloud*.55));
   const crack=smooth(.008,.022,Math.abs(noise(u,v,13,12,seed+44)-.49));
   d-= (1-crack)*smooth(.5,.76,cloud)*23;
   h=.55-chipped*.08-exposed*.12+(fine-.5)*.09;r=mix(.65,.96,Math.max(chipped,dirt));
  }else if(kind==='tile'){
   // 8x8 tiles per four-meter atlas, with independent wear and dirty grout.
   const tx=Math.floor(u*8),ty=Math.floor(v*8),edge=Math.min(fract(u*8),1-fract(u*8),fract(v*8),1-fract(v*8));
   const grout=1-smooth(.018,.045,edge+(fine-.5)*.008),shade=hash(tx,ty,seed+17)-.5;
   rgb=base.map((c,i)=>mix(c,[48,50,43][i],grout));
   d+=shade*22;dirt=clamp(patch*.57+smooth(.56,.81,cloud)*.45+grout*.16);
   h=mix(.60,.35,grout)+(fine-.5)*.035;r=mix(.62,.97,clamp(dirt+grout));
  }else if(kind==='ceiling'){
   dirt=clamp(patch*.72+drip*.18+smooth(.52,.79,cloud)*.4);
   rgb=base.map((c,i)=>mix(c,[67,74,66][i],dirt*.5));r=.96;h=.51+(fine-.5)*.085;
  }else if(kind==='concrete'){
   dirt=clamp(patch*.55+drip*.38);h=.51+(fine-.5)*.17;r=.94;
   d-=smooth(.77,.96,noise(u,v,57,61,seed+18))*27;
  }else if(kind==='wood'){
   const board=Math.floor(u*16),edge=Math.min(fract(u*16),1-fract(u*16));
   const seam=1-smooth(.009,.034,edge),warp=noise(u,v,7,4,seed+14)*.018;
   const fibers=noise(u+warp,v,150,9,seed+15),worn=smooth(.5,.78,cloud);
   rgb=base.map((c,i)=>mix(c,[125,119,102][i],worn*.47));
   d+=(fibers-.5)*27+(hash(board,0,seed+22)-.5)*24-seam*37;
   h=.53+(fibers-.5)*.11-seam*.18;r=.82+worn*.12;dirt=patch*.35+seam*.24;
  }else if(kind==='metal'||kind==='plate'){
   const rust=smooth(.48,.77,cloud*.72+patch*.28),scratch=smooth(.75,.92,noise(u,v,172,6,seed+25));
   rgb=base.map((c,i)=>mix(c,[111,67,42][i],rust*.92));d+=scratch*16;metal=mix(.85,.05,rust);r=mix(.38,.95,rust);h=.53+rust*.055+(fine-.5)*.05;dirt=patch*.24;
   if(kind==='plate'){
    const row=Math.floor(v*24),a=fract(u*24+(row%2)*.5)-.5,b=fract(v*24)-.5;
    const ridge=1-smooth(.05,.14,Math.abs(a+b)*.72+Math.abs(a-b)*.17);
    h+=ridge*.12;d+=ridge*13;
   }
  }else if(kind==='cloth'){d*=.65;dirt=patch*.23;r=.94;h=.5+(fine-.5)*.08}
  else{dirt=patch*.38;h=.5+(fine-.5)*.14;r=.97}
  const i=(y*size+x)*4;
  for(let c=0;c<3;c++)color[i+c]=clamp((rgb[c]+d)*(1-dirt*.42)-(c===0?0:c===1?dirt*2:dirt*7),0,255);
  color[i+3]=255;
  if(detail){
   surface[i]=255;surface[i+1]=clamp(r)*255;surface[i+2]=clamp(metal)*255;surface[i+3]=255;
   height[i]=height[i+1]=height[i+2]=clamp(h)*255;height[i+3]=255;
  }
 }
 return {color,surface,height};
}
function texture(THREE,bytes,size,name,anisotropy,srgb=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(size,size);img.data.set(bytes);ctx.putImageData(img,0,0);
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 // A single atlas covers four world meters. Tile and board scale is baked into the atlas.
 tex.repeat.set(.25,.25);tex.anisotropy=anisotropy;tex.name='loder-'+name;
 if(srgb)tex.colorSpace=THREE.SRGBColorSpace;
 return tex;
}
export async function applyWorldMaterials(THREE,mats,profile='medium',anisotropy=1,onProgress=()=>{},cache=null,revision=null){
 const size=profile==='high'?1024:profile==='low'?256:512,aniso=Math.min(profile==='high'?8:4,anisotropy);
 const entries=Object.entries(SPECS).filter(([name])=>mats[name]);let completed=0;
 for(const [name,spec] of entries){
  const mat=mats[name];if(!mat)continue;
  const detail=profile!=='low'&&!['earth','cloth'].includes(spec.kind);
  const {value:maps,hit}=await cachedResource(cache,'material:'+name+':'+size+':'+Number(detail),revision,()=>generateMaterialMaps(name,size,detail),value=>validTextureMaps(value,size,detail));
  mat.color.set(0xffffff);mat.map=texture(THREE,maps.color,size,name,aniso,true);
  if(detail){
   const surface=texture(THREE,maps.surface,size,name+'-surface',aniso);
   mat.roughness=1;mat.roughnessMap=surface;
   if(['metal','plate'].includes(spec.kind)){mat.metalness=1;mat.metalnessMap=surface}
   mat.bumpMap=texture(THREE,maps.height,size,name+'-height',aniso);
   mat.bumpScale=spec.kind==='tile'?.009:spec.kind==='metal'?.003:spec.kind==='plate'?.008:.006;
  }
  mat.needsUpdate=true;
  await onProgress(++completed,entries.length,name,hit);
 }
}
export function meterUV(geometry,ox=0,oy=0,oz=0){
 const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;if(!p||!n||!uv)return geometry;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)+ox,y=p.getY(i)+oy,z=p.getZ(i)+oz;
  if(Math.abs(n.getX(i))>.9)uv.setXY(i,z,y);else if(Math.abs(n.getY(i))>.9)uv.setXY(i,x,z);else uv.setXY(i,x,y);
 }
 uv.needsUpdate=true;return geometry;
}

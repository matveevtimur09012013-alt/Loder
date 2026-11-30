// Original procedural texture maps: deterministic, local, and reusable.
const specs={
 grass:[[70,78,56],'earth',12],ground:[[105,99,87],'concrete',23],
 wall:[[131,120,103],'plaster',35],inner:[[110,111,98],'plaster',46],
 wood:[[115,82,56],'wood',57],board:[[137,101,64],'wood',67],
 metal:[[103,106,101],'metal',78],stone:[[107,109,98],'stone',89],
 cloth:[[90,94,85],'cloth',90],monster:[[77,64,56],'cloth',103]
};
function tile(spec,size){
 const [base,kind,seed]=spec,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(size,size),tau=2*Math.PI;
 let state=seed;const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
 const clamp=n=>Math.max(0,Math.min(255,n));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,cloud=Math.sin(tau*(u*3+v*2))*.5+Math.sin(tau*(u*5-v*3))*.3+Math.cos(tau*(u*2+v*7))*.2;
  let d=(rand()-.5)*23+cloud*18,rust=0;
  if(kind==='wood'){
   d+=Math.sin(tau*(u*45+Math.sin(tau*v*2)*.8+Math.sin(tau*v*5)*.22))*10;
   if(Math.min((u*4)%1,1-(u*4)%1)<.019)d-=44;
  }else if(kind==='stone'){
   const row=Math.floor(v*4),brick=(u*4+(row%2)*.5)%1;
   if(Math.min(brick,1-brick)<.025||Math.min((v*4)%1,1-(v*4)%1)<.04)d-=38;
  }else if(kind==='metal'){
   d+=Math.sin(tau*(u*61+v*2))*4;rust=Math.max(0,cloud-.25)*60;
   if(Math.min(u,1-u,v,1-v)<.015)d-=25;
  }else if(kind==='cloth')d+=(Math.sin(tau*u*64)+Math.sin(tau*v*64))*4;
  else if(kind==='earth')d+=Math.sin(tau*(u*19-v*17))*8;
  else if(kind==='concrete'&&Math.min(u,1-u,v,1-v)<.012)d-=23;
  const i=(y*size+x)*4;img.data[i]=clamp(base[0]+d+rust*.8);img.data[i+1]=clamp(base[1]+d-rust*.16);img.data[i+2]=clamp(base[2]+d-rust*.65);img.data[i+3]=255;
 }
 ctx.putImageData(img,0,0);
 if(['plaster','concrete','stone'].includes(kind)){
  for(let i=0;i<11;i++){let x=rand()*size,y=rand()*size;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<5;j++){x+=(rand()-.5)*size*.08;y+=size*.026;ctx.lineTo(x,y)}ctx.strokeStyle='rgba(31,27,22,.19)';ctx.lineWidth=Math.max(.65,size/400);ctx.stroke()}
 }
 if(kind==='wood')for(let i=0;i<18;i++){const x=rand()*size,y=rand()*size;ctx.strokeStyle='rgba(39,25,16,.22)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+size*.008,y+size*.12);ctx.stroke()}
 return canvas;
}
export function applyWorldMaterials(THREE,mats,profile='medium',anisotropy=1){
 const size=profile==='high'?512:256;
 for(const [name,spec] of Object.entries(specs)){
  const mat=mats[name];if(!mat)continue;
  const canvas=tile(spec,size),map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(profile==='high'?8:4,anisotropy);map.name='loder-'+name;
  mat.color.set(0xffffff);mat.map=map;
  if(profile!=='low'&&!['grass','cloth','monster'].includes(name)){
   const bump=new THREE.CanvasTexture(canvas);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.anisotropy=map.anisotropy;
   mat.bumpMap=bump;mat.bumpScale=name==='metal'?.008:.025;
  }
  mat.needsUpdate=true;
 }
}
export function meterUV(geometry){
 const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;if(!p||!n||!uv)return geometry;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(Math.abs(n.getX(i))>.9)uv.setXY(i,z,y);else if(Math.abs(n.getY(i))>.9)uv.setXY(i,x,z);else uv.setXY(i,x,y);
 }
 uv.needsUpdate=true;return geometry;
}

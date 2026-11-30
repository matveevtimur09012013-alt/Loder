import * as THREE from '/vendor/three.module.js';
import { meterUV } from './materials.js';

export function createStairwell(_THREE, scene, material) {
 const group=new THREE.Group();group.name='stairwell';
 const addBox=(x,y,z,sx,sy,sz,mat)=>{
  const mesh=new THREE.Mesh(meterUV(new THREE.BoxGeometry(sx,sy,sz),x,y,z),mat);
  mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
 };
 const wall=material.clone();wall.color.set(0xc1c7c0);
 const tread=material.clone();tread.color.set(0xadb4ae);
 // Continuous supported steps: 13 risers over 2.6m, with no open gaps.
 const count=13,run=5,rise=2.6;
 for(let i=0;i<count;i++){
  const x=29-(i+.5)*run/count,y=-i*rise/count;
  addBox(x,y-(rise/count)/2,7,run/count+.01,rise/count,2.05,tread);
 }
 addBox(26.5,-2.65,7,5.1,.1,2.1,wall);
 addBox(29.5,-.12,7,1,.24,2.1,tread);
 addBox(23.6,-2.72,7,.8,.24,2.1,tread);
 const rail=new THREE.MeshStandardMaterial({color:0x61564c,roughness:.55,metalness:.55});
 for(const z of [5.92,8.08]){
  const beam=addBox(26.5,-.35,z,Math.hypot(5,2.6),.09,.09,rail);beam.rotation.z=Math.atan2(2.6,5);
  for(let i=0;i<=5;i++){const t=i/5;addBox(29-5*t,.48-2.6*t,z,.075,.96,.075,rail)}
  const trim=addBox(26.5,-1.37,z,Math.hypot(5,2.6),.14,.12,wall);trim.rotation.z=Math.atan2(2.6,5);
 }
 scene.add(group);return group;
}
export function stairVisualPosition(entity){
 const t=Math.max(0,Math.min(1,entity.stairsProgress??0));
 return{x:29-5*t,y:-2.6*t,z:Number.isFinite(entity.stairsZ)?entity.stairsZ:7,yaw:entity.yaw??0};
}
export function visualPosition(entity){
 if(entity.location==='STAIRS')return stairVisualPosition(entity);
 const basement=entity.location==='BASEMENT'||(!entity.location&&entity.x>90);
 return{x:entity.x-(basement?85:0),y:basement?-2.6:0,z:entity.z,yaw:entity.yaw??0};
}

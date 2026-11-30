import test from 'node:test';
import assert from 'node:assert/strict';
import {generateMaterialMaps,meterUV} from '../public/materials.js';
test('all materials generate distinct deterministic base color and independent data maps',()=>{
 const names=['grass','ground','wall','inner','ceiling','wood','board','metal','plate','stone','cloth','monster'];
 const samples=new Set();
 for(const name of names){
  const a=generateMaterialMaps(name,32),b=generateMaterialMaps(name,32);
  assert.deepEqual(a,b);assert.equal(a.color.length,4096);assert.equal(a.surface.length,4096);assert.equal(a.height.length,4096);
  assert.notDeepEqual(a.color,a.height);samples.add(Array.from(a.color.slice(0,64)).join(','));
  for(let i=3;i<a.color.length;i+=4)assert.equal(a.color[i],255);
 }
 assert.equal(samples.size,names.length);
});
test('low quality omits relief and surface maps',()=>{
 const a=generateMaterialMaps('wall',16,false);assert.equal(a.surface,null);assert.equal(a.height,null);assert.equal(a.color.length,1024);
});
test('metalness is not copied from albedo; plaster remains nonmetallic',()=>{
 const a=generateMaterialMaps('wall',64),b=generateMaterialMaps('metal',64);
 assert.ok(a.surface.every((v,i)=>i%4!==2||v===0));
 assert.ok(b.surface.some((v,i)=>i%4===2&&v>0));assert.ok(b.surface.some((v,i)=>i%4===2&&v<100));
});
test('adjacent architectural boxes use matching world UV coordinates',()=>{
 function sample(x,offset){const arr=[];const geometry={attributes:{position:{count:1,getX:()=>x,getY:()=>1,getZ:()=>0},normal:{getX:()=>0,getY:()=>0},uv:{setXY:(i,u,v)=>arr.push(u,v)}}};meterUV(geometry,offset,1,0);return arr}
 assert.deepEqual(sample(1,1),sample(-1,3));
});

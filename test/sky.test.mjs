import test from 'node:test';
import assert from 'node:assert/strict';
import {generateCloudNoise,vortexInfluence,VORTEX_AXIS,VORTEX_RADIUS,SKY_PROFILES,SKY_VERTEX,SKY_FRAGMENT,updateOtherworldSky,skyBlend} from '../public/sky.mjs';
test('3D noise volume is deterministic and contains a broad tonal range',()=>{
 const a=generateCloudNoise(),b=generateCloudNoise();
 assert.deepEqual(a,b);assert.equal(a.length,32**3);
 assert.ok(new Set(a).size>240);assert.throws(()=>generateCloudNoise(31));
});
test('vortex is distant and strictly local, occupying less than 3 percent of the upper hemisphere',()=>{
 assert.equal(vortexInfluence(0),1);assert.equal(vortexInfluence(VORTEX_RADIUS),0);
 assert.equal(vortexInfluence(Math.PI/2),0);assert.ok(vortexInfluence(.12)>0&&vortexInfluence(.12)<1);
 assert.ok(1-Math.cos(VORTEX_RADIUS)<.03);
 assert.ok(Math.abs(Math.hypot(...VORTEX_AXIS)-1)<1e-9);
});
test('shader uses 3D direction and far depth rather than panorama UV coordinates',()=>{
 assert.ok(SKY_VERTEX.includes('clip.xyww'));assert.ok(SKY_FRAGMENT.includes('sampler3D'));
 assert.ok(SKY_FRAGMENT.includes('normalize(vDirection)'));assert.ok(!SKY_FRAGMENT.includes('vUv'));
 assert.ok(SKY_FRAGMENT.includes('farCloud')&&SKY_FRAGMENT.includes('nearCloud'));
 assert.ok(SKY_PROFILES.low<SKY_PROFILES.medium&&SKY_PROFILES.medium<SKY_PROFILES.high);
});
test('sky follows camera position but never its rotation, and is hidden underground',()=>{
 const p={x:4,y:1,z:7};const dome={visible:true,position:{copy(v){this.value=v}},material:{uniforms:{uTime:{value:0}}}};
 updateOtherworldSky(dome,{position:p},12,'GROUND');assert.equal(dome.position.value,p);assert.equal(dome.material.uniforms.uTime.value,12);
 updateOtherworldSky(dome,{position:p},13,'BASEMENT');assert.equal(dome.visible,false);
});
test('strong exterior tint does not leak into the basement or building interior',()=>{
 assert.equal(skyBlend(15,12,'GROUND'),0);assert.equal(skyBlend(4,3,'GROUND'),1);
 assert.equal(skyBlend(4,3,'BASEMENT'),0);assert.equal(skyBlend(29,7,'STAIRS'),0);
 assert.ok(skyBlend(7.3,12,'GROUND')>0&&skyBlend(7.3,12,'GROUND')<1);
});

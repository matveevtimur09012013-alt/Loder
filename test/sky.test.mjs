import test from 'node:test';
import assert from 'node:assert/strict';
import {generateSkyPanorama,skyColor,skyBlend,vortexInfluence,VORTEX_AXIS} from '../public/sky.mjs';
test('sky panorama is deterministic, opaque and horizontally seamless',()=>{
 const a=generateSkyPanorama(64,32),b=generateSkyPanorama(64,32);
 assert.deepEqual(a,b);assert.equal(a.length,64*32*4);
 for(let y=0;y<32;y++){assert.deepEqual(a.slice(y*256,y*256+4),a.slice(y*256+252,y*256+256))}
 assert.ok(a.every((v,i)=>i%4!==3||v===255));
});
test('sky has a violet palette, dark vortex core and luminous cloud variation',()=>{
 const a=generateSkyPanorama(128,64);let min=255,max=0,violet=0;
 for(let i=0;i<a.length;i+=4){min=Math.min(min,a[i+2]);max=Math.max(max,a[i+2]);if(a[i+2]>a[i+1]&&a[i]>a[i+1])violet++}
 assert.ok(max-min>75);assert.ok(violet>128*64*.95);
 const core=skyColor(...VORTEX_AXIS);assert.ok(core[2]<60);
});
test('sky lighting does not affect the basement, stairs or building interior',()=>{
 assert.equal(skyBlend(15,12,'GROUND'),0);assert.equal(skyBlend(4,3,'GROUND'),1);
 assert.equal(skyBlend(4,3,'BASEMENT'),0);assert.equal(skyBlend(29,7,'STAIRS'),0);
 assert.ok(skyBlend(7.3,12,'GROUND')>0&&skyBlend(7.3,12,'GROUND')<1);
});

test('vortex is localized to less than eighteen degrees from its center',()=>{
 assert.equal(vortexInfluence(0),1);
 assert.equal(vortexInfluence(.32),0);
 assert.equal(vortexInfluence(Math.PI/2),0);
 assert.ok(vortexInfluence(.22)>0&&vortexInfluence(.22)<1);
});

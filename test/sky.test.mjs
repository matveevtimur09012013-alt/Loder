import test from 'node:test';
import assert from 'node:assert/strict';
import {generateCloudNoise,vortexInfluence,VORTEX_AXIS,VORTEX_RADIUS,GOLDEN_RATIO,GOLDEN_SPIRAL_B,goldenSpiralRadius,FUNNEL_SHAPE,funnelProfile,SKY_PROFILES,SKY_VERTEX,SKY_FRAGMENT,updateOtherworldSky,skyBlend} from '../public/sky.mjs';
test('3D noise volume is deterministic and contains a broad tonal range',()=>{
 const a=generateCloudNoise(),b=generateCloudNoise();
 assert.deepEqual(a,b);assert.equal(a.length,32**3);
 assert.ok(new Set(a).size>240);assert.throws(()=>generateCloudNoise(31));
});
test('golden spiral expands by phi each quarter turn and influences the entire upper sky',()=>{
 assert.ok(Math.abs(goldenSpiralRadius(1,Math.PI/2)-GOLDEN_RATIO)<1e-9);
 assert.ok(Math.abs(goldenSpiralRadius(1,Math.PI)-GOLDEN_RATIO**2)<1e-9);
 assert.ok(Math.abs(GOLDEN_SPIRAL_B-.30635)<.0001);
 assert.equal(vortexInfluence(0),1);assert.ok(vortexInfluence(Math.PI/2)>.18);
 assert.ok(VORTEX_RADIUS>Math.PI/2);assert.ok(Math.abs(Math.hypot(...VORTEX_AXIS)-1)<1e-9);
 assert.ok(SKY_FRAGMENT.includes('uGoldenB')&&SKY_FRAGMENT.includes('log(max(radius'));
});
test('star field is directional, anti-aliased and attenuated by both cloud layers',()=>{
 assert.ok(SKY_FRAGMENT.includes('stars(d,t)'));
 assert.ok(SKY_FRAGMENT.includes('fwidth(grid)'));
 assert.ok(SKY_FRAGMENT.includes('(1.0-farCloud*.89)*(1.0-nearCloud*.92)'));
 assert.ok(SKY_FRAGMENT.includes('starLight'));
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

test('cloud funnel has a wide dark throat, continuous wall and a distinct luminous lip',()=>{
 const center=funnelProfile(0),rim=funnelProfile(FUNNEL_SHAPE.lip),outside=funnelProfile(.8);
 assert.equal(center.core,1);assert.equal(center.wall,0);
 assert.equal(rim.core,0);assert.equal(rim.wall,1);assert.equal(rim.lip,1);
 assert.equal(outside.wall,0);assert.equal(outside.core,0);assert.ok(outside.lip<.001);
 assert.ok(FUNNEL_SHAPE.inner>.1&&FUNNEL_SHAPE.outer>.4);
 for(let i=-4;i<=4;i++){const q=funnelProfile(FUNNEL_SHAPE.lip+i*.01,i*.01);assert.ok(q.wall>.99&&q.lip>.99)}
});
test('funnel geometry drives cloud density, lighting and dark interior in the shader',()=>{
 assert.ok(SKY_FRAGMENT.includes('uFunnelShape'));
 assert.ok(SKY_FRAGMENT.includes('wallDensity')&&SKY_FRAGMENT.includes('illuminatedLip'));
 assert.ok(SKY_FRAGMENT.includes('wallP')&&SKY_FRAGMENT.includes('color=mix(color,abyss,core'));
});

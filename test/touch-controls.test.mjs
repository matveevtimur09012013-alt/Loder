import test from 'node:test';
import assert from 'node:assert/strict';
import {prefersTouch,joystickVector,touchLook,createTouchInput,mobileRenderScale} from '../public/touch-controls.mjs';
test('mobile detection honors overrides and keeps benchmark desktop',()=>{
 const options=(values={})=>({get:k=>values[k]??null}),media=()=>({matches:true});
 assert.equal(prefersTouch(options(),media),true);
 assert.equal(prefersTouch(options({controls:'desktop'}),media),false);
 assert.equal(prefersTouch(options({benchmark:'1'}),media),false);
 assert.equal(prefersTouch(options({controls:'touch'}),()=>({matches:false})),true);
});
test('joystick clamps magnitude and maps deadzone and diagonals to existing keys',()=>{
 const v=joystickVector(90,-90,40);assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-8);
 const input=createTouchInput();input.move(v.x,v.y);assert.equal(input.snapshot(0).w,true);assert.equal(input.snapshot(0).d,true);
 input.move(.1,-.1);assert.equal(input.snapshot(0).w,false);assert.equal(input.snapshot(0).d,false);
});
test('multitouch actions can be held independently, including sprint and repair',()=>{
 const input=createTouchInput();input.move(0,-1);input.press('run',1,0);input.press('tool',2,0);input.press('e',3,0);
 assert.equal(input.snapshot(300).run,true);assert.equal(input.snapshot(300).tool,true);assert.equal(input.snapshot(300).e,true);
 input.release(1);assert.equal(input.snapshot(300).run,undefined);assert.equal(input.snapshot(300).tool,true);assert.equal(input.snapshot(300).w,true);
 input.clear();assert.deepEqual(input.snapshot(301),{w:false,s:false,a:false,d:false});
});
test('quick tap lasts through network tick while cancellation clears it',()=>{
 const input=createTouchInput();input.press('q',1,0);input.release(1);assert.equal(input.snapshot(100).q,true);assert.equal(input.snapshot(161).q,undefined);
 input.press('e',2,200);input.cancel(2);assert.equal(input.snapshot(210).e,undefined);
});
test('camera swipe wraps yaw and clamps pitch; mobile render budget limits pixels',()=>{
 const a=touchLook(3.1,1.3,-100,-100);assert.ok(a.yaw>=-Math.PI&&a.yaw<=Math.PI);assert.equal(a.pitch,1.35);
 const s=mobileRenderScale(1600,1200,'low');assert.ok(1600*1200*s*s<=420001);assert.ok(s<1);assert.ok(mobileRenderScale(800,400,'medium')>mobileRenderScale(800,400,'low'));
});

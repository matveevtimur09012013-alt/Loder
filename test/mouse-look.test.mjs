import test from 'node:test';
import assert from 'node:assert/strict';
import {createMouseLook,MAX_MOUSE_DELTA} from '../public/mouse-look.mjs';

test('camera ignores mouse events while unlocked',()=>{
 const look=createMouseLook();
 assert.equal(look.update(0,0,20,10),null);
});
test('pointer lock and reacquisition discard the initial delta',()=>{
 const look=createMouseLook();
 look.setActive(true);
 assert.equal(look.update(0,0,200,-100),null);
 assert.ok(look.update(0,0,20,10));
 look.setActive(false);look.setActive(true);
 assert.equal(look.update(0,0,-150,80),null);
 assert.ok(look.update(0,0,5,0));
});
test('cursor warp, invalid deltas and zero movement cannot rotate camera',()=>{
 const look=createMouseLook();look.setActive(true);look.update(0,0,0,0);
 for(const [dx,dy] of [[1200,0],[0,-800],[MAX_MOUSE_DELTA,MAX_MOUSE_DELTA],[NaN,4],[4,Infinity],[0,0]])
  assert.equal(look.update(.5,.2,dx,dy),null);
 assert.ok(look.update(.5,.2,200,-20));
});
test('normal motion preserves sensitivity and clamps pitch',()=>{
 const look=createMouseLook();look.setActive(true);look.update(0,0,0,0);
 const next=look.update(0,0,50,-25);
 assert.ok(Math.abs(next.yaw+.11)<1e-12);
 assert.ok(Math.abs(next.pitch-.055)<1e-12);
 assert.equal(look.update(0,1.34,0,-20).pitch,1.35);
 assert.equal(look.update(0,-1.34,0,20).pitch,-1.35);
});
test('repeated focus notifications do not reset active mouse look',()=>{
 const look=createMouseLook();look.setActive(true);look.update(0,0,0,0);
 look.setActive(true);assert.ok(look.update(0,0,10,0));
});
test('continuous turning keeps yaw finite and bounded',()=>{
 const look=createMouseLook();look.setActive(true);look.update(0,0,0,0);
 let yaw=0,pitch=0;
 for(let i=0;i<1000;i++)({yaw,pitch}=look.update(yaw,pitch,50,0));
 assert.ok(Number.isFinite(yaw)&&Math.abs(yaw)<=Math.PI);
});

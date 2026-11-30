import test from 'node:test';
import assert from 'node:assert/strict';
import {createKeyboard} from '../public/keyboard.mjs';
const active={playing:true,locked:true};
const event=(code,extra={})=>({code,...extra});
test('safe movement, sprint and crouch can be held simultaneously',()=>{
 const k=createKeyboard();
 for(const code of ['KeyW','Space','KeyC'])assert.equal(k.down(event(code),active),true);
 assert.deepEqual(k.snapshot(),{w:true,run:true,crouch:true});
 k.up(event('KeyC'));assert.deepEqual(k.snapshot(),{w:true,run:true});
});
test('Ctrl W and other modifier shortcuts never become gameplay input',()=>{
 const k=createKeyboard();
 for(const [code,mods] of [['KeyW',{ctrlKey:true}],['KeyR',{ctrlKey:true}],['KeyL',{metaKey:true}],['ArrowLeft',{altKey:true}],['F4',{altKey:true}],['F5',{shiftKey:true}]]){
  k.down(event('KeyW'),active);assert.equal(k.down(event(code,mods),active),true);assert.deepEqual(k.snapshot(),{});
 }
 for(const code of ['ControlLeft','ControlRight','ShiftLeft','ShiftRight','AltLeft','MetaLeft']){assert.equal(k.down(event(code),active),true);assert.deepEqual(k.snapshot(),{})}
});
test('game consumes function keys, but keeps Escape as an intentional exit',()=>{
 const k=createKeyboard();for(const code of ['F1','F5','F11','F12','Backspace','Tab','BrowserBack'])assert.equal(k.down(event(code),active),true);
 k.down(event('KeyW'),active);assert.equal(k.down(event('Escape'),active),false);assert.deepEqual(k.snapshot(),{});
});
test('normal menu and unlocked controls remain usable',()=>{
 const k=createKeyboard();
 assert.equal(k.down(event('KeyW'),{playing:false,locked:false}),false);
 assert.equal(k.down(event('Space'),{playing:true,locked:false}),false);
 assert.equal(k.down(event('Tab'),{playing:true,locked:false}),false);
 assert.deepEqual(k.snapshot(),{});
 assert.equal(k.down(event('KeyR',{ctrlKey:true}),{playing:true,locked:false}),true);
});
test('releasing one of two movement aliases does not stop the other',()=>{
 const k=createKeyboard();k.down(event('KeyW'),active);k.down(event('ArrowUp'),active);k.up(event('KeyW'));assert.equal(k.snapshot().w,true);k.clear();assert.deepEqual(k.snapshot(),{});
});

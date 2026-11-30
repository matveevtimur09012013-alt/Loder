import test from 'node:test';
import assert from 'node:assert/strict';
import {createShortcutLock,PROTECTED_CODES} from '../public/shortcut-lock.mjs';
function fixture(){
 const doc={fullscreenElement:null};doc.documentElement={requestFullscreen:async()=>{doc.fullscreenElement=doc.documentElement}};
 let codes=null,unlocks=0;const states=[];
 const keyboard={lock:async list=>{codes=list},unlock:()=>{unlocks++}};
 return {doc,keyboard,states,get codes(){return codes},get unlocks(){return unlocks}};
}
test('protected mode requests API fullscreen and reserves W without trapping Escape',async()=>{
 const f=fixture(),lock=createShortcutLock(f.doc,f.keyboard,s=>f.states.push(s));
 assert.equal(await lock.enable(),true);assert.ok(f.doc.fullscreenElement);assert.ok(f.codes.includes('KeyW'));assert.ok(f.codes.includes('KeyR'));assert.ok(!f.codes.includes('Escape'));assert.equal(lock.enabled,true);
 f.doc.fullscreenElement=null;lock.fullscreenChanged();assert.equal(lock.enabled,false);assert.equal(f.unlocks,1);
});
test('denied keyboard permission is not reported as protected',async()=>{
 const f=fixture();f.keyboard.lock=async()=>{throw Error('denied')};const lock=createShortcutLock(f.doc,f.keyboard,s=>f.states.push(s));
 assert.equal(await lock.enable(),false);assert.equal(lock.enabled,false);assert.equal(f.states.at(-1),'unavailable');
});
test('unsupported browsers fail open',async()=>{
 const f=fixture(),lock=createShortcutLock(f.doc,undefined,s=>f.states.push(s));assert.equal(await lock.enable(),false);assert.equal(f.states.at(-1),'unsupported');
});
test('release unlocks on menu exit',async()=>{
 const f=fixture(),lock=createShortcutLock(f.doc,f.keyboard);await lock.enable();lock.release();assert.equal(lock.enabled,false);assert.equal(f.unlocks,1);
});

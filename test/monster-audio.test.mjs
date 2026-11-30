import test from 'node:test';
import assert from 'node:assert/strict';
import {reactionSamples,createReactionTracker,createMonsterAudio} from '../public/monster-audio.mjs';
test('creature reaction is deterministic, finite, bounded and fades out',()=>{
 const a=reactionSamples(8000),b=reactionSamples(8000);
 assert.equal(a.length,10800);assert.deepEqual(a,b);assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert.ok(a.some(v=>Math.abs(v)>.15));assert.equal(a[0],0);assert.ok(Math.abs(a.at(-1))<.001);
});
test('snapshot reaction is played once and old events are not replayed on join',()=>{
 const seen=createReactionTracker();assert.equal(seen(5),false);assert.equal(seen(5),false);assert.equal(seen(6),true);assert.equal(seen(6),false);assert.equal(seen(undefined),false);assert.equal(seen(7),true);
});

function mockAudio(stereo=true){
 const state={starts:0,stops:0,destinations:0,context:null};
 class Context {
  constructor(){this.state='suspended';this.sampleRate=8000;this.destination={};state.context=this;if(stereo)this.createStereoPanner=()=>({pan:{value:0},connect:()=>{state.destinations++}})}
  createBuffer(){return{copyToChannel(){}}}
  createGain(){return{gain:{value:0},connect:()=>{state.destinations++},disconnect(){}}}
  createBufferSource(){return{connect(){},disconnect(){},start(){state.starts++},stop(){state.stops++}}}
  async resume(){this.state='running'}
 }
 return {Context,state};
}
test('audio resumes and plays through stereo or mono fallback',async()=>{
 for(const stereo of [true,false]){
  const {Context,state}=mockAudio(stereo),statuses=[],audio=createMonsterAudio(Context,s=>statuses.push(s));
  assert.equal(audio.play(),false);assert.equal(await audio.unlock(),true);assert.equal(statuses.at(-1),'ready');
  audio.position(2,1,4);assert.equal(audio.play(),true);assert.equal(state.starts,1);assert.ok(state.destinations>0);
  audio.setMuted(true);assert.equal(audio.play(),false);assert.equal(state.stops,1);
  audio.setMuted(false);assert.equal(audio.play(true),true);assert.equal(state.starts,2);
 }
});
test('audio can be unlocked again after browser suspension',async()=>{
 const {Context,state}=mockAudio(),audio=createMonsterAudio(Context);
 await audio.unlock();state.context.state='suspended';assert.equal(audio.play(),false);
 assert.equal(await audio.unlock(),true);assert.equal(audio.play(),true);
});

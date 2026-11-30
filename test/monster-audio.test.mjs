import test from 'node:test';
import assert from 'node:assert/strict';
import {reactionSamples,createReactionTracker} from '../public/monster-audio.mjs';
test('creature reaction is deterministic, finite, bounded and fades out',()=>{
 const a=reactionSamples(8000),b=reactionSamples(8000);
 assert.equal(a.length,10800);assert.deepEqual(a,b);assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert.ok(a.some(v=>Math.abs(v)>.15));assert.equal(a[0],0);assert.ok(Math.abs(a.at(-1))<.001);
});
test('snapshot reaction is played once and old events are not replayed on join',()=>{
 const seen=createReactionTracker();assert.equal(seen(5),false);assert.equal(seen(5),false);assert.equal(seen(6),true);assert.equal(seen(6),false);assert.equal(seen(undefined),false);assert.equal(seen(7),true);
});

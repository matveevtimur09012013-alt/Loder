import test from 'node:test';
import assert from 'node:assert/strict';
import {runStartup,GAME_MODULES} from '../public/boot.mjs';
test('startup imports all modules, prepares resources, and enables play only after readiness',async()=>{
 const events=[],loaded=[];let activated=false;
 await runStartup({load:async path=>{loaded.push(path);return {path}},
  report:async(value,label)=>{assert.equal(activated,false);events.push(value)},
  prepare:async(module,report)=>{assert.equal(loaded.length,GAME_MODULES.length);assert.equal(module.path,'/client.js');await report(75,'textures');await report(98,'shaders');return()=>{activated=true;assert.equal(events.at(-1),100)}}});
 assert.deepEqual(loaded,GAME_MODULES);assert.ok(activated);
 assert.ok(events.every((v,i)=>i===0||v>=events[i-1]));
});
test('failed module prevents preparation and activation',async()=>{
 let prepared=false;const events=[];
 await assert.rejects(runStartup({load:async path=>{if(path==='/sky.mjs')throw Error('network');return{}},report:async v=>events.push(v),prepare:async()=>{prepared=true}}),/network/);
 assert.equal(prepared,false);assert.ok(!events.includes(100));
});
test('failed GPU preparation never reaches 100 percent',async()=>{
 const events=[];
 await assert.rejects(runStartup({load:async()=>({}),report:async v=>events.push(v),prepare:async(_,report)=>{await report(92,'GPU');throw Error('shader')}}),/shader/);
 assert.ok(!events.includes(100));
});

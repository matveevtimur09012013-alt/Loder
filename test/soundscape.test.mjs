import test from 'node:test';
import assert from 'node:assert/strict';
import {SOUND_LENGTHS,synthSound,acousticGain,surfaceFor,snapshotCues,createSoundDirector,createSoundscape} from '../public/soundscape.mjs';
test('all sound effects contain finite bounded audible samples',()=>{
 for(const name of Object.keys(SOUND_LENGTHS)){const samples=synthSound(name,317,8000);assert.equal(samples.length,Math.floor(SOUND_LENGTHS[name]*8000));assert.ok(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert.ok(samples.some(v=>Math.abs(v)>.015),name)}
});
test('distance, walls and different floors attenuate sounds',()=>{
 assert.ok(acousticGain(2)>acousticGain(15));assert.ok(acousticGain(8,true)<acousticGain(8));assert.ok(acousticGain(8,false,true)<acousticGain(8));assert.equal(acousticGain(40),0);
 assert.equal(surfaceFor({x:4,z:5}),'earth');assert.equal(surfaceFor({x:25,z:10}),'metal');assert.equal(surfaceFor({x:15,z:10}),'tile');assert.equal(surfaceFor({x:15,z:19}),'tile');assert.equal(surfaceFor({location:'STAIRS'}),'tile');assert.equal(surfaceFor({surface:'wood'}),'wood');
});
function fixture(){return {room:'A',status:'RUNNING',players:[{id:'a',role:'engineer',x:12,z:12,state:'FREE',inventory:[],recorderCooldown:0}],monster:{x:8,z:8,state:'PATROL',reactionId:0},items:[{type:'book',x:12,z:13}],windows:[{id:'north',x:13,z:6,hp:2}],ritual:{slots:[],state:'LOCKED',progress:0}}}
test('snapshot effects fire only on actual transitions',()=>{
 const a=fixture(),b=JSON.parse(JSON.stringify(a));b.players[0].inventory=['book'];b.items=[];b.windows[0].hp=1;b.monster.state='HUNT';b.monster.reactionId=1;
 assert.deepEqual(snapshotCues(a,b).map(x=>x.name),['pickup','break','growl','hunt']);assert.deepEqual(snapshotCues(b,b),[]);
 const c=JSON.parse(JSON.stringify(b));c.players[0].state='COCOONED';assert.equal(snapshotCues(b,c)[0].name,'wire');
 c.status='VICTORY';assert.ok(snapshotCues(b,c).some(x=>x.name==='victory'));
});
test('footsteps follow actual movement rather than stationary input',()=>{
 const events=[],audio={ready:true,play:n=>events.push(n),loop(){}},director=createSoundDirector(audio,()=>({gain:1}));
 const a=fixture();director.ingest(a);director.ingest(a);director.update(a,a.players[0],0);assert.ok(!events.includes('tile'));
 const b=JSON.parse(JSON.stringify(a));b.players[0].x+=.8;director.ingest(b);director.update(b,b.players[0],100);assert.ok(events.includes('tile'));
});
test('single context mixer resumes, supports overlapping voices and clears them on mute',async()=>{
 let starts=0;const node=()=>({connect(){},disconnect(){},gain:{value:0},frequency:{value:0},pan:{value:0},playbackRate:{value:1},start(){starts++},stop(){}});
 class Context{constructor(){this.state='suspended';this.destination={};this.currentTime=0}createGain(){return node()}createBuffer(){return{copyToChannel(){}}}createBufferSource(){return node()}createBiquadFilter(){return node()}createStereoPanner(){return node()}async resume(){this.state='running'}}
 const audio=createSoundscape({tile:new Float32Array(8),wind:new Float32Array(8)},()=>{},Context);assert.equal(await audio.unlock(),true);
 audio.play('tile');audio.loop('wind','wind',{gain:.2});audio.loop('wind','wind',{gain:.3});assert.equal(starts,2);
 for(let i=0;i<40;i++)audio.play('tile');assert.ok(audio.voiceCount<=28);
 audio.setMuted(true);assert.equal(audio.voiceCount,0);assert.equal(audio.play('tile'),null);
});

test('idle indoor play is silent: no permanent noise beds or remote monster breathing',()=>{
 const played=[],loops=[],audio={ready:true,play:(name,opt)=>played.push({name,opt}),loop:(key,name,opt)=>loops.push({name,gain:opt.gain})};
 const director=createSoundDirector(audio,()=>({gain:.2})),s=fixture(),local=s.players[0];
 director.ingest(s);director.update(s,local,100);
 assert.equal(played.length,0);assert.ok(loops.every(v=>v.gain===0));
 director.update(s,local,1000);assert.equal(played.length,0);
 s.monster.state='HUNT';director.update(s,local,1500);
 assert.ok(played.some(v=>v.name==='heart'));assert.ok(played.some(v=>v.name==='monsterBreath'));
});
test('outdoors the only persistent ambient layer is the quiet tonal cosmic hum',()=>{
 const active=[],audio={ready:true,play(){},loop:(key,name,opt)=>{if(opt.gain>0)active.push({name,gain:opt.gain})}};
 const s=fixture();s.players[0].x=4;s.players[0].z=4;
 const director=createSoundDirector(audio,()=>({gain:.1}));director.ingest(s);director.update(s,s.players[0],100);
 assert.deepEqual(active,[{name:'hum',gain:.055}]);
});

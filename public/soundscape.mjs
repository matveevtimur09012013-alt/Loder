import {reactionSamples} from './monster-audio.mjs';
const RATE=22050,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const SOUND_LENGTHS=Object.freeze({
 wind:8,hum:8,room:8,menu:12,breath:3.2,monsterBreath:3.6,chant:4,ritual:4,
 earth:.28,tile:.22,wood:.32,metal:.32,monsterStep:.48,creak:1.25,drip:.45,whisper:1.9,
 growl:1.35,hunt:1.5,grab:.75,hammer:.34,break:.68,pickup:.22,drop:.42,
 recorder:1.6,wire:1.05,rescue:.8,place:.5,heart:.48,victory:3.5,defeat:2,ui:.10
});
const LOOPS=new Set(['hum','menu','chant','ritual']);
const STEPS=new Set(['earth','tile','wood','metal','monsterStep']);
export function synthSound(name,seed=317,rate=RATE){
 if(!Object.hasOwn(SOUND_LENGTHS,name))throw Error('Unknown sound '+name);
 if(name==='growl')return reactionSamples(rate);
 const length=SOUND_LENGTHS[name],n=Math.floor(length*rate),out=new Float32Array(n);
 let state=seed>>>0||1,slow=0,medium=0,phase=0;
 for(let i=0;i<n;i++){
  const t=i/rate,u=t/length;state=(Math.imul(state,1664525)+1013904223)>>>0;
  const noise=state/4294967296*2-1;slow+=(noise-slow)*.018;medium+=(noise-medium)*.19;
  const high=noise-medium,band=medium-slow;
  const sin=f=>Math.sin(TAU*f*t),osc=(f,m=0)=>Math.sin(TAU*f*t+m);
  const env=Math.min(1,t/.008)*Math.pow(Math.max(0,1-u),1.7);
  const hit=(f,d)=>Math.exp(-t*d)*sin(f);
  let v=0;
  if(STEPS.has(name)){
   const heavy=name==='monsterStep',hard=name==='tile'||name==='metal',wood=name==='wood';
   const thud=hit(heavy?43:wood?86:64,heavy?11:24);
   v=(thud*(heavy?.70:.44)+band*(hard?.7:.40)*Math.exp(-t*17)+high*(hard?.25:.13)*Math.exp(-t*36));
   if(name==='metal')v+=.17*hit(670,15)+.11*hit(1127,22);
   if(wood)v+=.15*hit(184,13);
  }else if(name==='wind'||name==='room'){
   const swell=.6+.28*Math.sin(TAU*u)+.12*Math.sin(TAU*u*3);
   v=slow*.8*swell;
  }else if(name==='hum'||name==='menu'||name==='ritual'){
   const f=name==='menu'?46:name==='ritual'?51:36;
   v=.14*osc(f,.28*sin(.25))+.055*osc(f*1.5,.2*sin(.5))+.025*osc(f*2,.2*sin(.75));
   v*=.64+.25*Math.sin(TAU*u)+.10*Math.sin(TAU*u*2);
   if(name==='menu')v+=.035*osc(f*2.12,.5*sin(.12));
  }else if(name==='breath'||name==='monsterBreath'||name==='whisper'||name==='chant'||name==='recorder'||name==='hunt'){
   const monster=name==='monsterBreath'||name==='hunt',voice=name==='chant'||name==='recorder'||name==='hunt';
   const pulse=.12+.88*Math.pow(Math.sin(Math.PI*clamp(u))*Math.sin(TAU*u*1.5)**2,1.1);
   const freq=name==='hunt'?104+180*Math.sin(Math.PI*u):name==='chant'?76+11*Math.sin(TAU*u*3):name==='recorder'?118+23*Math.sin(TAU*u*4):monster?49:95;
   phase+=TAU*freq/rate;
   const vowel=Math.sin(phase)*.33+Math.sin(phase*2.03)*.16+Math.sin(phase*6.1)*.09;
   const hiss=band*(monster?.42:.24)+high*.035;
   v=pulse*(hiss+(voice?vowel:monster?.10*Math.sin(phase):0));
   if(name==='recorder')v+=.13*high*(.4+.6*Math.sin(TAU*7*t)**2);
  }else if(name==='heart'){
   const p=Math.exp(-t*24)*sin(53),q=t>.15?Math.exp(-(t-.15)*27)*Math.sin(TAU*48*(t-.15)):0;
   v=.8*p+.48*q;
  }else if(name==='hammer'||name==='break'||name==='drop'||name==='grab'||name==='pickup'||name==='place'||name==='ui'){
   const metal=name==='hammer'||name==='pickup'||name==='ui'||name==='place';
   v=.47*hit(name==='grab'?44:metal?160:74,19)+band*.67*Math.exp(-t*12)+high*.24*Math.exp(-t*25);
   if(metal)v+=.22*hit(name==='ui'?680:890,25)+.10*hit(1421,29);
   if(name==='break')v+=.21*high*Math.exp(-Math.abs(t-.17)*18);
  }else if(name==='wire'||name==='creak'||name==='rescue'){
   phase+=TAU*(name==='creak'?90+125*u:340+340*Math.sin(TAU*u*1.4))/rate;
   v=(Math.sin(phase)*.22+Math.sin(phase*2.11)*.11+band*.48)*(.35+.65*Math.sin(TAU*u*4)**2);
   if(name==='rescue')v+=.43*high*Math.exp(-Math.abs(t-.48)*45);
  }else if(name==='drip'){
   phase+=TAU*(390+500*Math.exp(-t*35))/rate;v=.48*Math.sin(phase)*Math.exp(-t*13)+.07*high*Math.exp(-t*40);
  }else if(name==='victory'||name==='defeat'){
   const freq=name==='victory'?48+130*u:100-65*u;
   phase+=TAU*freq/rate;v=(.29*Math.sin(phase)+.15*Math.sin(phase*1.505)+.11*Math.sin(phase*2.012)+band*.25)*Math.sin(Math.PI*u);
  }
  const envelope=LOOPS.has(name)?1:env;
  out[i]=Math.tanh(v*1.3)*envelope*.82;
 }
 // Crossfade the first/last 100 ms for seamless ambience loops.
 if(LOOPS.has(name)){const fade=Math.min(Math.floor(rate*.10),Math.floor(n/4));for(let i=0;i<fade;i++){const mix=i/fade;out[i]=out[n-fade+i]*(1-mix)+out[i]*mix;}out[n-1]=out[0]}
 return out;
}
export function prepareSoundBank(){return Object.fromEntries(Object.keys(SOUND_LENGTHS).map((name,i)=>[name,synthSound(name,317+i*991)]))}
export function validSoundBank(bank){return !!bank&&Object.keys(SOUND_LENGTHS).every(name=>bank[name] instanceof Float32Array&&bank[name].length===Math.floor(SOUND_LENGTHS[name]*RATE))}
export function acousticGain(distance,blocked=false,otherFloor=false){
 if(!Number.isFinite(distance)||distance>=32)return 0;
 const gain=1/(1+Math.max(0,distance-1.4)*.19+Math.max(0,distance-12)**2*.015);
 return gain*(blocked?.42:1)*(otherFloor?.25:1)*clamp((32-distance)/5);
}
// A single audio context, master volume, bounded polyphony, low-pass occlusion and basement reverb.
export function createSoundscape(bank,report=()=>{},Context=globalThis.AudioContext||globalThis.webkitAudioContext){
 let ctx=null,master=null,wet=null,convolver=null,opening=null,muted=false;
 const buffers=new Map(),voices=new Set(),loops=new Map();
 const ready=()=>ctx?.state==='running'&&!!master&&buffers.size===Object.keys(bank).length;
 const status=()=>report(muted?'muted':ready()?'ready':Context?'blocked':'unsupported');
 const set=(p,v)=>{if(p?.setTargetAtTime)p.setTargetAtTime(v,ctx.currentTime,.055);else if(p)p.value=v};
 function retire(v,stop=true){if(!voices.delete(v))return;if(loops.get(v.key)===v)loops.delete(v.key);if(stop)try{v.src.stop()}catch{}for(const node of [v.src,v.filter,v.gain,v.pan,v.send])try{node?.disconnect()}catch{}}
 function stop(){for(const v of [...voices])retire(v)}
 function unlock(){
  if(muted||!Context){status();return Promise.resolve(false)}
  if(ready()){status();return Promise.resolve(true)}if(opening)return opening;
  try{
   if(!ctx||ctx.state==='closed'||!master||buffers.size!==Object.keys(bank).length){
    stop();if(ctx&&ctx.state!=='closed')void ctx.close().catch(()=>{});buffers.clear();
    ctx=new Context();master=ctx.createGain();master.gain.value=.72;master.connect(ctx.destination);
    for(const [name,samples] of Object.entries(bank)){const b=ctx.createBuffer(1,samples.length,RATE);b.copyToChannel(samples,0);buffers.set(name,b)}
    wet=null;convolver=null;
    try{convolver=ctx.createConvolver();wet=ctx.createGain();wet.gain.value=.13;const impulse=ctx.createBuffer(2,Math.floor(RATE*1.3),RATE);
     for(let ch=0;ch<2;ch++){const a=impulse.getChannelData(ch);let s=291+ch*997;for(let i=0;i<a.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;a[i]=(s/4294967296*2-1)*Math.pow(1-i/a.length,2.8)*.26}}
     convolver.buffer=impulse;convolver.connect(wet);wet.connect(master);
    }catch{wet=null;convolver=null}
    ctx.onstatechange=status;
   }
   const resumed=ctx.state==='running'?Promise.resolve():ctx.resume();
   opening=Promise.resolve(resumed).then(()=>{status();return ready()},e=>{console.warn('[sound] resume',e);status();return false}).finally(()=>{opening=null});return opening;
  }catch(e){console.warn('[sound] initialization',e);master=null;status();return Promise.resolve(false)}
 }
 function adjust(v,opt={}){
  const gain=clamp(opt.gain??1)*.8;set(v.gain.gain,gain);
  set(v.filter.frequency,opt.blocked?720:opt.otherFloor?1100:v.key?1800:6500);
  if(v.pan)set(v.pan.pan,clamp(opt.pan??0,-.9,.9));
  if(v.send)set(v.send.gain,opt.basement?.14:0);
 }
 function play(name,opt={}){
  if(muted||!ready()||!buffers.has(name)||(opt.gain??1)<.002)return null;
  if(voices.size>=28){const candidate=[...voices].find(v=>!v.key);if(candidate)retire(candidate);else return null}
  let v;
  try{
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();filter.type='lowpass';
   gain.gain.value=0;src.buffer=buffers.get(name);src.loop=!!opt.key;src.playbackRate.value=opt.rate??(opt.key?1:.92+Math.random()*.16);
   src.connect(filter);filter.connect(gain);
   let pan=null;try{pan=ctx.createStereoPanner();gain.connect(pan);pan.connect(master)}catch{pan=null;gain.connect(master)}
   let send=null;if(convolver){send=ctx.createGain();gain.connect(send);send.connect(convolver)}
   v={src,filter,gain,pan,send,key:opt.key};voices.add(v);if(opt.key)loops.set(opt.key,v);
   adjust(v,opt);src.onended=()=>retire(v,false);src.start();return v;
  }catch(e){if(v)retire(v);console.warn('[sound] playback',e);return null}
 }
 function loop(key,name,opt){if(!ready()||muted)return;const v=loops.get(key);if((opt.gain??0)<.003){if(v)retire(v);return}if(v)adjust(v,opt);else play(name,{...opt,key})}
 function setMuted(value){muted=!!value;if(muted)stop();if(master)set(master.gain,muted?0:.72);status()}
 return {unlock,play,loop,stop,setMuted,get ready(){return !!ready()},get voiceCount(){return voices.size}};
}
export function surfaceFor(p){
 if(p.surface==='wood')return 'wood';
 if(p.location==='STAIRS')return 'tile';if(p.location==='BASEMENT'||p.x>90)return 'tile';
 if(p.x<8||p.x>32||p.z<6||p.z>24)return 'earth';
 if(p.x>=22&&p.x<=28&&p.z>=9&&p.z<=12)return 'metal';
 return 'tile';
}
// Snapshot-derived one-shot cues: no repeated effects when the same snapshot arrives.
export function snapshotCues(before,after){
 if(!before||before.room!==after.room)return [];
 const out=[],push=(name,source,volume=1,local=false)=>out.push({name,source,volume,local});
 const prior=new Map(before.players.map(p=>[p.role,p]));
 const groundBefore=new Set(before.items.map(i=>i.type)),groundAfter=new Set(after.items.map(i=>i.type));
 for(const p of after.players){const old=prior.get(p.role);if(!old)continue;
  if(p.state==='CARRIED'&&old.state!=='CARRIED')push('grab',p);
  if(p.state==='COCOONED'&&old.state!=='COCOONED')push('wire',p);
  if(old.state==='COCOONED'&&p.state==='FREE')push('rescue',p);
  if(p.rescuing&&!old.rescuing&&p.state==='FREE')push('wire',p,.6);
  if(p.recorderCooldown>old.recorderCooldown+1)push('recorder',p);
  if(p.inventory.some(i=>!old.inventory.includes(i)&&groundBefore.has(i)))push('pickup',p,.65);
  for(const type of old.inventory)if(!p.inventory.includes(type)&&groundAfter.has(type)&&!groundBefore.has(type)){const item=after.items.find(i=>i.type===type);push('drop',item,.8)}
 }
 for(const w of after.windows){const old=before.windows.find(v=>v.id===w.id);if(old&&w.hp!==old.hp)push(w.hp>old.hp?'hammer':'break',w)}
 if(after.ritual.slots.length>before.ritual.slots.length)push('place',{x:108,z:11,location:'BASEMENT'});
 if(after.monster.state!=='DESPAWNED'){
  if(after.monster.reactionId>(before.monster.reactionId??0))push('growl',after.monster);
  if(after.monster.state==='HUNT'&&before.monster.state!=='HUNT')push('hunt',after.monster,.82);
 }
 if(after.status!==before.status&&['VICTORY','DEFEAT'].includes(after.status))push(after.status==='VICTORY'?'victory':'defeat',null,1,true);
 return out;
}
export function createSoundDirector(audio,spatial){
 let prior=null,queue=[],steps=new Map(),nextAmbient=0,nextHeart=0,nextBreath=0,nextMonsterBreath=0;
 const add=(name,source,volume=1,local=false)=>queue.push({name,source,volume,local});
 function ingest(s){
  if(prior&&prior.room!==s.room){steps.clear();queue=[];prior=null}
  if(prior){
   queue.push(...snapshotCues(prior,s));
   for(const p of [...s.players,s.monster]){
    const monster=p===s.monster, key=monster?'monster':p.role, old=monster?prior.monster:prior.players.find(q=>q.role===p.role);
    if(!old||p.location!==old.location||p.state==='CARRIED'||p.state==='COCOONED'||p.state==='DESPAWNED'){steps.delete(key);continue}
    const d=p.location==='STAIRS'?Math.abs((p.stairsProgress??0)-(old.stairsProgress??0))*5.64:Math.hypot(p.x-old.x,p.z-old.z);
    if(d>1.1){steps.delete(key);continue}
    let moved=(steps.get(key)||0)+d;const stride=monster?.85:p.crouching?.65:.72;
    if(moved>=stride){moved%=stride;const surface=surfaceFor(p);add(monster?'monsterStep':surface,p,monster?.9:p.crouching?.25:.58);if(!monster&&surface==='metal'&&p.location!=='STAIRS')add('creak',p,.36)}
    steps.set(key,moved);
   }
  }
  prior=s;queue=queue.slice(-32);
 }
 function update(s,local,now){
  if(!audio.ready){queue=[];return}
  const terminal=['VICTORY','DEFEAT'].includes(s.status);
  for(const cue of queue){if(terminal&&!cue.local)continue;const opt=cue.local?{gain:cue.volume}:spatial(cue.source,cue.volume);audio.play(cue.name,opt)}
  queue=[];
  const basement=local.location==='BASEMENT'||local.x>90,inside=local.x>=8&&local.x<=32&&local.z>=6&&local.z<=24,exterior=!basement&&!inside;
  const mon=s.monster,monsterOpt=spatial(mon,.28),threat=mon.state==='DESPAWNED'?0:clamp(monsterOpt.gain*3.5);
  const closeThreat=mon.state==='HUNT'&&threat>.42;
  const running=!!local.running;
  // Silence is the default indoors. No permanent noise beds or breathing loops.
  audio.loop('hum','hum',{gain:!terminal&&exterior?.055:0,basement});
  if(!terminal&&running&&local.state==='FREE'&&now>=nextBreath){
   audio.play('breath',{gain:.09,basement});nextBreath=now+4600;
  }
  if(!terminal&&closeThreat&&now>=nextMonsterBreath){
   audio.play('monsterBreath',{...monsterOpt,gain:monsterOpt.gain*.6});nextMonsterBreath=now+5500;
  }
  const ritual=s.ritual.state==='ACTIVE'&&!terminal;
  const ritualOpt=spatial({x:108,z:11,location:'BASEMENT'},.55);
  audio.loop('chant','chant',{...ritualOpt,gain:ritual?ritualOpt.gain:0});
  audio.loop('ritual','ritual',{...ritualOpt,gain:ritual?ritualOpt.gain*(.4+.6*clamp(s.ritual.progress/(s.ritual.duration||10))):0});
  if(!terminal&&closeThreat&&now>=nextHeart){audio.play('heart',{gain:.12+threat*.18,basement});nextHeart=now+1150-threat*450}
  if(!nextAmbient)nextAmbient=now+12000;
  if(!terminal&&now>=nextAmbient){const name=basement?'drip':exterior?'wind':'creak';audio.play(name,{gain:basement?.065:.045,pan:(Math.random()-.5)*1.4,basement});nextAmbient=now+18000+Math.random()*17000}
 }
 return {ingest,update,reset(){prior=null;steps.clear();queue=[];nextAmbient=nextHeart=nextBreath=nextMonsterBreath=0}};
}

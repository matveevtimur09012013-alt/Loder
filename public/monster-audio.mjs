// Original synthesized creature call: ragged inhalation, guttural double growl and dry rasp.
// Created once after a user gesture. No downloads, recordings, or continuous audio loops.
export function reactionSamples(rate=22050){
 const n=Math.floor(rate*1.35),out=new Float32Array(n);
 let seed=913,phase=0,slow=0,fast=0;
 for(let i=0;i<n;i++){
  const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/4294967296*2-1;
  slow+=.045*(noise-slow);fast+=.29*(noise-fast);
  const attack=Math.min(1,t/.08),tail=Math.max(0,1-t/1.35)**1.5;
  const pulse=Math.exp(-(((t-.38)/.24)**2))+.7*Math.exp(-(((t-.84)/.28)**2));
  const hz=66+30*Math.exp(-(((t-.46)/.25)**2))+13*Math.sin(t*33)+slow*55;
  phase+=Math.PI*2*hz/rate;
  const voice=Math.sin(phase)*.45+Math.sin(phase*2.013)*.22+Math.sin(phase*3.07)*.12;
  const rasp=(fast-slow)*.76+slow*.27;
  const formant=Math.sin(phase*7.02)*.09+Math.sin(phase*11.1)*.045;
  out[i]=Math.tanh((voice+formant)*pulse*1.55+rasp*(.4+pulse))*attack*tail*.68;
 }
 return out;
}
export function createReactionTracker(){
 let last=null;
 return id=>{if(!Number.isSafeInteger(id)||id<0)return false;const fresh=last!==null&&id>last;last=id;return fresh};
}
// Use stereo positioning with explicit distance gain instead of relying on HRTF.
export function createMonsterAudio(Context=globalThis.AudioContext||globalThis.webkitAudioContext,report=()=>{}){
 let ctx=null,buffer=null,source=null,volume=null,pan=null,muted=false,opening=null;
 let spatialGain=1,spatialPan=0;
 const ready=()=>ctx?.state==='running'&&!!buffer&&!!volume;
 const status=()=>report(muted?'muted':ready()?'ready':Context?'blocked':'unsupported');
 function stop(){if(source){const previous=source;source=null;try{previous.stop()}catch{}try{previous.disconnect()}catch{}}}
 function applySpatial(){
  if(!volume)return;
  volume.gain.value=muted?0:spatialGain;
  if(pan)pan.pan.value=spatialPan;
 }
 function unlock(){
  if(muted||!Context){status();return Promise.resolve(false)}
  if(ready()){status();return Promise.resolve(true)}
  if(opening)return opening;
  // Call resume synchronously from the input gesture, before waiting on anything.
  try{
   if(!ctx||ctx.state==='closed'||!buffer||!volume){
    if(ctx&&ctx.state!=='closed')void ctx.close().catch(()=>{});
    ctx=new Context();const samples=reactionSamples(ctx.sampleRate);
    buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.copyToChannel(samples,0);
    volume=ctx.createGain();pan=null;
    if(typeof ctx.createStereoPanner==='function'){
     try{pan=ctx.createStereoPanner();volume.connect(pan);pan.connect(ctx.destination)}
     catch{volume.disconnect();pan=null;volume.connect(ctx.destination)}
    }else volume.connect(ctx.destination);
    ctx.onstatechange=status;applySpatial();
   }
   const resumed=ctx.state==='running'?Promise.resolve():ctx.resume();
   opening=Promise.resolve(resumed).then(()=>{status();return ready()},error=>{console.warn('[audio] resume failed',error);status();return false}).finally(()=>{opening=null});
   return opening;
  }catch(error){console.warn('[audio] initialization failed',error);buffer=null;volume=null;status();return Promise.resolve(false)}
 }
 function position(x,y,z,otherFloor=false){
  if(![x,y,z].every(Number.isFinite))return;
  const distance=Math.hypot(x,y,z);
  spatialGain=(otherFloor?.32:1)*Math.max(.12,1/(1+Math.max(0,distance-2)*.13));
  spatialPan=Math.max(-.88,Math.min(.88,x/Math.max(2,Math.hypot(x,z))));
  applySpatial();
 }
 function play(centered=false){
  if(muted||!ready())return false;
  stop();
  try{
   const next=ctx.createBufferSource();next.buffer=buffer;next.connect(volume);source=next;
   if(centered){volume.gain.value=.85;if(pan)pan.pan.value=0}else applySpatial();
   next.onended=()=>{if(source===next)source=null;next.disconnect()};next.start();return true;
  }catch(error){console.warn('[audio] playback failed',error);stop();return false}
 }
 return {unlock,play,position,stop,setMuted(value){muted=!!value;if(muted)stop();applySpatial();status()},get ready(){return !!ready()},get active(){return !!source}};
}

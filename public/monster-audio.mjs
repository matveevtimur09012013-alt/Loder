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
export function createMonsterAudio(){
 const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
 let ctx=null,buffer=null,source=null,panner=null,volume=null,muted=false;
 async function unlock(){
  if(!Context)return false;
  try{
   if(!ctx){
    ctx=new Context();const samples=reactionSamples(ctx.sampleRate);
    buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.copyToChannel(samples,0);
    panner=ctx.createPanner();panner.panningModel='HRTF';panner.distanceModel='inverse';panner.refDistance=2.4;panner.maxDistance=30;panner.rolloffFactor=1.15;
    volume=ctx.createGain();volume.gain.value=muted?0:.7;panner.connect(volume).connect(ctx.destination);
   }
   if(ctx.state==='suspended')await ctx.resume();
   return ctx.state==='running';
  }catch{return false}
 }
 function stop(){if(source){try{source.stop()}catch{}source=null}}
 function position(x,y,z,otherFloor=false){
  if(!ctx||!panner)return;
  panner.positionX.value=x;panner.positionY.value=y;panner.positionZ.value=z;
  volume.gain.value=muted?0:otherFloor?.12:.7;
 }
 function play(){
  if(muted||ctx?.state!=='running'||!buffer)return;
  stop();const next=ctx.createBufferSource();next.buffer=buffer;next.connect(panner);source=next;
  next.onended=()=>{if(source===next)source=null;next.disconnect()};next.start();
 }
 return {unlock,play,position,stop,setMuted(value){muted=!!value;if(muted)stop();if(volume)volume.gain.value=muted?0:.7},get active(){return !!source}};
}

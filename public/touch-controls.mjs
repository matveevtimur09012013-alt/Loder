// Touch input translates to the existing authoritative WebSocket input contract.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function prefersTouch(options,media=globalThis.matchMedia?.bind(globalThis)){
 const explicit=options.get('controls');
 if(explicit==='touch')return true;
 if(explicit==='desktop'||options.get('benchmark')==='1')return false;
 return !!media?.('(pointer: coarse)')?.matches;
}
export function joystickVector(dx,dy,radius){
 const r=Math.max(1,radius),length=Math.hypot(dx,dy),scale=length>r?r/length:1;
 return {x:dx*scale/r,y:dy*scale/r};
}
export function touchLook(yaw,pitch,dx,dy){
 if(![yaw,pitch,dx,dy].every(Number.isFinite))return {yaw,pitch};
 const y=yaw-clamp(dx,-160,160)*.004;
 return {yaw:Math.atan2(Math.sin(y),Math.cos(y)),pitch:clamp(pitch-clamp(dy,-160,160)*.004,-1.35,1.35)};
}
export function mobileRenderScale(width,height,profile='low'){
 const cap=profile==='high'?1150000:profile==='medium'?750000:420000;
 return Math.min(profile==='high'?1:profile==='medium'?.9:.8,Math.sqrt(cap/Math.max(1,width*height)));
}
export function createTouchInput(){
 let axis={x:0,y:0},held=new Map(),pulses=new Map();
 const actions=new Set(['run','crouch','e','q','tool']);
 return {
  move(x,y){axis={x:clamp(x,-1,1),y:clamp(y,-1,1)}},
  press(action,id,now){if(!actions.has(action)||held.has(id))return false;held.set(id,action);
   if(['e','q','tool'].includes(action))pulses.set(action,now+160);return true},
  release(id){held.delete(id)},
  cancel(id){const action=held.get(id);held.delete(id);if(action&&!Array.from(held.values()).includes(action))pulses.delete(action)},
  snapshot(now){
   const s={w:axis.y<-.24,s:axis.y>.24,a:axis.x<-.24,d:axis.x>.24};
   for(const action of held.values())s[action]=true;
   for(const [action,until] of pulses){if(now<until)s[action]=true;else pulses.delete(action)}
   return s;
  },
  clear(){axis={x:0,y:0};held.clear();pulses.clear()}
 };
}
export function bindTouchControls({root,canvas,input,active,onLook,onChange=()=>{},clock=()=>performance.now()}){
 const stick=root.querySelector('#touch-stick'),knob=root.querySelector('#touch-knob');
 let moveId=null,lookId=null,lastX=0,lastY=0;
 const owned=new Map();
 const capture=(node,e)=>{try{node.setPointerCapture(e.pointerId)}catch{}};
 function resetStick(){moveId=null;input.move(0,0);knob.style.transform='translate(-50%,-50%)'}
 function move(e){
  const r=stick.getBoundingClientRect(),radius=Math.max(12,r.width*.34);
  const v=joystickVector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,radius);
  input.move(v.x,v.y);knob.style.transform='translate(calc(-50% + '+(v.x*radius)+'px),calc(-50% + '+(v.y*radius)+'px))';
 }
 stick.addEventListener('pointerdown',e=>{
  if(!active()||moveId!==null||e.button!==0)return;e.preventDefault();moveId=e.pointerId;capture(stick,e);move(e);onChange();
 });
 stick.addEventListener('pointermove',e=>{if(e.pointerId===moveId){e.preventDefault();move(e)}});
 const endMove=e=>{if(e.pointerId===moveId){resetStick();onChange()}};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,endMove);
 canvas.addEventListener('pointerdown',e=>{
  if(!active()||lookId!==null||e.button!==0)return;
  e.preventDefault();lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;capture(canvas,e);
 });
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==lookId)return;e.preventDefault();
  const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
  if(active())onLook(dx,dy);
 });
 const endLook=e=>{if(e.pointerId===lookId)lookId=null};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,endLook);
 for(const button of root.querySelectorAll('[data-touch-action]')){
  button.addEventListener('pointerdown',e=>{
   if(!active()||e.button!==0)return;e.preventDefault();
   if(input.press(button.dataset.touchAction,e.pointerId,clock())){owned.set(e.pointerId,button);button.classList.add('pressed');capture(button,e);onChange()}
  });
  const end=e=>{
   if(owned.get(e.pointerId)!==button)return;owned.delete(e.pointerId);
   if(e.type==='pointercancel'||e.type==='lostpointercapture')input.cancel(e.pointerId);else input.release(e.pointerId);
   if(!Array.from(owned.values()).includes(button))button.classList.remove('pressed');onChange();
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,end);
  button.addEventListener('contextmenu',e=>e.preventDefault());
 }
 return {clear(){input.clear();resetStick();lookId=null;for(const button of owned.values())button.classList.remove('pressed');owned.clear()}};
}

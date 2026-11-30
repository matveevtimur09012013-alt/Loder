// Pointer Lock can emit a synthetic cursor-warp delta when acquiring/reacquiring focus.
// Keep mouse look local, and ignore discontinuities rather than turning the camera.
export const MAX_MOUSE_DELTA=256;
export function createMouseLook({sensitivity=.0022,maxDelta=MAX_MOUSE_DELTA}={}){
 let active=false,discardNext=false;
 return {
  setActive(value){
   const next=Boolean(value);
   if(next!==active){active=next;discardNext=next}
  },
  update(yaw,pitch,dx,dy){
   if(!active||!Number.isFinite(dx)||!Number.isFinite(dy))return null;
   if(discardNext){discardNext=false;return null}
   if(Math.hypot(dx,dy)>maxDelta)return null;
   if(dx===0&&dy===0)return null;
   const nextYaw=yaw-dx*sensitivity;
   return {yaw:Math.atan2(Math.sin(nextYaw),Math.cos(nextYaw)),pitch:Math.max(-1.35,Math.min(1.35,pitch-dy*sensitivity))};
  }
 };
}

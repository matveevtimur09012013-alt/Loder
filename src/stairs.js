'use strict';

const GROUND='GROUND', STAIRS='STAIRS', BASEMENT='BASEMENT';
const GROUND_ENTRY=Object.freeze({x:29,z:7}), BASEMENT_ENTRY=Object.freeze({x:109,z:7});
const STAIR_LENGTH=5, STAIR_HALF_WIDTH=.92;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

function locationFor(entity){if(entity.location===STAIRS)return STAIRS;return entity.x>90?BASEMENT:GROUND}
function stairZ(entity,z=entity.stairsZ??entity.z){
 const radius=Number.isFinite(entity.colliderRadius)?entity.colliderRadius:.32;
 const span=Math.max(0,STAIR_HALF_WIDTH-radius);
 return clamp(Number.isFinite(z)?z:7,7-span,7+span);
}
function beginTransition(entity,direction=1){
 if(locationFor(entity)===STAIRS)return false;
 const from=locationFor(entity),entry=from===GROUND?GROUND_ENTRY:BASEMENT_ENTRY;
 entity.location=STAIRS;entity.stairsFrom=from;entity.stairsProgress=direction>0?0:1;
 entity.stairsZ=stairZ(entity);entity.x=entry.x;entity.z=entity.stairsZ;
 return true;
}
// Longitudinal and lateral inputs are physical movement components, not forced playback.
function advanceTransition(entity,direction,speed,dt,lateral=0){
 if(locationFor(entity)!==STAIRS)return false;
 const travel=Math.max(0,speed*dt),along=clamp(direction,-1,1);
 entity.stairsZ=stairZ(entity,(entity.stairsZ??entity.z)+clamp(lateral,-1,1)*travel);entity.z=entity.stairsZ;
 if(!along)return false;
 entity.stairsProgress=clamp(entity.stairsProgress+along*travel/STAIR_LENGTH,0,1);
 if(entity.stairsProgress===0||entity.stairsProgress===1){
  const destination=entity.stairsProgress===1?BASEMENT:GROUND;
  const entry=destination===BASEMENT?BASEMENT_ENTRY:GROUND_ENTRY;
  entity.location=destination;entity.x=entry.x;entity.z=entity.stairsZ;
  entity.stairsProgress=null;entity.stairsZ=null;entity.stairsFrom=null;entity.transitionCooldown=.25;
  return true;
 }
 return false;
}
function publicLocation(entity){
 const location=locationFor(entity);
 return {location,stairsProgress:location===STAIRS?entity.stairsProgress:null,stairsZ:location===STAIRS?entity.stairsZ:null};
}
module.exports={GROUND,STAIRS,BASEMENT,GROUND_ENTRY,BASEMENT_ENTRY,STAIR_LENGTH,STAIR_HALF_WIDTH,locationFor,beginTransition,advanceTransition,publicLocation};

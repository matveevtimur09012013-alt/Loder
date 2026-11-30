// Direction-space clouds: no equirectangular UVs, no stretching at the zenith.
// One small, shared 3D noise texture and two animated density fields.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const VORTEX_AXIS=Object.freeze([.36,.79,-.4962862078].map(v=>v/Math.hypot(.36,.79,-.4962862078)));
export const VORTEX_RADIUS=.205;
export const SKY_PROFILES=Object.freeze({low:3,medium:4,high:5});
export function vortexInfluence(radius){return 1-smooth(.035,VORTEX_RADIUS,radius)}
export function generateCloudNoise(size=32){
 if(!Number.isInteger(size)||size<4||size>64||(size&(size-1)))throw Error('Cloud noise size must be a power of two between 4 and 64');
 const data=new Uint8Array(size**3);let state=913117;
 for(let i=0;i<data.length;i++){state^=state<<13;state^=state>>>17;state^=state<<5;data[i]=state>>>24}
 return data;
}
export const SKY_VERTEX=`
out vec3 vDirection;
void main(){
 vDirection=position;
 vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.0);
 // Infinite distance, but still depth-tested behind roofs, trees and walls.
 gl_Position=clip.xyww;
}
`;
export const SKY_FRAGMENT=`
precision highp float;
precision highp sampler3D;
uniform sampler3D uNoise;
uniform float uTime;
uniform vec3 uAxis;
in vec3 vDirection;
out vec4 skyFragment;
float n3(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.0-2.0*f);
 return texture(uNoise,(i+f+0.5)/32.0).r;
}
// Rotate the lattice between octaves to suppress grid-like features.
const mat3 turn=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p){
 float v=0.0,w=.54;
 for(int i=0;i<CLOUD_OCTAVES;i++){
  v+=w*n3(p);p=turn*p*2.03+vec3(7.1,11.7,3.8);w*=.47;
 }
 return v/(.54*(1.0-pow(.47,float(CLOUD_OCTAVES)))/(1.0-.47));
}
float density(vec3 p){
 float warp=n3(p*.47+vec3(4.3,18.1,9.2))-.5;
 return smoothstep(.35,.71,fbm(p+vec3(warp,-warp*.65,warp*.8)*1.9));
}
void main(){
 vec3 d=normalize(vDirection);
 float elevation=d.y;
 float horizon=1.0-smoothstep(.025,.42,elevation);
 vec3 base=mix(vec3(.045,.033,.075),vec3(.115,.083,.145),horizon);
 // Local angular warp around a distant axis. Outside the radius, direction is unchanged.
 float radius=acos(clamp(dot(d,uAxis),-1.0,1.0));
 float vortex=1.0-smoothstep(.035,.205,radius);
 float localNoise=n3(d*42.0+vec3(9.0,2.0,18.0));
 float spin=vortex*(1.45+.22*(localNoise-.5));
 vec3 pdir=d*cos(spin)+cross(uAxis,d)*sin(spin)+uAxis*dot(uAxis,d)*(1.0-cos(spin));
 float t=uTime;
 // Broad distant storm banks, and smaller cloud masses travelling independently.
 vec3 farP=pdir*6.5+vec3(t*.008,3.0,-t*.003);
 vec3 nearP=pdir*13.0+vec3(-t*.016,9.0,t*.011);
 float farCloud=density(farP);
 float nearCloud=density(nearP);
 vec3 light=normalize(vec3(-.45,.60,-.40));
 // A density gradient approximates light scattered through cloud edges.
 float farLit=clamp(.48+(farCloud-density(farP+light*.55))*1.7,0.0,1.0);
 float nearLit=clamp(.45+(nearCloud-density(nearP+light*.42))*2.0,0.0,1.0);
 float filaments=n3(nearP*5.7+vec3(12.0,6.0,4.0));
 float eye=smoothstep(.014,.053,radius);
 float rimDistance=(radius-.083)/.043;
 float brokenRim=exp(-rimDistance*rimDistance)*vortex*eye;
 // The anomaly lights irregular cloud edges, not a perfect painted ring.
 float rim=brokenRim*smoothstep(.30,.78,farCloud*.48+nearCloud*.38+filaments*.14);
 vec3 farTint=mix(vec3(.09,.045,.135),vec3(.39,.21,.47),farLit);
 vec3 nearTint=mix(vec3(.055,.032,.095),vec3(.45,.24,.53),nearLit);
 float visibleSky=smoothstep(-.035,.23,elevation);
 vec3 color=mix(base,farTint,farCloud*.90*visibleSky);
 color=mix(color,nearTint,nearCloud*.76*visibleSky);
 color+=vec3(.32,.10,.39)*rim*1.7;
 color+=vec3(.10,.055,.14)*pow(farLit,3.0)*farCloud*(1.0-nearCloud)*visibleSky;
 color=mix(color,vec3(.045,.028,.075),(1.0-eye)*vortex*.90);
 color=mix(color,vec3(.095,.068,.12),horizon*.45);
 skyFragment=vec4(clamp(color,0.0,1.0),1.0);
}
`;
export function createOtherworldSky(THREE,profile='medium'){
 const noise=new THREE.Data3DTexture(generateCloudNoise(),32,32,32);
 noise.format=THREE.RedFormat;noise.type=THREE.UnsignedByteType;
 noise.minFilter=noise.magFilter=THREE.LinearFilter;
 noise.wrapS=noise.wrapT=noise.wrapR=THREE.RepeatWrapping;
 noise.unpackAlignment=1;noise.needsUpdate=true;noise.name='cloud-noise-volume';
 const material=new THREE.ShaderMaterial({
  glslVersion:THREE.GLSL3,defines:{CLOUD_OCTAVES:SKY_PROFILES[profile]||SKY_PROFILES.medium},
  uniforms:{uNoise:{value:noise},uTime:{value:0},uAxis:{value:new THREE.Vector3(...VORTEX_AXIS)}},
  vertexShader:SKY_VERTEX,fragmentShader:SKY_FRAGMENT,
  side:THREE.BackSide,depthWrite:false,depthTest:true,fog:false,toneMapped:false
 });
 const dome=new THREE.Mesh(new THREE.SphereGeometry(80,40,24),material);
 // Draw behind already-rendered opaque geometry; depth test rejects hidden sky pixels.
 dome.name='otherworld-sky';dome.renderOrder=1000;dome.frustumCulled=false;dome.castShadow=false;dome.receiveShadow=false;
 return dome;
}
export function updateOtherworldSky(dome,camera,seconds,location){
 dome.visible=location!=='BASEMENT';
 if(!dome.visible)return;
 dome.position.copy(camera.position);dome.material.uniforms.uTime.value=seconds;
}
export function skyBlend(x,z,location){
 if(location==='BASEMENT'||location==='STAIRS')return 0;
 return smooth(0,1.4,Math.max(8-x,x-32,6-z,z-24));
}

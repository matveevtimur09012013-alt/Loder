// Direction-space clouds: no equirectangular UVs, no stretching at the zenith.
// One small, shared 3D noise texture and two animated density fields.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const VORTEX_AXIS=Object.freeze([.36,.79,-.4962862078].map(v=>v/Math.hypot(.36,.79,-.4962862078)));
export const GOLDEN_RATIO=(1+Math.sqrt(5))/2;
export const GOLDEN_SPIRAL_B=Math.log(GOLDEN_RATIO)/(Math.PI/2);
// Geodesic distance from the tilted axis to the opposite horizon.
export const VORTEX_RADIUS=Math.acos(-Math.hypot(VORTEX_AXIS[0],VORTEX_AXIS[2]));
export const goldenSpiralRadius=(initial,angle)=>initial*Math.exp(GOLDEN_SPIRAL_B*angle);
// The dark throat is about 18 degrees across; the surrounding cloud wall
// is about 53 degrees across. All dimensions are angular, not world distances.
export const FUNNEL_SHAPE=Object.freeze({inner:.145,lip:.225,outer:.47});
export function funnelProfile(radius,irregularity=0){
 const r=Math.max(0,radius-clamp(irregularity,-.045,.045));
 const {inner,lip,outer}=FUNNEL_SHAPE;
 return {
  core:1-smooth(inner*.73,inner*1.15,r),
  wall:smooth(inner*.92,lip,r)*(1-smooth(lip+.055,outer,r)),
  lip:Math.exp(-(((r-lip)/.039)**2))
 };
}
export const SKY_PROFILES=Object.freeze({low:3,medium:4,high:5});
export function vortexInfluence(radius){return 1-.82*smooth(.12,VORTEX_RADIUS,radius)}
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
uniform float uGoldenB;
uniform vec3 uFunnelShape;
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
// Sparse, jittered stars in direction-space cube faces. Fade the face edges
// to avoid discontinuities; derivative-aware point sizes avoid pixel shimmer.
float starHash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec3 stars(vec3 d,float t){
 vec3 a=abs(d);vec2 uv;float face;
 if(a.x>=a.y&&a.x>=a.z){uv=d.yz/a.x;face=d.x>0.0?1.0:2.0;}
 else if(a.y>=a.z){uv=d.xz/a.y;face=d.y>0.0?3.0:4.0;}
 else{uv=d.xy/a.z;face=d.z>0.0?5.0:6.0;}
 vec2 grid=uv*100.0,cell=floor(grid),seed=cell+vec2(face*211.0,face*137.0);
 float h=starHash(seed);
 vec2 center=.22+.56*vec2(starHash(seed+17.3),starHash(seed+49.1));
 vec2 q=fract(grid)-center;
 float dist=length(q);
 float width=clamp(length(fwidth(grid))*.55,.025,.14);
 float size=mix(.035,.105,pow(starHash(seed+83.0),7.0));
 float point=(1.0-smoothstep(size,size+width,dist))*step(.91,h);
 float halo=(1.0-smoothstep(size,.22,dist))*step(.993,h)*.28;
 float edge=1.0-smoothstep(.96,1.0,max(abs(uv.x),abs(uv.y)));
 float twinkle=.91+.09*sin(t*.65+starHash(seed+5.3)*6.2831853);
 return mix(vec3(.70,.78,1.0),vec3(1.0,.78,.95),starHash(seed+9.2))*(point*.82+halo)*edge*twinkle;
}
void main(){
 vec3 d=normalize(vDirection);
 float elevation=d.y;
 float horizon=1.0-smoothstep(.025,.42,elevation);
 vec3 base=mix(vec3(.070,.043,.115),vec3(.15,.105,.19),horizon);
 // Golden logarithmic spiral: r grows by phi every quarter-turn.
 // Use angular distance on the sphere for the outer golden spiral.
 // The throat and inner cloud wall have independent density and light profiles.
 float radius=acos(clamp(dot(d,uAxis),-1.0,1.0));
 vec3 tangent=normalize(cross(vec3(0.0,1.0,0.0),uAxis));
 vec3 bitangent=cross(uAxis,tangent);
 vec2 plane=vec2(dot(d,tangent),dot(d,bitangent));
 float theta=atan(plane.y,plane.x+1e-6);
 float spiralPhase=theta-log(max(radius,.018)/.085)/uGoldenB+uTime*.012;
 float localNoise=n3(d*24.0+vec3(9.0,2.0,18.0));
 float turbulence=n3(d*8.0+vec3(3.0,12.0,5.0));
 float wave=cos(spiralPhase+(turbulence-.5)*.75+(localNoise-.5)*.22);
 float arm=smoothstep(-.28,.93,wave);
 float companionArm=smoothstep(.12,.97,-wave)*.28;
 float vortex=1.0-.82*smoothstep(.12,2.23,radius);
 float spin=(.20+.35*vortex)*sin(radius*1.4)*smoothstep(.04,.24,radius)+.72*(1.0-smoothstep(.18,.72,radius))*smoothstep(.07,.21,radius);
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
 float visibleSky=smoothstep(-.035,.23,elevation);
 float mass=farCloud*.48+nearCloud*.38+filaments*.14;
 // The wide throat has uneven edges; the reference is a cloud-lined tunnel,
 // not a tiny black dot or a geometrically perfect luminous ring.
 float inner=uFunnelShape.x,lipRadius=uFunnelShape.y,outer=uFunnelShape.z;
 float irregularity=(turbulence-.5)*.045+(localNoise-.5)*.022;
 float r=max(0.0,radius-irregularity);
 float core=1.0-smoothstep(inner*.73,inner*1.15,r);
 float wall=smoothstep(inner*.92,lipRadius,r)*(1.0-smoothstep(lipRadius+.055,outer,r));
 float q=(r-lipRadius)/.039;
 float lip=exp(-q*q);
 float focus=1.0-smoothstep(outer,.91,radius);
 // Quiet outer sky, with a broad golden spiral of illuminated cloud masses.
 float spiralGlow=(arm+companionArm)*(.35+.65*vortex)*visibleSky*(1.0-core);
 float outerGain=.64+.36*focus;
 vec3 farTint=mix(vec3(.065,.037,.12),vec3(.40,.17,.53),farLit);
 vec3 nearTint=mix(vec3(.055,.026,.105),vec3(.50,.23,.64),nearLit);
 float transmittance=(1.0-farCloud*.89)*(1.0-nearCloud*.92);
 vec3 starLight=stars(d,t)*visibleSky*transmittance;
 vec3 color=mix(base,farTint,farCloud*.90*visibleSky*outerGain);
 color=mix(color,nearTint,nearCloud*.76*visibleSky*outerGain);
 color+=starLight*(1.0-core*.85);
 float edgeLight=pow(farLit,2.0)*farCloud*(1.0-nearCloud)+pow(nearLit,3.0)*nearCloud*.62;
 color+=vec3(.22,.075,.32)*edgeLight*visibleSky*outerGain;
 color+=vec3(.32,.09,.43)*spiralGlow*smoothstep(.26,.80,mass)*.55;
 // Continuous, textured wall around the opening. Sampling noise along the
 // circular arc and across its depth gives turbulent, billowing cloud banks.
 vec3 azimuth=normalize(tangent*cos(theta)+bitangent*sin(theta));
 float bend=theta-1.8*log(max(radius,.06)/lipRadius);
 vec3 swept=tangent*cos(bend)+bitangent*sin(bend);
 vec3 wallP=swept*7.0+uAxis*(r*24.0)+vec3(8.1,t*.013,4.2);
 float wallField=fbm(wallP);
 float wallFine=n3(wallP*2.8+vec3(6.0,1.0,13.0));
 float wallShade=clamp(.36+(wallField-fbm(wallP+normalize(azimuth*.4+uAxis)*.48))*2.5,0.0,1.0);
 float billows=smoothstep(.22,.75,wallField*.82+wallFine*.18);
 float wallDensity=wall*(.64+.36*billows)*visibleSky;
 vec3 wallColor=mix(vec3(.105,.038,.20),vec3(.52,.19,.72),wallShade);
 // Deeper layers inside the throat receive less light than the exposed lip.
 float depthShade=mix(.40,1.0,smoothstep(inner*.8,lipRadius+.07,r));
 wallColor*=depthShade;
 color=mix(color,wallColor,wallDensity*.94);
 float illuminatedLip=lip*(.46+.54*billows)*visibleSky;
 float scallops=smoothstep(.26,.72,wallField+wallFine*.12);
 color+=vec3(.55,.23,.71)*illuminatedLip*(.60+.40*scallops);
 color+=vec3(.27,.10,.40)*wall*pow(wallShade,2.0)*billows*visibleSky;
 // Broad occluded interior with a soft falloff into violet-black depth.
 vec3 abyss=mix(vec3(.009,.005,.018),vec3(.045,.016,.076),smoothstep(0.0,inner,r));
 color=mix(color,abyss,core*.98);
 color=mix(color,vec3(.12,.08,.17),horizon*.38);
 // Soft highlight shoulder preserves texture in luminous regions.
 color=color/(1.0+max(vec3(0.0),color-vec3(.68))*.7);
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
  uniforms:{uNoise:{value:noise},uTime:{value:0},uAxis:{value:new THREE.Vector3(...VORTEX_AXIS)},uGoldenB:{value:GOLDEN_SPIRAL_B},uFunnelShape:{value:new THREE.Vector3(FUNNEL_SHAPE.inner,FUNNEL_SHAPE.lip,FUNNEL_SHAPE.outer)}},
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

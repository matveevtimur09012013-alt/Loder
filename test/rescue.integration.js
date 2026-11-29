const WebSocket = require('ws');
const base = process.env.GAME_WS || 'ws://127.0.0.1:3000/ws';
function open(url) {
  const ws = new WebSocket(url), queue = [], waiters = [];
  ws.on('message', raw => {
    const value = JSON.parse(raw);
    const i = waiters.findIndex(w => w.type === value.type);
    if (i >= 0) waiters.splice(i, 1)[0].resolve(value); else queue.push(value);
  });
  return {ws,ready:new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)}),next(type,timeout=4000){const i=queue.findIndex(v=>v.type===type);if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);return new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(new Error(`timeout waiting ${type}`)),timeout);waiters.push({type,resolve:v=>{clearTimeout(t);resolve(v)}})})}};
}
(async()=>{
 const rescuer=open(`${base}?mode=coop`);await rescuer.ready;const a=await rescuer.next('welcome');const trapped=open(`${base}?mode=coop&room=${a.room}`);await trapped.ready;const b=await trapped.next('welcome');
 let state;for(let i=0;i<5;i++){rescuer.ws.send(JSON.stringify({type:'input',input:{}}));trapped.ws.send(JSON.stringify({type:'input',input:{}}));state=await rescuer.next('state')}
 const victim=state.state.players.find(p=>p.id===b.id),rescuerPlayer=state.state.players.find(p=>p.id===a.id),cocoon=victim.x<108?{x:102,z:14}:{x:114,z:14},interaction={x:cocoon.x<108?103.05:113.05,z:14};
 victim.state='COCOONED';victim.x=cocoon.x;victim.z=cocoon.z;rescuerPlayer.x=interaction.x;rescuerPlayer.z=interaction.z;
 // Tick state is server-owned; move rescuer by input onto the service point from its initial pose.
 for(let i=0;i<30;i++){const current=state.state.players.find(p=>p.id===a.id);const dx=interaction.x-current.x,dz=interaction.z-current.z,angle=Math.atan2(-dx,-dz);rescuer.ws.send(JSON.stringify({type:'input',input:{yaw:angle,up:Math.hypot(dx,dz)>.4}}));trapped.ws.send(JSON.stringify({type:'input',input:{}}));state=await rescuer.next('state')}
 const current=state.state.players.find(p=>p.id===a.id);if(Math.hypot(current.x-interaction.x,current.z-interaction.z)>1.8)throw new Error(`rescuer could not reach interaction point: ${current.x},${current.z}`);
 let rescued;for(let i=0;i<70;i++){rescuer.ws.send(JSON.stringify({type:'input',input:{interact:true,yaw:0}}));trapped.ws.send(JSON.stringify({type:'input',input:{}}));state=await rescuer.next('state');rescued=state.state.players.find(p=>p.id===b.id);if(rescued.state==='FREE')break}
 if(rescued.state!=='FREE'||rescued.invulnerable<=0)throw new Error(`partner rescue failed: state=${rescued.state}, invulnerable=${rescued.invulnerable}`);
 rescuer.ws.close();trapped.ws.close();console.log('network cocoon rescue OK')
})().catch(e=>{console.error(e);process.exit(1)});

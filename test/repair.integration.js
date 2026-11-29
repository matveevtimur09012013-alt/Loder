const WebSocket = require('ws');
const base = process.env.GAME_WS || 'ws://127.0.0.1:3000/ws';
function connect(url) {
  const ws = new WebSocket(url), queue = [], waiters = [];
  ws.on('message', raw => {
    const value = JSON.parse(raw);
    const i = waiters.findIndex(w => w.type === value.type);
    if (i >= 0) waiters.splice(i, 1)[0].resolve(value); else queue.push(value);
  });
  return { ws, opened: new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)}), next(type, timeout=3000) {
    const i=queue.findIndex(v=>v.type===type);if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);
    return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error(`timeout: ${type}`)),timeout);waiters.push({type,resolve:v=>{clearTimeout(timer);resolve(v)}})});
  }};
}
(async()=>{
 const a=connect(`${base}?mode=coop`);await a.opened;const wa=await a.next('welcome');
 const b=connect(`${base}?mode=coop&room=${wa.room}`);await b.opened;await b.next('welcome');
 // Move sideways into the north-window opening, then walk up to it.
 let state;for(let i=0;i<6;i++){a.ws.send(JSON.stringify({type:'input',input:{yaw:0,right:true}}));b.ws.send(JSON.stringify({type:'input',input:{yaw:0}}));state=await a.next('state')}
 for(let i=0;i<100;i++){a.ws.send(JSON.stringify({type:'input',input:{yaw:0,up:true,run:true}}));b.ws.send(JSON.stringify({type:'input',input:{yaw:0}}));state=await a.next('state');const p=state.state.players.find(p=>p.id===wa.id);if(Math.hypot(p.x-13,p.z-6)<=1.5)break}
 const atWindow=state.state.players.find(p=>p.id===wa.id);if(Math.hypot(atWindow.x-13,atWindow.z-6)>1.5)throw new Error(`engineer failed to reach repair range at ${atWindow.x},${atWindow.z}`);
 for(let i=0;i<56;i++){a.ws.send(JSON.stringify({type:'input',input:{yaw:0,tool:true}}));b.ws.send(JSON.stringify({type:'input',input:{yaw:0}}));state=await a.next('state')}
 const hp=state.state.windows.find(w=>w.id==='north').hp;if(hp!==2)throw new Error(`engineer repair failed, north window HP=${hp}`);
 a.ws.close();b.ws.close();console.log('network engineer repair OK')
})().catch(e=>{console.error(e);process.exit(1)});

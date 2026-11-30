// Real WebSocket rescue integration against an in-process server. Set up the fixture
// in server-owned state, never by modifying a public snapshot on the client.
const test=require('node:test'),assert=require('node:assert/strict'),{once}=require('node:events');
const WebSocket=require('ws');
process.env.PORT='0';
const {server,rooms}=require('../server');
function connect(url){
 const ws=new WebSocket(url),queue=[],waiters=[];
 ws.on('message',raw=>{const message=JSON.parse(raw);const index=waiters.findIndex(w=>w.type===message.type);if(index>=0){const w=waiters.splice(index,1)[0];clearTimeout(w.timer);w.resolve(message)}else queue.push(message)});
 return {ws,opened:once(ws,'open'),next(type,timeout=4000){const index=queue.findIndex(m=>m.type===type);if(index>=0)return Promise.resolve(queue.splice(index,1)[0]);return new Promise((resolve,reject)=>{const waiter={type,resolve,timer:setTimeout(()=>{const i=waiters.indexOf(waiter);if(i>=0)waiters.splice(i,1);reject(new Error('Timed out waiting for '+type))},timeout)};waiters.push(waiter)})},send(input){ws.send(JSON.stringify({type:'input',input}))}};
}
test('network rescue works at both cocoons and exposes progress and paused countdown',{timeout:18000},async()=>{
 const clients=[];
 try{
  if(!server.listening)await once(server,'listening');
  const base='ws://127.0.0.1:'+server.address().port+'/ws';
  const rescuer=connect(base+'?mode=coop');clients.push(rescuer);await rescuer.opened;const a=await rescuer.next('welcome');
  const victim=connect(base+'?mode=coop&room='+a.room);clients.push(victim);await victim.opened;const b=await victim.next('welcome');
  const game=rooms.get(a.room).game,helper=game.players.find(p=>p.id===a.id),trapped=game.players.find(p=>p.id===b.id);
  game.monster.state='DESPAWNED';
  for(const x of [102,114]){
   rescuer.send({});victim.send({});helper.input={};helper.prevInteract=false;helper.rescue=0;helper.rescueRole=null;
   helper.x=x;helper.z=12.85;helper.location='BASEMENT';trapped.x=x;trapped.z=14;trapped.location='BASEMENT';trapped.state='COCOONED';trapped.cocoonSide=x===102?'left':'right';trapped.cocoonTimer=40;
   let sawAvailable=false,sawProgress=false,lastTimer=null,paused=false,freed=false;
   for(let i=0;i<100;i++){
    rescuer.send({interact:true});victim.send({});
    const {state}=await rescuer.next('state'),p=state.players.find(p=>p.id===a.id),q=state.players.find(p=>p.id===b.id);
    if(q.state==='COCOONED'&&q.x===x){sawAvailable||=p.rescueAvailable;sawProgress||=q.receivedRescueProgress>0;if(q.rescuing&&lastTimer!==null&&q.cocoonTimer===lastTimer)paused=true;lastTimer=q.cocoonTimer}
    if(sawProgress&&q.state==='FREE'){assert.ok(q.invulnerable>0);freed=true;break}
   }
   assert.ok(sawAvailable&&sawProgress&&paused&&freed,'rescue failed at cage '+x);
  }
 }finally{
  for(const c of clients)c.ws.terminate();
  for(const room of rooms.values())clearInterval(room.timer);
  await new Promise(resolve=>server.close(resolve));
 }
});

const test=require('node:test');
const assert=require('node:assert/strict');
const {createGame,applyInput,tick,detachHuman,publicState}=require('../src/game');

test('full companion inventory is deposited even while other items remain',()=>{
 const g=createGame('BOT001','solo');applyInput(g,'human','engineer',{});
 g.monster.state='DESPAWNED';const bot=g.players[1],item=g.items[0];
 item.state='carried';bot.inventory=[item];bot.x=108;bot.z=11;bot.location='BASEMENT';
 tick(g,.05);assert.equal(item.state,'placed');assert.equal(bot.inventory.length,0);
 assert.ok(g.ritual.slots.includes(item.type));assert.ok(g.items.some(i=>i.state==='ground'));
});
test('disconnected human releases their role to a bot and a new human can take it',()=>{
 const g=createGame('JOIN01','coop');applyInput(g,'a','engineer',{up:true});applyInput(g,'b','scout',{});
 assert.equal(detachHuman(g,'a'),true);assert.equal(g.players[0].bot,true);
 assert.equal(g.players[0].id,null);assert.deepEqual(g.players[0].input,{});
 applyInput(g,'c','engineer',{});assert.equal(g.players[0].id,'c');assert.equal(g.players[0].bot,false);
 assert.equal(publicState(g,2).players.filter(p=>p.id).length,2);
});
test('ritual freezes when either partner is captured and resumes rollback after rescue',()=>{
 const g=createGame('RIT001','coop');applyInput(g,'a','engineer',{});applyInput(g,'b','scout',{});
 g.monster.state='DESPAWNED';g.ritual.slots=['doll','mirror','book','candle'];g.ritual.progress=20;g.ritual.state='ACTIVE';
 const p=g.players[1];p.state='COCOONED';p.x=102;p.z=14;p.location='BASEMENT';
 tick(g,.05);assert.equal(g.ritual.state,'FROZEN_EMERGENCY');assert.equal(g.ritual.progress,20);
 tick(g,.05);assert.ok(g.ritual.crisis<15);p.state='FREE';tick(g,.05);
 assert.equal(g.ritual.state,'PAUSED_ROLLBACK');assert.ok(g.ritual.progress<20);
});
test('a despawned monster stays despawned during simulation',()=>{
 const g=createGame('MON001','solo');applyInput(g,'a','engineer',{});g.monster.state='DESPAWNED';
 for(let i=0;i<10;i++)tick(g,.05);assert.equal(g.monster.state,'DESPAWNED');
});

test('companion collects a reachable item without getting stuck with a full inventory',()=>{
 const g=createGame('BOT002','solo');applyInput(g,'human','engineer',{});
 g.monster.state='DESPAWNED';const bot=g.players[1];
 g.items.forEach((item,i)=>{item.state=i===0?'ground':'placed';if(i===0){item.x=15;item.z=12;item.y=.98}});
 for(let i=0;i<180;i++)tick(g,.05);
 assert.ok(g.items[0].state!=='ground','companion must collect reachable item');
});

test('companion can carry all four items through both stair directions and finish the ritual',()=>{
 const g=createGame('BOT003','solo');applyInput(g,'human','engineer',{});g.monster.state='DESPAWNED';
 const locations=[[11,9],[15,12],[21,18],[29,20]];g.items.forEach((item,i)=>{[item.x,item.z]=locations[i]});
 for(let i=0;i<4400&&g.status!=='VICTORY';i++)tick(g,.05);
 assert.equal(g.ritual.slots.length,4);assert.equal(g.status,'VICTORY');
});

test('monster carries a player from the yard through the entrance and stairs, then rescue completes',()=>{
 const g=createGame('CYCLE1','coop');applyInput(g,'a','engineer',{});applyInput(g,'b','scout',{});
 const [carried,rescuer]=g.players,m=g.monster;m.x=4;m.z=3;m.state='CARRY_TO_COCOON';carried.state='CARRIED';m.carryId=carried.id;rescuer.invulnerable=1000;
 for(let i=0;i<1400&&carried.state==='CARRIED';i++)tick(g,.05);
 assert.equal(carried.state,'COCOONED');
 const {cocoonInteractionPoint}=require('../src/game');const p=cocoonInteractionPoint(carried);rescuer.x=p.x;rescuer.z=p.z;rescuer.location='BASEMENT';applyInput(g,'b','scout',{interact:true});
 for(let i=0;i<65&&carried.state!=='FREE';i++)tick(g,.05);
 assert.equal(carried.state,'FREE');assert.ok(carried.invulnerable>0);
});
test('item dropped facing a wall remains reachable',()=>{
 const g=createGame('DROP01','coop');applyInput(g,'a','engineer',{});applyInput(g,'b','scout',{});g.monster.state='DESPAWNED';
 const p=g.players[0],item=g.items[0];p.x=17.35;p.z=12;item.state='carried';p.inventory=[item];applyInput(g,'a','engineer',{drop:true,yaw:-Math.PI/2});tick(g,.05);
 assert.equal(item.state,'ground');assert.ok(item.x<17.75);
 const {positionFree}=require('../src/game');assert.ok(positionFree(item.x,item.z,g,.08));
});

const assert=require('node:assert/strict');
const config=require('../src/config.ts').default;
const {Game}=require('../src/engine.ts');
function arena(n=2){const c=structuredClone(config);c.match.preparationSeconds=0;c.match.tanks=n;c.powerups.initialCount=c.powerups.spawnBatch=0;c.pickups.mysteryCount=c.pickups.bombCount=c.pickups.bananaCount=c.pickups.candyCount=0;for(const d of Object.values(c.obstacles))if(typeof d==='object')d.count=0;const g=new Game(c,42);g.tanks.forEach((t,i)=>Object.assign(t,{x:30+i*50,y:30,angle:0,body:0,team:i,lockedUntil:i?Infinity:0,nextThink:Infinity,checkAt:Infinity}));return g;}
function run(g,seconds){for(let i=0;i<seconds/g.c.simulation.step&&!g.over;i++)g.step(g.c.simulation.step);}
let passed=0;function test(name,fn){fn();passed++;console.log('PASS '+name);}
test('permanent trees, walls and houses absorb repeated shells and remain solid',()=>{
 for(const type of ['tree','wall','house']){const g=arena(),d=config.obstacles[type];const o={type,x:45,y:30,w:d.width,h:d.height,hp:d.hp,solid:d.solid,destructible:d.destructible};g.obstacles=[o];
  for(let i=0;i<20;i++){g.bullets=[{x:33,y:30,angle:0,travel:0,owner:0}];g.step(.3);}
  assert.equal(o.hp,d.hp);assert.equal(g.free(o.x,o.y,config.tank.size/2),false);assert.equal(g.tanks[1].hp,config.tank.hp);
 }
});
test('small rocks remain destructible',()=>{const g=arena();const o={type:'rock',x:45,y:30,w:3,h:3,hp:1,solid:false,destructible:true};g.obstacles=[o];g.bullets=[{x:33,y:30,angle:0,travel:0,owner:0}];g.step(.3);assert.equal(o.hp,0);});
test('AI flanks permanent cover and resumes combat',()=>{
 const g=arena(3);g.tanks[0].alive=false;
 Object.assign(g.tanks[1],{x:120,y:150,team:0,lockedUntil:0,nextThink:0});Object.assign(g.tanks[2],{x:180,y:150,team:1,lockedUntil:0,nextThink:0});
 const wall={type:'wall',x:150,y:150,w:4,h:24,hp:2,solid:true,destructible:false};g.obstacles=[wall];g.buildGrid();
 g.chooseAI(g.tanks[1]);assert.ok(g.tanks[1].path.length);assert.ok(Math.abs(g.tanks[1].goal.y-150)>wall.h/2);
 run(g,12);assert.equal(wall.hp,2);assert.ok(g.tanks.slice(1).some(t=>t.hits>0),'tanks must fight after flanking');
});
test('fuel boosts movement and expires without changing base speed',()=>{const g=arena(),t=g.tanks[0],start=t.x;g.collectPowerup(t,{type:'boost',active:true,spawnedAt:0,landAt:0,expiresAt:Infinity});g.move(t,1,0,1);assert.equal(t.x-start,15);g.time=t.boostUntil;const x=t.x;g.move(t,1,0,1);assert.equal(t.x-x,10);assert.equal(g.c.tank.speed,10);});
test('rapid reload affects current reload and handles expiry within a step',()=>{const g=arena(),t=g.tanks[0];t.reload=5;t.rapidUntil=.5;assert.equal(g.reloadSeconds(t),4.5);g.step(1);assert.equal(t.reload,3.5);g.step(1);assert.equal(t.reload,2.5);});
test('shield blocks one shell, not poison, and expires',()=>{const g=arena(),a=g.tanks[0],b=g.tanks[1];g.collectPowerup(b,{type:'shield',active:true,spawnedAt:0,landAt:0,expiresAt:Infinity});g.hurt(b,1,a);assert.equal(b.hp,5);assert.equal(b.shieldCharges,0);assert.equal(a.score,0);g.hurt(b,1,a);assert.equal(b.hp,4);assert.equal(a.score,1);g.collectPowerup(b,{type:'shield',active:true,spawnedAt:0,landAt:0,expiresAt:Infinity});g.hurt(b,1);assert.equal(b.hp,3);assert.equal(b.shieldCharges,1);g.time=b.shieldUntil;g.hurt(b,1,a);assert.equal(b.hp,2);});
test('AI and player both collect bonuses; repeats refresh without stacking',()=>{const g=arena();g.pickups=g.tanks.map(t=>({type:'rapid',x:t.x,y:t.y,active:true,spawnedAt:0,landAt:0,expiresAt:Infinity}));g.step(g.c.simulation.step);assert.ok(g.pickups.every(p=>!p.active));assert.ok(g.tanks.every(t=>g.hasPowerup(t,'rapid')));g.time+=2;g.collectPowerup(g.tanks[0],{type:'rapid',active:true,spawnedAt:0,landAt:0,expiresAt:Infinity});assert.equal(g.tanks[0].rapidUntil,g.time+config.powerups.rapid.duration);});
test('random supplies respect safe zone, solid obstacles and count cap',()=>{const g=arena();g.gasInset=100;g.spawnPowerups(100);const items=g.pickups.filter(p=>p.active);assert.ok(items.length>0);assert.ok(items.length<=config.powerups.maxActive);for(const p of items){assert.ok(g.safe(p,config.powerups.spawnMargin));assert.ok(g.free(p.x,p.y,g.c.tank.size/2));}g.spawnPowerups(100);assert.ok(g.pickups.filter(p=>p.active).length<=config.powerups.maxActive);g.gasInset=150;g.pickups=[];g.spawnPowerups(100);assert.equal(g.pickups.length,0);});
test('gas clears out-of-zone bonuses so safe-zone supply can replenish',()=>{const g=arena();g.pickups=[{type:'boost',x:2,y:30,active:true,spawnedAt:0,landAt:0,expiresAt:Infinity},{type:'shield',x:150,y:150,active:true,spawnedAt:0,landAt:0,expiresAt:Infinity}];g.time=9.99;g.step(.02);assert.equal(g.pickups[0].active,false);assert.equal(g.pickups[1].active,true);});
test('destroyed tanks persist with body and barrel orientation and no collision',()=>{const g=arena(3),a=g.tanks[0],b=g.tanks[1],x=b.x,y=b.y;g.hurt(b,5,a);g.step(g.c.simulation.step);assert.equal(g.tanks.length,3);assert.equal(b.alive,false);assert.equal(b.x,x);assert.equal(b.y,y);assert.equal(b.vx,0);assert.ok(Number.isFinite(b.angle)&&Number.isFinite(b.body));run(g,10);assert.equal(g.tanks[1],b);assert.equal(g.free(x,y,g.c.tank.size/2,a,true),true);});
console.log(`${passed} permanent-cover, powerup and wreck tests passed`);

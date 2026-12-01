const assert = require('node:assert/strict');
const config = require('../src/config.ts').default;
const {Game, validateConfig} = require('../src/engine.ts');
let passed=0;
function test(name,fn){fn();passed++;console.log('PASS '+name);}
function empty(n=2){const c=structuredClone(config);c.match.preparationSeconds=0;c.match.tanks=n;c.powerups.initialCount=c.powerups.spawnBatch=0;c.pickups.mysteryCount=c.pickups.bombCount=c.pickups.bananaCount=c.pickups.candyCount=0;for(const o of Object.values(c.obstacles))if(typeof o==='object')o.count=0;const g=new Game(c,123);g.tanks.forEach((t,i)=>Object.assign(t,{x:30+i*30,y:30,angle:0,body:0,aim:0,team:i%c.match.teamCount,lockedUntil:i?Infinity:0,nextThink:Infinity,nextPath:Infinity,checkAt:Infinity}));return g;}
function run(g,seconds,input={}){const frames=Math.ceil(seconds/g.c.simulation.step);for(let i=0;i<frames&&!g.over;i++)g.step(g.c.simulation.step,input);}
test('diagonal and axial movement both travel 10 metres in one second',()=>{const a=empty(),b=empty();run(a,1,{right:true});run(b,1,{right:true,down:true});assert.ok(Math.abs(a.tanks[0].x-40)<1e-8);assert.ok(Math.abs(Math.hypot(b.tanks[0].x-30,b.tanks[0].y-30)-10)<1e-8);});
test('Alt 朝屏幕方向转动炮管且车体不移动',()=>{const g=empty(),p=g.tanks[0];g.tanks[1].x=250;run(g,.5,{aim:true,down:true});assert.equal(p.x,30);assert.equal(p.y,30);assert.ok(Math.abs(p.angle-Math.PI/3)<1e-8);});
test('shot pauses movement, starts reload and deals one damage',()=>{const g=empty(),p=g.tanks[0],enemy=g.tanks[1];assert.ok(g.requestShot(p));run(g,.35,{right:true});assert.equal(p.x,30);assert.equal(p.shots,1);assert.ok(p.reload>4);run(g,.5);assert.equal(enemy.hp,4);assert.equal(p.score,1);assert.equal(p.hits,1);assert.equal(g.requestShot(p),false);});
test('friendly tank absorbs projectile without damage or score',()=>{const g=empty(3);g.tanks[1].team=g.tanks[0].team;g.requestShot(g.tanks[0]);run(g,1.5);assert.equal(g.tanks[1].hp,5);assert.equal(g.tanks[2].hp,5);assert.equal(g.tanks[0].score,0);});
test('kill awards hit and kill bonus and terminates last-survivor match',()=>{const g=empty();g.tanks[1].hp=1;g.requestShot(g.tanks[0]);run(g,1);assert.equal(g.tanks[0].score,6);assert.equal(g.tanks[0].kills,1);assert.equal(g.over,true);assert.equal(g.ranking()[0].tank.id,0);});
test('in-flight projectile uses current team on impact',()=>{const g=empty(3);g.requestShot(g.tanks[0]);run(g,.3);g.tanks[1].team=g.tanks[0].team;run(g,.7);assert.equal(g.tanks[1].hp,5);});
test('high-speed swept projectile cannot tunnel through thin wall',()=>{const g=empty();g.obstacles=[{x:40,y:30,w:1,h:10,hp:1,solid:true}];g.bullets=[{x:30,y:30,angle:0,owner:0,travel:0}];g.step(.5);assert.equal(g.obstacles[0].hp,0);assert.equal(g.tanks[1].hp,5);assert.equal(g.bullets.length,0);});
test('tank cannot pass solid wall or another tank',()=>{const g=empty();g.obstacles=[{x:40,y:30,w:3,h:10,hp:2,solid:true}];run(g,2,{right:true});assert.ok(g.tanks[0].x<=36);g.obstacles=[];g.tanks[1].x=45;run(g,2,{right:true});assert.ok(g.tanks[0].x<=40+1e-8);});
test('small obstacle slows movement and is not crushed',()=>{const g=empty();g.obstacles=[{x:33,y:30,w:20,h:10,hp:1,solid:false}];run(g,1,{right:true});assert.ok(Math.abs(g.tanks[0].x-36)<1e-8);assert.equal(g.obstacles[0].hp,1);});
test('banana prevents firing and movement, then releases control',()=>{const g=empty();g.pickups=[{type:'banana',x:30,y:30,active:true,spawnedAt:0,landAt:0,expiresAt:Infinity}];g.step(g.c.simulation.step);const x=g.tanks[0].x;assert.equal(g.requestShot(g.tanks[0]),false);run(g,.8,{right:true,fire:true});assert.equal(g.tanks[0].x,x);run(g,.4,{right:true});assert.ok(g.tanks[0].x>x);assert.equal(g.pickups[0].active,false);});
test('candy stays for full-health tank and heals damaged tank once',()=>{const g=empty();g.pickups=[{type:'candy',x:30,y:30,active:true,spawnedAt:0,landAt:0,expiresAt:Infinity}];g.step(g.c.simulation.step);assert.equal(g.pickups[0].active,true);g.tanks[0].hp=3;g.step(g.c.simulation.step);assert.equal(g.tanks[0].hp,4);assert.equal(g.tanks[0].candies,1);assert.equal(g.pickups[0].active,false);});
test('gas shrinks 5 metres at 10 seconds and accumulates damage',()=>{const g=empty();g.time=9.99;g.tanks[0].x=3;g.step(.02);assert.equal(g.gasInset,5);run(g,1);assert.equal(g.tanks[0].hp,4);g.tanks[0].x=50;const hp=g.tanks[0].hp;run(g,1);assert.equal(g.tanks[0].hp,hp);});
test('balanced shuffle preserves health score and reload',()=>{const g=new Game(config,67);g.tanks[0].hp=2;g.tanks[0].score=9;g.tanks[0].reload=2;g.shuffle();const counts=Array(config.match.teamCount).fill(0);g.tanks.forEach(t=>counts[t.team]++);assert.equal(Math.max(...counts)-Math.min(...counts),0);assert.equal(g.tanks[0].hp,2);assert.equal(g.tanks[0].score,9);assert.equal(g.tanks[0].reload,2);});
test('same-colour endgame breaks alliance after configured countdown',()=>{const g=empty();g.tanks.forEach(t=>t.team=0);run(g,3.1);assert.notEqual(g.tanks[0].team,g.tanks[1].team);assert.equal(g.nextShuffle,60);});
test('simultaneous gas deaths have score tie-break and can tie',()=>{const g=empty();g.time=300;g.tanks.forEach(t=>{t.hp=1;t.gasTime=1;});g.step(g.c.simulation.step);assert.equal(g.alive().length,0);assert.equal(g.ranking()[0].rank,1);assert.equal(g.ranking()[1].rank,1);});
test('full-map gas removes candy and guarantees ending',()=>{const g=empty();g.time=300;g.pickups=[{type:'candy',x:30,y:30,active:true,spawnedAt:0,landAt:0,expiresAt:Infinity}];run(g,5.1);assert.equal(g.pickups.length,0);assert.equal(g.over,true);});
test('invalid configurable values fail clearly',()=>{const c=structuredClone(config);c.weapon.reload=0;assert.throws(()=>validateConfig(c),/装弹/);});
test('complete seeded battles terminate with no invalid positions',()=>{
  const summaries=[];
  for(const seed of [11,42,77]){
    const g=new Game(config,seed);const counts={};g.obstacles.forEach(o=>counts[o.type]=(counts[o.type]||0)+1);
    for(const [type,o] of Object.entries(config.obstacles))if(typeof o==='object')assert.equal(counts[type]||0,o.count,`seed ${seed}: ${type} count`);
    assert.equal(g.pickups.filter(p=>p.type==='candy'||p.type==='banana').length,config.pickups.candyCount+config.pickups.bananaCount);
    for(const t of g.tanks)assert.ok(g.path(t,{x:150,y:150}).length>0);
    run(g,306);
    assert.equal(g.over,true);assert.ok(g.time<=306);
    assert.ok(g.tanks.some(t=>t.shots>0));assert.ok(g.tanks.some(t=>t.hits>0));
    for(const t of g.tanks){assert.ok(Number.isFinite(t.x)&&Number.isFinite(t.y));assert.ok(t.x>=0&&t.x<=config.world.size&&t.y>=0&&t.y<=config.world.size);}
    const dead=g.tanks.filter(t=>!t.alive);summaries.push({seed,seconds:Math.round(g.time),shots:g.tanks.reduce((s,t)=>s+t.shots,0),hits:g.tanks.reduce((s,t)=>s+t.hits,0),gasDeaths:dead.filter(t=>t.cause==='毒气').length,cannonDeaths:dead.filter(t=>t.cause==='炮击').length});
  }
  console.log(JSON.stringify(summaries));
});
console.log(`${passed} tests passed`);

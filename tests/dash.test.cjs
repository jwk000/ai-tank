const assert = require('node:assert/strict');
const test = require('node:test');
const config = require('../src/config.ts').default;
const { Game, validateConfig } = require('../src/engine.ts');
const { battleSnapshot, applySnapshot } = require('../src/multiplayer-protocol.ts');
const Effects = require('../src/effects.ts').default;
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`);
function arena() {
  const c = structuredClone(config);
  c.match.preparationSeconds = 0; c.match.tanks = 3; c.gas.interval = 1000;
  c.powerups.initialCount = c.powerups.spawnBatch = c.pickups.mysteryCount = c.pickups.bombCount = 0;
  for (const o of Object.values(c.obstacles)) if (typeof o === 'object') o.count = 0;
  const g = new Game(c, 42);
  g.tanks.forEach((t,i) => Object.assign(t, { x:i?250:100, y:i?200+i*20:100,
    body:0, angle:0, team:i, nextThink:Infinity, checkAt:Infinity, lockedUntil:i?Infinity:0 }));
  return g;
}
function run(g, seconds, dt=.01, input={}) {
  for (let remaining=seconds; remaining>1e-9; remaining-=dt) g.step(Math.min(dt,remaining),input);
}
test('冲刺0.5秒直线与斜向均为20米，不同步长保持距离且冷却10秒', () => {
  for (const dt of [.01,.1,.5]) for (const keys of [{right:true},{down:true,right:true}]) {
    const g=arena(),p=g.tanks[0];
    g.step(dt,{...keys,dash:true}); run(g,.5-dt,dt);
    close(Math.hypot(p.x-100,p.y-100),20);close(p.dashRemaining,0);close(p.dashCooldown,9.5);
    assert.equal(g.requestDash(p,{}),false);run(g,9.5);
    close(p.dashCooldown,0);assert.equal(g.requestDash(p,{}),true);
    assert.equal(g.events.filter(e=>e.type==='dash').length,2);
  }
});
test('无方向或仅瞄准沿车头，冲刺中锁方向，末帧余量恢复普通移动', () => {
  for (const keys of [{},{aimRight:true}]) {
    const g=arena(),p=g.tanks[0];p.body=Math.PI/2;
    g.step(.1,{...keys,dash:true});g.step(.4,{left:true});
    close(p.x,100);close(p.y,120);close(p.dashRemaining,0);
  }
  const g=arena();g.step(.7,{dash:true,right:true});close(g.tanks[0].x,122);
});
test('薄墙、其他坦克和边界阻止冲刺穿透，碰撞结束仍消耗冷却', () => {
  for (const block of ['wall','tank','edge']) {
    const g=arena(),p=g.tanks[0];let limit;
    if(block==='wall') { g.obstacles=[{x:110,y:100,w:.1,h:30,hp:1,solid:true}];limit=107.45; }
    if(block==='tank') { Object.assign(g.tanks[1],{x:110,y:100});limit=105; }
    if(block==='edge') { p.x=290;limit=297.5; }
    g.step(.5,{dash:true,right:true});assert.ok(p.x<=limit+1e-8,block);
    close(p.y,100);close(p.dashRemaining,0);close(p.dashCooldown,9.5);
    const stopped=p.x;g.step(.1);close(p.x,stopped);
  }
});
test('冲刺触发条件、普通装填允许、途中控制失效及新局重置正确', () => {
  for (const condition of ['preparation','stun','freeze','dead','shot','locked','spray']) {
    const g=arena(),p=g.tanks[0];
    if(condition==='preparation')g.preparationRemaining=1;
    if(condition==='stun')p.stunUntil=1;
    if(condition==='freeze')p.frozenUntil=1;
    if(condition==='dead')p.alive=false;
    if(condition==='shot')p.shotAt=.2;
    if(condition==='locked')p.lockedUntil=1;
    if(condition==='spray')p.spray={kind:'flame',until:1,nextHit:new Map()};
    assert.equal(g.requestDash(p,{}),false,condition);close(p.dashCooldown,0);
  }
  const g=arena(),p=g.tanks[0];p.reloads = [5, 5, 5];p.boostUntil=10;
  g.obstacles=[{x:110,y:100,w:40,h:20,hp:1,solid:false}];
  g.step(.5,{dash:true});close(p.x,120);close(p.reloads[0],4.5);
  for(const condition of ['stun','freeze','dead']) {
    const h=arena(),t=h.tanks[0];h.step(.1,{dash:true});const x=t.x;
    if(condition==='stun')t.stunUntil=1;
    if(condition==='freeze')t.frozenUntil=1;
    if(condition==='dead')t.hp=0;
    h.step(.1);close(t.x,x);close(t.dashRemaining,0);
  }
  const h=arena();h.preparationRemaining=.05;h.step(.1,{dash:true});close(h.tanks[0].dashCooldown,0);
  close(arena().tanks[0].dashCooldown,0);
});
test('冲刺期间不能发射，真实输入只让对应真人冲刺，快照保留状态', () => {
  const g=arena();g.setHumanPlayers([0,1]);g.tanks[1].lockedUntil=0;
  g.step(.1,{},new Map([[1,{dash:true,left:true,fire:true}]]));
  close(g.tanks[0].x,100);close(g.tanks[1].x,246);
  assert.equal(g.tanks[1].shots,0);assert.equal(g.requestShot(g.tanks[1]),false);
  const snapshot=JSON.parse(JSON.stringify(battleSnapshot(g))),replica=arena();applySnapshot(replica,snapshot);
  for(const key of ['dashRemaining','dashCooldown','dashAngle'])close(replica.tanks[1][key],g.tanks[1][key]);
});
test('破空产生速度线，冲刺长段留下车痕且跳过草丛，暂停不重复生成', () => {
  const g=arena(),t=g.tanks[0],fx=new Effects(config.effects,()=>.5);fx.update(g);
  fx.burst('dash',t.x,t.y,0,g.time);assert.ok(fx.particles.some(p=>p.dash&&p.vx<0));
  g.step(.5,{dash:true});fx.update(g);
  assert.ok(fx.trackMarks.length>=16);assert.ok(fx.trackMarks.every(m=>m.x>100&&m.x<=120));
  const count=fx.trackMarks.length,particles=fx.particles.length;fx.update(g);
  assert.equal(fx.trackMarks.length,count);assert.equal(fx.particles.length,particles);
  const h=arena(),hiddenFx=new Effects(config.effects,()=>.5);hiddenFx.update(h);
  h.obstacles=[{type:'grass',x:110,y:100,w:6,h:10,hp:1,solid:false}];h.step(.5,{dash:true});hiddenFx.update(h);
  assert.ok(hiddenFx.trackMarks.length>0);
  assert.ok(hiddenFx.trackMarks.every(m=>m.x<107||m.x>113));
  h.obstacles=[{type:'grass',x:120,y:100,w:50,h:50,hp:1,solid:false}];
  const before=hiddenFx.particles.length;h.tanks[0].x++;hiddenFx.update(h);assert.equal(hiddenFx.particles.length,before);
});
test('冲刺数值拒绝零、负数及非有限数', () => {
  for (const key of ['duration','distance','cooldown'])for(const value of [0,-1,NaN,Infinity]) {
    const c=structuredClone(config);c.dash[key]=value;assert.throws(()=>validateConfig(c));
  }
});

const assert = require('node:assert/strict');
const test = require('node:test');
const config = require('../src/config.ts').default;
const { Game } = require('../src/engine.ts');
const { battleSnapshot, applySnapshot } = require('../src/multiplayer-protocol.ts');
function scene() {
  const c=structuredClone(config);c.match.preparationSeconds=0;c.match.tanks=2;
  c.powerups.initialCount=c.powerups.spawnBatch=c.pickups.mysteryCount=c.pickups.bombCount=0;
  for(const o of Object.values(c.obstacles))if(typeof o==='object')o.count=0;
  const g=new Game(c,42);g.setHumanPlayers([0,1]);
  g.tanks.forEach((t,i)=>Object.assign(t,{x:100+i*100,y:100,angle:Math.PI/2,body:0,team:i}));
  return g;
}
function advance(g,seconds){for(let n=0;n<Math.round(seconds*100);n++)g.step(.01);}
test('初始三发，三次点射逐槽消耗，第四次拒绝，每槽从发射时开始独立三秒冷却',()=>{
  const g=scene(),p=g.tanks[0];assert.equal(g.c.weapon.reload,3);assert.deepEqual(p.reloads,[0,0,0]);
  for(let i=0;i<3;i++){
    assert.equal(g.requestShot(p),true);const before=p.reloads.slice();
    advance(g,.19);assert.deepEqual(p.reloads.map((v,k)=>before[k]===0?v:0),[0,0,0]);
    advance(g,.02);assert.equal(p.shots,i+1);assert.ok(p.reloads[i]>2.98);
    advance(g,.29);
  }
  assert.equal(g.requestShot(p),false);g.fire(p);assert.equal(p.shots,3);
  assert.ok(p.reloads[0]<p.reloads[1]&&p.reloads[1]<p.reloads[2]);
  advance(g,1.71);assert.equal(p.reloads[0],0);assert.ok(p.reloads[1]>0&&p.reloads[2]>0);
  const other=p.reloads.slice(1);g.fire(p);assert.equal(p.shots,4);assert.equal(p.reloads[0],3);assert.deepEqual(p.reloads.slice(1),other);
});
test('未发射和被打断的请求不消耗；喷射中不可重复发射',()=>{
  for(const kind of ['prepare','freeze','stun','dead','dash','spray']){
    const g=scene(),p=g.tanks[0];
    if(kind==='prepare')g.preparationRemaining=1;
    if(kind==='freeze')p.frozenUntil=1;
    if(kind==='stun')p.stunUntil=1;
    if(kind==='dead')p.alive=false;
    if(kind==='dash')p.dashRemaining=.5;
    if(kind==='spray')p.spray={kind:'flame',until:3,nextHit:new Map()};
    assert.equal(g.requestShot(p),false,kind);g.fire(p);assert.deepEqual(p.reloads,[0,0,0]);
  }
  const g=scene(),p=g.tanks[0];assert.equal(g.requestShot(p),true);p.stunUntil=1;advance(g,.5);
  assert.equal(p.shots,0);assert.deepEqual(p.reloads,[0,0,0]);
});
test('急速同时推进三弹位，跨到期边界正确，装填完成事件及快照隔离',()=>{
  const g=scene(),p=g.tanks[0];p.reloads=[3,2,1];p.rapidUntil=.5;
  g.step(1);assert.deepEqual(p.reloads,[1.5,.5,0]);assert.ok(g.events.some(e=>e.type==='ready'&&e.id===0));
  const snapshot=battleSnapshot(g),replica=scene();applySnapshot(replica,snapshot);
  assert.deepEqual(replica.tanks[0].reloads,p.reloads);
  replica.tanks[0].reloads[0]=99;assert.equal(snapshot.tanks[0].reloads[0],1.5);
  snapshot.tanks[0].reloads[1]=99;assert.equal(p.reloads[1],.5);
  g.step(.5);assert.deepEqual(p.reloads,[1,0,0]);assert.deepEqual(scene().tanks[0].reloads,[0,0,0]);
});
test('普通炮弹和爆炸弹头默认最多飞行50米，远处目标不命中，特殊武器仍18米',()=>{
  assert.equal(config.weapon.range,50);
  for(const explosive of [false,true]){
    const g=scene(),p=g.tanks[0],target=g.tanks[1];p.angle=0;target.x=175;
    if(explosive){p.weaponKind='explosive';p.weaponUntil=10;}
    assert.equal(g.attackRange(p),50);g.fire(p);const bullet=g.bullets[0];advance(g,1.1);
    assert.equal(bullet.travel,50);
    assert.equal(g.bullets.length,0);assert.equal(target.hp,5);
  }
  const g=scene(),p=g.tanks[0];p.weaponKind='flame';p.weaponUntil=10;assert.equal(g.attackRange(p),18);
});

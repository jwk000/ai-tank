const assert = require('node:assert/strict');
const test = require('node:test');
const config = require('../src/config.ts').default;
const { Game, angleDiff } = require('../src/engine.ts');
const rad = n => n * Math.PI / 180;
const input = { aim: true, down: true };
function close(actual, expected, label = '炮口角度') {
  assert.ok(Math.abs(angleDiff(actual, expected)) < 1e-8, `${label}: ${actual} != ${expected}`);
}
function scene(n = 2) {
  const c = structuredClone(config);
  c.match.preparationSeconds = 0;
  c.match.tanks = n;
  c.powerups.initialCount = c.powerups.spawnBatch = 0;
  c.pickups.mysteryCount = c.pickups.bombCount = c.pickups.bananaCount = c.pickups.candyCount = 0;
  for (const o of Object.values(c.obstacles)) if (typeof o === 'object') o.count = 0;
  const g = new Game(c, 123);
  g.tanks.forEach((t, i) => Object.assign(t, {
    x: i ? 280 : 100, y: i ? 280 : 100, angle: 0, body: rad(135), aim: 0,
    team: i % 3, nextThink: Infinity, checkAt: Infinity, lockedUntil: i ? Infinity : 0,
  }));
  return g;
}
function enemy(g, degrees, distance = 40, id = 1) {
  const p = g.tanks[0], t = g.tanks[id];
  t.x = p.x + Math.cos(rad(degrees)) * distance;
  t.y = p.y + Math.sin(rad(degrees)) * distance;
  return t;
}
function run(g, seconds, keys = input) {
  const steps = Math.round(seconds * 100);
  for (let i = 0; i < steps; i++) g.step(.01, keys);
}
function wall(g, degrees = 5) {
  g.obstacles.push({ id: 99, type: 'wall', x: 100 + Math.cos(rad(degrees)) * 20,
    y: 100 + Math.sin(rad(degrees)) * 20, w: 4, h: 4, hp: 100, maxHp: 100,
    solid: true, destructible: false });
}

test('四方向和斜向从当前角度按最短路径旋转，到位停止且与车头无关', () => {
  for (const [keys, target] of [[{up:true},-90],[{down:true},90],[{left:true},180],
    [{right:true},0],[{up:true,right:true},-45],[{down:true,left:true},135]]) {
    const g = scene(), p = g.tanks[0];
    p.angle = rad(target - 30);
    run(g, .1, { aim:true, ...keys }); close(p.angle, rad(target - 18));
    run(g, .4, { aim:true, ...keys }); close(p.angle, rad(target));
    assert.equal(p.x, 100); assert.equal(p.y, 100); close(p.body, rad(135));
  }
});
test('对向键抵消，无方向或只有 Alt 时保持朝向，普通移动仍有效', () => {
  const g = scene(), p = g.tanks[0]; p.angle = rad(25);
  for (const keys of [{aim:true}, {aim:true,left:true,right:true}, {aim:true,up:true,down:true}]) {
    g.step(.1, keys); close(p.angle, rad(25)); assert.equal(g.playerAim, null);
  }
  g.step(.1, {right:true}); assert.equal(p.x,101); close(p.angle,rad(25));
});
test('相差 180 度固定顺时针，跨 ±180 度采用最短路径', () => {
  const g=scene(), p=g.tanks[0]; p.angle=Math.PI;
  g.step(.1,{aim:true,right:true}); close(p.angle,rad(192));
  p.angle=rad(-179); g.step(.01,{aim:true,left:true}); close(p.angle,Math.PI);
  p.angle=rad(179); g.step(.01,{aim:true,left:true}); close(p.angle,Math.PI);
});
test('10 度以内含边界可吸附，范围外且未扫入时不吸附', () => {
  for (const a of [0,5,10,-10]) {
    const g=scene(); enemy(g,a); g.step(.01,input); close(g.tanks[0].angle,rad(a));
    assert.equal(g.playerAim.target,g.tanks[1]);
  }
  const g=scene(); enemy(g,-10.01); g.step(.01,input);
  close(g.tanks[0].angle,rad(1.2)); assert.equal(g.playerAim.target,null);
});
test('大步长扫过窗口不漏检，±180 度附近可以吸附', () => {
  const g=scene(); enemy(g,30); g.step(.6,input); close(g.tanks[0].angle,rad(30));
  const h=scene(); h.tanks[0].angle=rad(179); enemy(h,-179);
  h.step(.01,{aim:true,left:true}); close(h.tanks[0].angle,rad(-179));
});
test('多目标先选最早进入者，再按角差、距离、ID 稳定选择', () => {
  const g=scene(3); enemy(g,50); enemy(g,25,60,2); g.step(.6,input);
  assert.equal(g.playerAim.target.id,2);
  const h=scene(3); enemy(h,8); enemy(h,-3,60,2); h.step(.01,input);
  assert.equal(h.playerAim.target.id,2);
  const j=scene(3); enemy(j,5,60); enemy(j,-5,30,2); j.step(.01,input);
  assert.equal(j.playerAim.target.id,2);
  const k=scene(3); enemy(k,5,40); enemy(k,-5,40,2); k.step(.01,input);
  assert.equal(k.playerAim.target.id,1);
});
test('按炮弹出生点、弹宽及目标边缘判断射程，边界内的敌人确实可命中', () => {
  const g=scene(), p=g.tanks[0];
  const offset=g.c.tank.size/2+g.c.weapon.width/2;
  const t=enemy(g,5,g.c.weapon.range+2*offset-.001);
  g.step(.01,input); close(p.angle,rad(5)); assert.equal(g.playerAim.target,t);
  g.fire(p); g.step(g.c.weapon.range/g.c.weapon.speed+.01,{});
  assert.equal(t.hp,g.c.tank.hp-1);
  const h=scene(); enemy(h,5,h.c.weapon.range+2*offset+.001); h.step(.01,input);
  assert.equal(h.playerAim.target,null);
});
test('同阵营、死亡、零血量、障碍及有效道具遮挡时不吸附', () => {
  for (const block of ['friendly','dead','hp','wall','pickup']) {
    const g=scene(), t=enemy(g,5);
    if(block==='friendly') t.team=g.tanks[0].team;
    if(block==='dead') t.alive=false;
    if(block==='hp') t.hp=0;
    if(block==='wall') wall(g);
    if(block==='pickup') g.pickups.push({id:99,type:'candy',active:true,spawnedAt:0,landAt:0,expiresAt:Infinity,x:120,y:100+Math.tan(rad(5))*20});
    g.step(.01,input); close(g.tanks[0].angle,rad(1.2));
  }
  const g=scene(3); enemy(g,5); const ally=enemy(g,5,20,2); ally.team=0;
  g.step(.01,input); assert.equal(g.playerAim.target,null);
});
test('吸附停留完整 0.5 秒，到期持续按键可脱离，同次输入不会反复吸回', () => {
  const g=scene(); enemy(g,5); g.step(.01,input);
  run(g,.49); close(g.tanks[0].angle,rad(5));
  g.step(.01,input); close(g.tanks[0].angle,rad(5));
  g.step(.01,input); close(g.tanks[0].angle,rad(6.2));
  run(g,1); close(g.tanks[0].angle,rad(90));
  assert.equal(g.playerAim.target,null); assert.ok(g.playerAim.seen.has(1));
});
test('到期帧只使用超过 0.5 秒的剩余时间继续旋转', () => {
  const g=scene(); enemy(g,5); g.step(.01,input); g.step(.55,input);
  close(g.tanks[0].angle,rad(11));
});
test('松开 Alt、松开方向、换向均可重新吸附，松键保留角度', () => {
  for (const keys of [{}, {aim:true}, {aim:true,up:true}]) {
    const g=scene(); enemy(g,5); g.step(.01,input); run(g,.52);
    const before=g.tanks[0].angle; g.step(.01,keys);
    if(!keys.up) close(g.tanks[0].angle,before);
    g.step(.01,input); close(g.tanks[0].angle,rad(5)); assert.equal(g.playerAim.target.id,1);
  }
});
test('一次连续输入可以先后吸附不同敌人', () => {
  const g=scene(3); enemy(g,5); enemy(g,30,40,2); g.step(.01,input); run(g,.7);
  close(g.tanks[0].angle,rad(30)); assert.equal(g.playerAim.target.id,2);
  assert.deepEqual([...g.playerAim.seen],[1,2]);
});
test('停留期间跟随有效目标，死亡、换色、遮挡、离射程或离开角窗立即脱离', () => {
  const g=scene(); enemy(g,5); g.step(.01,input); enemy(g,8); g.step(.01,input);
  close(g.tanks[0].angle,rad(8));
  for (const invalid of ['dead','team','wall','range','angle']) {
    const h=scene(3), t=enemy(h,5); h.step(.01,input);
    if(invalid==='dead') t.hp=0;
    if(invalid==='team') t.team=0;
    if(invalid==='wall') wall(h);
    if(invalid==='range') enemy(h,5,180);
    if(invalid==='angle') enemy(h,-20);
    h.step(.01,input); close(h.tanks[0].angle,rad(6.2)); assert.equal(h.playerAim.target,null);
  }
});
test('眩晕、死亡及重开清除吸附状态', () => {
  for(const condition of ['stun','death']) {
    const g=scene(3); enemy(g,5); g.step(.01,input);
    if(condition==='stun') g.tanks[0].stunUntil=g.time+1;
    else g.tanks[0].hp=0;
    g.step(.01,input); assert.equal(g.playerAim,null);
  }
  assert.equal(scene().playerAim,null);
});
test('吸附期间可按空格请求开火并命中，装填不影响吸附', () => {
  const g=scene(); enemy(g,5,15); g.step(.01,input);
  g.step(.01,{...input,fire:true}); run(g,.49);
  assert.equal(g.tanks[0].shots,1); assert.equal(g.tanks[1].hp,4);
  const h=scene(); h.tanks[0].reload=5; enemy(h,5); h.step(.01,input);
  close(h.tanks[0].angle,rad(5));
});

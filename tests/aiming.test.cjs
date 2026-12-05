const assert = require('node:assert/strict');
const test = require('node:test');
const config = require('../src/config.ts').default;
const { Game, angleDiff } = require('../src/engine.ts');
const rad = n => n * Math.PI / 180;
const input = { aimDown: true };
function close(actual, expected, label = '炮口角度') {
  assert.ok(Math.abs(angleDiff(actual, expected)) < 1e-8, `${label}: ${actual} != ${expected}`);
}
function scene(n = 2) {
  const c = structuredClone(config);
  c.match.preparationSeconds = 0;
  c.match.tanks = n;
  c.powerups.initialCount = c.powerups.spawnBatch = 0;
  c.pickups.mysteryCount = c.pickups.bombCount = 0;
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
test('四方向和斜向从当前角度按最短路径旋转，到位停止且与车头无关', () => {
  for (const [keys, target] of [[{up:true},-90],[{down:true},90],[{left:true},180],
    [{right:true},0],[{up:true,right:true},-45],[{down:true,left:true},135]]) {
    const g = scene(), p = g.tanks[0];
    p.angle = rad(target - 30);
    const aimKeys = Object.fromEntries(Object.entries(keys).map(([k,v])=>["aim"+k[0].toUpperCase()+k.slice(1),v]));
    run(g, .1, aimKeys); close(p.angle, rad(target - 18));
    run(g, .4, aimKeys); close(p.angle, rad(target));
    assert.equal(p.x, 100); assert.equal(p.y, 100); close(p.body, rad(135));
  }
});
test('对向键抵消，无瞄准输入时保持朝向，普通移动仍有效', () => {
  const g = scene(), p = g.tanks[0]; p.angle = rad(25);
  for (const keys of [{}, {aimLeft:true,aimRight:true}, {aimUp:true,aimDown:true}]) {
    g.step(.1, keys); close(p.angle, rad(25));
  }
  g.step(.1, {right:true}); assert.equal(p.x,101); close(p.angle,rad(25));
});
test('相差 180 度固定顺时针，跨 ±180 度采用最短路径', () => {
  const g=scene(), p=g.tanks[0]; p.angle=Math.PI;
  g.step(.1,{aimRight:true}); close(p.angle,rad(192));
  p.angle=rad(-179); g.step(.01,{aimLeft:true}); close(p.angle,Math.PI);
  p.angle=rad(179); g.step(.01,{aimLeft:true}); close(p.angle,Math.PI);
});
test('附近及扫过的多个敌人不会吸附、停留或跟随', () => {
  for (const angle of [0, 5, 10, -10, 30]) {
    const g = scene(3), p = g.tanks[0];
    enemy(g, angle); enemy(g, 50, 60, 2);
    g.step(.01, input); close(p.angle, rad(1.2));
    run(g, .49); close(p.angle, rad(60));
    enemy(g, 65); g.step(.1, input); close(p.angle, rad(72));
    run(g, .5); close(p.angle, rad(90));
  }
  const g = scene(); enemy(g, 30); g.step(.6, input); close(g.tanks[0].angle, rad(72));
  g.tanks[0].angle = rad(179); enemy(g, -179);
  g.step(.01, {aimLeft:true}); close(g.tanks[0].angle, Math.PI);
});
test('松键保持角度，换向立即旋转，目标移动不改变手动朝向', () => {
  const g = scene(), p = g.tanks[0]; enemy(g, 5);
  g.step(.1, input); close(p.angle, rad(12));
  enemy(g, 15); g.step(.1, {}); close(p.angle, rad(12));
  g.step(.1, {aimUp:true}); close(p.angle, 0);
  g.step(.1, {}); close(p.angle, 0);
});
test('手动对准后空格开火命中，装填不妨碍手动旋转', () => {
  const g = scene(), p = g.tanks[0]; enemy(g, 0, 15);
  g.step(.01, {aimRight:true, fire:true}); run(g, .49, {});
  assert.equal(p.shots, 1); assert.equal(g.tanks[1].hp, 4);
  g.step(.1, input); close(p.angle, rad(12));
});

test('移动与瞄准同时进行，瞄准不改变移动速度或冲刺方向',()=>{
  const g=scene(),p=g.tanks[0];g.step(.1,{right:true,aimDown:true});
  assert.equal(p.x,101);assert.equal(p.y,100);close(p.angle,rad(12));
  g.step(.1,{right:true,down:true,aimLeft:true});
  assert.ok(Math.abs(Math.hypot(p.x-101,p.y-100)-1)<1e-8);
  g.step(.1,{up:true,aimRight:true,dash:true});close(p.dashAngle,-Math.PI/2);
});

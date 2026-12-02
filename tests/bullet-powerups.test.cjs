const assert = require('node:assert/strict');
const test = require('node:test');
const config = require('../src/config.ts').default;
const { Game, validateConfig } = require('../src/engine.ts');
const { WEAPON_POWERUPS } = require('../src/types.ts');
function arena() {
  const c = structuredClone(config);
  c.match.preparationSeconds = 0; c.match.tanks = 5; c.gas.interval = 1000;
  c.powerups.initialCount = c.powerups.spawnBatch = 0;
  c.pickups.bananaCount = c.pickups.candyCount = c.pickups.mysteryCount = c.pickups.bombCount = 0;
  for (const d of Object.values(c.obstacles)) if (typeof d === 'object') d.count = 0;
  const g = new Game(c, 42);
  g.tanks.forEach((t, i) => Object.assign(t, { x: i ? 220 + i * 10 : 100, y: 100, team: i ? 1 : 0,
    angle: 0, body: 0, aim: 0, nextThink: Infinity, nextPath: Infinity, checkAt: Infinity, lockedUntil: Infinity }));
  return g;
}
const equip = (g, kind, t = g.tanks[0]) => g.collectPowerup(t, { type: kind, active: true });
const place = (g, i, x, y = 100) => Object.assign(g.tanks[i], { x, y });
function run(g, seconds) { const until = g.time + seconds; while (g.time < until - 1e-9) g.step(Math.min(1 / 60, until - g.time)); }
const wall = (g, x = 105) => g.obstacles.push({ id: 1, type: 'wall', x, y: 100, w: 1, h: 10, hp: 2, maxHp: 2, solid: true, destructible: false });

test('四种装备实际拾取、刷新、替换、到期与基础强化共存', () => {
  for (const kind of WEAPON_POWERUPS) {
    const g = arena(), t = g.tanks[0];
    const p = { id: 99, x: t.x, y: t.y, type: kind, active: true, spawnedAt: 0, landAt: 0, expiresAt: 30 };
    g.pickups = [p]; g.step(.01); assert.equal(p.active, false); assert.ok(g.hasPowerup(t, kind));
    equip(g, 'boost'); equip(g, 'rapid'); equip(g, 'shield'); assert.ok(g.hasPowerup(t, kind));
    const until = t.weaponUntil; g.time += 2; equip(g, kind); assert.equal(t.weaponUntil, until + 2);
    g.time = t.weaponUntil; g.fire(t); assert.equal(g.bullets.at(-1).explosive, false); assert.equal(t.spray, null);
  }
  const g = arena(), t = g.tanks[0]; equip(g, 'flame'); g.fire(t);
  equip(g, 'flame'); assert.ok(t.spray); equip(g, 'freeze'); assert.equal(t.spray, null);
  assert.equal(g.hasPowerup(t, 'flame'), false); assert.ok(g.hasPowerup(t, 'freeze'));
});

test('喷火持续三秒每秒一伤，扇形距离、背后、友军和遮挡有效', () => {
  const g = arena(), t = g.tanks[0]; place(g, 1, 110); place(g, 2, 90); place(g, 3, 119); place(g, 4, 112).team = 0;
  equip(g, 'flame'); g.fire(t); assert.equal(g.bullets.length, 0); assert.equal(g.tanks[1].hp, 4);
  run(g, .99); assert.equal(g.tanks[1].hp, 4); run(g, .01); assert.equal(g.tanks[1].hp, 3);
  run(g, 2); assert.equal(g.tanks[1].hp, 2); assert.equal(t.spray, null);
  assert.deepEqual(g.tanks.slice(2).map(t => t.hp), [5, 5, 5]); assert.equal(t.hits, 3);
  const h = arena(); place(h, 1, 110); wall(h); equip(h, 'flame'); h.fire(h.tanks[0]); run(h, 3); assert.equal(h.tanks[1].hp, 5);
});

test('喷火随位置方向变化，离开重入不重复高频伤害且不补伤', () => {
  const g = arena(), t = g.tanks[0]; const target = place(g, 1, 110); equip(g, 'flame'); g.fire(t);
  t.angle = Math.PI; run(g, .5); t.angle = 0; run(g, .1); assert.equal(target.hp, 4);
  target.x = 140; run(g, 1); t.x = 130; run(g, .01); assert.equal(target.hp, 3);
  run(g, .01); assert.equal(target.hp, 3); run(g, 1.38); assert.equal(target.hp, 2);
});

test('喷射期间禁止再次开火，装备到期不截断当前喷射', () => {
  const g = arena(), t = g.tanks[0]; equip(g, 'flame'); t.weaponUntil = .2; g.fire(t); t.reload = 0; t.lockedUntil = 0;
  assert.equal(g.requestShot(t), false); run(g, 1); assert.ok(t.spray); assert.equal(g.weaponKind(t), null);
  run(g, 2); assert.equal(t.spray, null); assert.equal(g.requestShot(t), true);
});

test('灭火器首次命中一伤、冻结三秒且不旋转，取消待发与喷射', () => {
  const g = arena(), source = g.tanks[0], target = place(g, 1, 110);
  equip(g, 'flame', target); g.fire(target); target.shotAt = .1; target.reload = 5;
  equip(g, 'freeze'); g.fire(source); assert.equal(target.hp, 4); assert.equal(target.frozenUntil, 3);
  assert.equal(target.spray, null); assert.equal(target.shotAt, null); const angle = target.angle;
  assert.equal(g.move(target, 1, 0, .2), false); assert.equal(g.requestShot(target), false);
  run(g, 2.99); assert.equal(target.hp, 4); assert.equal(target.angle, angle); assert.ok(target.reload < 3);
  run(g, .01); assert.equal(source.spray, null); assert.equal(g.move(target, 1, 0, .1), true);
});

test('灭火器迟入目标从命中起冻三秒，护盾同时挡伤害和冻结', () => {
  const g = arena(), t = g.tanks[0], target = place(g, 1, 130); equip(g, 'freeze'); g.fire(t);
  run(g, 1); target.x = 110; run(g, .1); const until = target.frozenUntil; assert.ok(until >= 4);
  run(g, 1); assert.equal(target.frozenUntil, until); assert.equal(target.hp, 4);
  const h = arena(), victim = place(h, 1, 110); equip(h, 'shield', victim); equip(h, 'freeze'); h.fire(h.tanks[0]);
  run(h, 3); assert.equal(victim.hp, 5); assert.equal(victim.frozenUntil, 0); assert.equal(victim.shieldCharges, 0);
});

test('冻结仍受毒伤，新喷射能刷新冻结，死亡与香蕉都停止喷射', () => {
  const g = arena(), t = g.tanks[0], target = place(g, 1, 110); equip(g, 'freeze'); g.fire(t);
  g.time = 1; g.fire(t); assert.equal(target.frozenUntil, 4);
  g.c.gas.interval = 1; g.c.gas.step = 60; g.step(1); assert.equal(target.hp, 2);
  for (const cause of ['banana', 'death']) {
    const h = arena(), source = h.tanks[0]; equip(h, 'flame'); h.fire(source);
    if (cause === 'banana') h.pickups = [{ type: 'banana', x: 100, y: 100, active: true, landAt: 0, expiresAt: 30 }];
    else h.hurt(source, 5);
    h.step(.01); assert.equal(source.spray, null);
  }
});

test('爆炸弹头沿飞行路径连续近炸，多目标一次命中与积分归因', () => {
  const g = arena(); place(g, 1, 125, 96); place(g, 2, 125, 104); place(g, 3, 125, 109); place(g, 4, 117, 94).team = 0;
  equip(g, 'explosive'); g.fire(g.tanks[0]); g.step(1);
  assert.equal(g.bullets.length, 0); assert.deepEqual(g.tanks.slice(1).map(t => t.hp), [4, 4, 5, 5]);
  // 大步长会直接结束短特效，伤害与事件仍只能结算一次。
  assert.equal(g.events.filter(e => e.type === 'impact').length, 1);
  assert.equal(g.tanks[0].hits, 2); assert.equal(g.tanks[0].score, 2); g.step(.01); assert.equal(g.tanks[0].hits, 2);
});

test('爆炸尊重墙体、直接道具碰撞、友军阻挡与发射后装备到期', () => {
  const g = arena(); place(g, 1, 115); wall(g, 108); equip(g, 'explosive'); g.fire(g.tanks[0]); g.step(.5);
  assert.equal(g.tanks[1].hp, 5); assert.equal(g.obstacles[0].hp, 2); assert.equal(g.bullets.length, 0);
  const h = arena(); place(h, 1, 120); h.pickups = [{ type: 'candy', x: 109, y: 100, active: true, landAt: 0, expiresAt: 30 }];
  equip(h, 'explosive'); h.fire(h.tanks[0]); h.tanks[0].weaponUntil = 0; h.step(.5);
  assert.equal(h.pickups[0].active, false); assert.equal(h.tanks[1].hp, 5);
  const k = arena(); place(k, 1, 106).team = 0; place(k, 2, 114); equip(k, 'explosive'); k.fire(k.tanks[0]); k.step(.5);
  assert.equal(k.tanks[1].hp, 5); assert.equal(k.tanks[2].hp, 5); assert.equal(k.bullets.length, 0);
});

test('高压电环形范围覆盖背后与边界，不伤友军、墙后、范围外', () => {
  const g = arena(); place(g, 1, 90); place(g, 2, 100, 118); place(g, 3, 118.1); place(g, 4, 110).team = 0;
  equip(g, 'electric'); g.fire(g.tanks[0]); assert.deepEqual(g.tanks.slice(1).map(t => t.hp), [4, 4, 5, 5]);
  assert.equal(g.bullets.length, 0); assert.ok(g.effects.some(e => e.type === 'electric'));
  const h = arena(); place(h, 1, 110); wall(h); equip(h, 'electric'); h.fire(h.tanks[0]); assert.equal(h.tanks[1].hp, 5);
});

test('草丛目标不能辅助吸附或被 AI 感知，但实际范围攻击可以命中', () => {
  for (const kind of WEAPON_POWERUPS) {
    const g = arena(), t = g.tanks[0], target = place(g, 1, 110);
    g.obstacles = [{ type: 'grass', x: 110, y: 100, w: 6, h: 6, hp: 1, solid: false, destructible: false }];
    equip(g, kind); assert.equal(g.aimTargetAngle(t, target), null); g.chooseAI(t); assert.notEqual(t.target, target.id);
    g.fire(t); g.step(.01); assert.equal(target.hp, 4);
  }
});

test('近距辅助吸附不锁远处目标，AI 会接近有效射程并开火', () => {
  for (const kind of ['flame', 'freeze', 'electric']) {
    const g = arena(), ai = place(g, 1, 135), target = g.tanks[0];
    equip(g, kind, ai); Object.assign(ai, { lockedUntil: 0, nextThink: 0, nextPath: 0, angle: Math.PI, aim: Math.PI, aiProfile: 'assault' });
    assert.equal(g.aimTargetAngle(ai, target), null); g.chooseAI(ai); assert.ok(ai.goal.x < ai.x);
    run(g, 5); assert.ok(ai.shots > 0, kind); assert.ok(target.hp < 5, kind);
  }
});

test('准备期不发射，配置拒绝无效喷射角度和持续间隔', () => {
  const g = arena(); equip(g, 'flame'); g.preparationRemaining = 5; g.fire(g.tanks[0]);
  assert.equal(g.tanks[0].spray, null); assert.equal(g.requestShot(g.tanks[0]), false);
  for (const [kind, key, value] of [['flame', 'interval', 0], ['freeze', 'angle', 361], ['electric', 'range', 0]]) {
    const c = structuredClone(config); c.powerups[kind][key] = value; assert.throws(() => validateConfig(c));
  }
});


test('爆炸弹头先击碎直接碰撞石头，再伤害石头后近距离敌人', () => {
  const g = arena(); place(g, 1, 112);
  g.obstacles = [{ type: 'rock', x: 108, y: 100, w: 2, h: 6, hp: 1, solid: false, destructible: true }];
  equip(g, 'explosive'); g.fire(g.tanks[0]); g.step(.2);
  assert.equal(g.obstacles[0].hp, 0); assert.equal(g.tanks[1].hp, 4);
});


test('爆炸弹进入范围时被侧墙遮挡，同一步露出墙角立即近炸', () => {
  for (const steps of [[1], Array(60).fill(1/60)]) {
    const g = arena(); place(g, 1, 125, 106);
    g.obstacles = [{ type: 'wall', x: 122, y: 103, w: 1, h: 2, hp: 2, solid: true, destructible: false }];
    equip(g, 'explosive'); g.fire(g.tanks[0]);
    for (const dt of steps) g.step(dt);
    assert.equal(g.bullets.length, 0); assert.equal(g.tanks[1].hp, 4);
    const impact = g.events.find(e => e.type === 'impact'); assert.ok(impact.x > 121 && impact.x < 123);
  }
});

test('AI 对四种子弹补给空中忽略，落地主动选择并实际拾取', () => {
  for (const kind of WEAPON_POWERUPS) {
    const g = arena(), ai = g.tanks[1]; ai.aiProfile = 'scavenger';
    const p = { id: 99, type: kind, x: ai.x-10, y: ai.y, active: true, spawnedAt: 0, landAt: 2.5, expiresAt: 32.5 };
    g.pickups = [p]; g.chooseAI(ai); assert.notDeepEqual(ai.goal, { x: p.x, y: p.y });
    g.time = 2.5; ai.nextPath = 0; g.chooseAI(ai); assert.deepEqual(ai.goal, { x: p.x, y: p.y });
    ai.x=p.x; g.step(.01); assert.ok(g.hasPowerup(ai, kind)); assert.equal(p.active, false);
  }
});

const assert = require('node:assert/strict');
const test = require('node:test');
const config = require('../src/config.ts').default;
const { Game, validateConfig } = require('../src/engine.ts');
const { AI_PROFILES, AI_SKILLS } = require('../src/ai.ts');
const Effects = require('../src/effects.ts').default;

function scene(n = 3) {
  const c = structuredClone(config);
  c.match.preparationSeconds = 0; c.match.tanks = n;
  c.powerups.initialCount = c.powerups.spawnBatch = 0;
  for (const k of ['bananaCount', 'candyCount', 'mysteryCount', 'bombCount']) c.pickups[k] = 0;
  for (const o of Object.values(c.obstacles)) if (typeof o === 'object') o.count = 0;
  const g = new Game(c, 42);
  g.tanks.forEach((t, i) => Object.assign(t, { x: 100 + i * 30, y: 150, team: i,
    angle: Math.PI, body: 0, aim: Math.PI, nextThink: Infinity, nextPath: 0,
    checkAt: Infinity, lockedUntil: Infinity, reload: 0 }));
  return g;
}
function grass(g, x = 100, y = 150, w = 18, h = 14) {
  const o = { id: 999 + g.obstacles.length, type: 'grass', x, y, w, h, hp: 1,
    maxHp: 1, solid: false, destructible: false };
  g.obstacles.push(o); return o;
}

test('草丛种子可复现且存在，通行与全部障碍共用减速，重叠不重复扣速', () => {
  const a = new Game(config, 1), b = new Game(config, 2);
  const patches = g => g.obstacles.filter(o => o.type === 'grass');
  assert.ok(patches(a).length > 0); assert.deepEqual(patches(a), patches(b));
  for (const multiplier of [0.35, 0.8]) for (const type of ['grass', 'rock', 'bin']) {
    const g = scene(), t = g.tanks[0]; g.c.obstacles.slowMultiplier = multiplier;
    grass(g).type = type; grass(g).type = type;
    assert.equal(g.free(t.x, t.y, g.c.tank.size / 2), true);
    const x = t.x; g.move(t, 1, 0, 0.1);
    assert.ok(Math.abs(t.x - x - g.c.tank.speed * multiplier * 0.1) < 1e-8);
    t.boostUntil = 10; const boostedX = t.x; g.move(t, 1, 0, 0.1);
    assert.ok(Math.abs(t.x - boostedX - g.c.tank.speed * multiplier * g.c.powerups.boost.speedMultiplier * 0.1) < 1e-8);
    t.x = 200; t.boostUntil = 0; g.move(t, 1, 0, 0.1); assert.equal(t.x, 201);
  }
});

test('中心边界控制隐身，车体接触先减速；己方半透明、换阵营、离开和死亡即时更新', () => {
  const g = scene(), t = g.tanks[0], patch = grass(g);
  assert.equal(g.tankOpacity(t), g.c.presentation.grassAllyAlpha);
  t.x = 109; assert.equal(g.isConcealed(t), true);
  t.x = 109.01; assert.equal(g.isConcealed(t), false);
  const x = t.x; g.move(t, 1, 0, 0.1);
  assert.ok(Math.abs(t.x - x - g.c.tank.speed * g.c.obstacles.slowMultiplier * 0.1) < 1e-8);
  const other = g.tanks[1]; other.x = 100;
  assert.equal(g.tankOpacity(other), 0);
  other.team = t.team; assert.equal(g.tankOpacity(other), g.c.presentation.grassAllyAlpha);
  other.team = 2; assert.equal(g.tankOpacity(other), 0);
  patch.hp = 0; assert.equal(g.isConcealed(other), false); assert.equal(g.tankOpacity(other), 1);
  patch.hp = 1; other.alive = false; assert.equal(g.tankOpacity(other), 1);
});

test('草丛不挡弹，隐藏坦克保留受击与实体碰撞，感知射线忽略隐藏敌人', () => {
  const g = scene(), p = g.tanks[0], enemy = g.tanks[1]; grass(g, enemy.x);
  assert.equal(g.ray(p.x, p.y, 100, 0, p.id).object, enemy);
  assert.equal(g.ray(p.x, p.y, 100, 0, p.id, true, 'player').object, g.tanks[2]);
  assert.equal(g.ray(p.x, p.y, 100, 0, p.id, true, 'ai').object, g.tanks[2]);
  assert.equal(g.free(enemy.x, enemy.y, 2.5, p, true), false);
  assert.equal(g.free(enemy.x, enemy.y, 2.5, p, true, true), true);
  p.angle = 0; g.fire(p);
  for (let i = 0; i < 45; i++) g.step(1 / 60, {});
  assert.equal(enemy.hp, config.tank.hp - 1);
  assert.equal(g.obstacles[0].hp, 1); assert.equal(g.isConcealed(enemy), true);
});

test('全部六策略三能力不读取隐藏敌人，物资威胁与站位和不存在该坦克时相同', () => {
  for (const profile of Object.keys(AI_PROFILES)) for (const skill of Object.keys(AI_SKILLS)) {
    const a = scene(), b = scene();
    for (const g of [a, b]) {
      grass(g); g.tanks[1].aiProfile = profile; g.tanks[1].aiSkill = skill;
      g.tanks[1].hp = 2;
      g.pickups.push({ id: 700, type: 'candy', x: 110, y: 160, active: true, spawnedAt: 0, landAt: 0, expiresAt: 30 });
    }
    b.tanks[0].alive = false;
    a.chooseAI(a.tanks[1]); b.chooseAI(b.tanks[1]);
    for (const key of ['target', 'goal', 'path', 'aim']) assert.deepEqual(a.tanks[1][key], b.tanks[1][key], `${profile}/${skill}/${key}`);
    assert.notEqual(a.tanks[1].target, 0);
    a.tanks[2].alive = false; a.chooseAI(a.tanks[1]); assert.equal(a.tanks[1].target, null);
    a.tanks[0].x = 80; a.chooseAI(a.tanks[1]); assert.equal(a.tanks[1].target, 0);
  }
});

test('旧攻击对象入草在下一帧取消待发炮弹与旧路线，不受决策延迟影响', () => {
  const g = scene(), ai = g.tanks[1]; g.tanks[2].alive = false;
  g.chooseAI(ai); assert.equal(ai.target, 0);
  ai.goal = { x: 99, y: 149 }; ai.path = [{ ...ai.goal }];
  ai.shotAt = 0.01; ai.lockedUntil = 1; ai.nextThink = 99; ai.nextPath = 99;
  grass(g); g.step(0.02, {});
  assert.equal(ai.shots, 0); assert.equal(ai.shotAt, null); assert.equal(ai.target, null);
  assert.notDeepEqual(ai.goal, { x: 99, y: 149 });
  assert.equal(ai.aim, Math.PI);
});

test('跟随对象入草立即清跟随；同草丛内也不能发现或跟随其他坦克', () => {
  const g = scene(), ai = g.tanks[1]; ai.aiProfile = 'follower';
  g.tanks[0].team = ai.team; g.tanks[2].x = 260;
  g.chooseAI(ai); assert.equal(ai.followTarget, 0);
  ai.nextThink = 99; ai.nextPath = 99; grass(g); g.step(0.02, {});
  assert.equal(ai.followTarget, null);
  grass(g, 130, 150, 100, 20); g.chooseAI(ai);
  assert.notEqual(ai.target, 0); assert.equal(ai.followTarget, null);
});

test('隐藏坦克不影响主动避让和目标点分散，但实际移动不可穿透', () => {
  const a = scene(), b = scene();
  for (const g of [a, b]) { grass(g, 138); g.tanks[0].x = 138; g.tanks[2].x = 240; }
  b.tanks[0].alive = false;
  const bounds = { lo: 20, hi: 280 }, goal = { x: 138, y: 150 };
  assert.deepEqual(a.spacedGoal(a.tanks[1], goal, bounds), b.spacedGoal(b.tanks[1], goal, bounds));
  a.steer(a.tanks[1], 1, 0, 0.1); b.steer(b.tanks[1], 1, 0, 0.1);
  assert.equal(a.tanks[1].x, b.tanks[1].x);
  for (let i = 0; i < 30; i++) a.move(a.tanks[1], 1, 0, 0.1);
  assert.ok(a.tanks[1].x <= a.tanks[0].x - config.tank.size);
});

test('瞄准吸附入草立即失效，离开草丛恢复候选', () => {
  const g = scene(), p = g.tanks[0], enemy = g.tanks[1];
  p.angle = 0; enemy.y = 151;
  g.aimPlayer(p, { aim: true, down: true }, 0.01);
  assert.equal(g.playerAim.target, enemy);
  grass(g, enemy.x, enemy.y);
  g.aimPlayer(p, { aim: true, down: true }, 0.01);
  assert.equal(g.playerAim.target, null); assert.equal(g.aimTargetAngle(p, enemy), null);
  enemy.x += 20; assert.notEqual(g.aimTargetAngle(p, enemy), null);
});

test('草丛内不产生履带，离开不补画草丛内路径，配置非法值明确拒绝', () => {
  const g = scene(), t = g.tanks[0], fx = new Effects(g.c.effects, () => 0.5);
  grass(g); fx.update(g);
  for (let i = 0; i < 8; i++) { t.x++; g.time += 0.1; fx.update(g); }
  assert.equal(fx.trackMarks.length, 0);
  t.x = 112; fx.update(g); assert.ok(fx.trackMarks.every(m => m.x > 108));
  for (const value of [0, 1.01, NaN]) {
    const c = structuredClone(config); c.obstacles.slowMultiplier = value;
    assert.throws(() => validateConfig(c));
  }
  for (const value of [0, 1, NaN]) {
    const c = structuredClone(config); c.presentation.grassAllyAlpha = value;
    assert.throws(() => validateConfig(c));
  }
});

const assert = require('node:assert/strict');
const test = require('node:test');
const config = require('../src/config.ts').default;
const { Game, validateConfig } = require('../src/engine.ts');
function arena() {
  const c = structuredClone(config);
  c.match.preparationSeconds = 0;
  c.match.tanks = 2;
  c.gas.interval = 1000;
  for (const d of Object.values(c.obstacles)) if (typeof d === 'object') d.count = 0;
  const g = new Game(c, 42);
  g.tanks.forEach((t, i) => Object.assign(t, { x: 30 + i * 50, y: 30, team: i, lockedUntil: Infinity, nextThink: Infinity, checkAt: Infinity }));
  return g;
}
const item = (type, extra = {}) => ({ id: 99, type, x: 150, y: 150, active: true, spawnedAt: 0, landAt: 2.5, expiresAt: 32.5, ...extra });
test('首批地面道具及第60、120秒空投与定时换队同步，18秒不补给', () => {
  const g = arena();
  assert.equal(g.events.filter(e => e.type === 'supply').length, 0);
  assert.ok(g.pickups.length > 0);
  assert.ok(g.pickups.every(p => p.landAt === 0 && p.expiresAt >= 10 && p.expiresAt <= 50));
  g.events = [];
  g.time = 17.99; g.step(.01);
  assert.equal(g.events.filter(e => e.type === 'supply').length, 0);
  for (const time of [60, 120]) {
    g.time = time - .01; g.events = []; g.step(.01);
    assert.equal(g.events.filter(e => e.type === 'supply').length, 1);
    assert.equal(g.events.find(e => e.type === 'supply').time, g.events.find(e => e.type === 'shuffle').time);
    assert.ok(g.pickups.every(p => p.spawnedAt === time), '下一批清理过期道具');
  }
});
test('提前拆队不空投，不改变定时空投周期；自定义换队间隔仍同步', () => {
  const g = arena(); g.events = [];
  g.tanks.forEach(t => t.team = 0); g.step(.01);
  g.time = g.allianceAt; g.step(.01);
  assert.ok(g.events.some(e => e.type === 'shuffle'));
  assert.ok(!g.events.some(e => e.type === 'supply'));
  assert.equal(g.nextShuffle, 60);
  g.c.match.shuffleSeconds = 10; g.nextShuffle = 10; g.time = 9.99; g.events = []; g.step(.01);
  assert.ok(g.events.some(e => e.type === 'supply'));
  assert.equal(g.nextShuffle, 20);
});
test('全部十一类道具剩余10秒平滑闪烁，到期失效先于本步拾取', () => {
  const g = arena();
  for (const type of ['banana', 'candy', 'boost', 'rapid', 'shield', 'flame', 'explosive', 'freeze', 'electric', 'mystery', 'bomb']) {
    const p = item(type); g.pickups = [p];
    g.time = 22.49; assert.equal(g.pickupOpacity(p), 1);
    g.time = 22.75; assert.equal(g.pickupOpacity(p), .25); assert.equal(g.pickupReady(p), true);
    g.time = 23; assert.equal(g.pickupOpacity(p), 1);
    g.time = 32.49; assert.equal(g.pickupReady(p), true);
    Object.assign(g.tanks[0], { x: p.x, y: p.y, hp: 3 });
    g.events = []; g.step(.01);
    assert.equal(p.active, false); assert.equal(g.pickupReady(p), false); assert.equal(g.pickupOpacity(p), 0);
    assert.equal(g.tanks[0].hp, 3);
    assert.ok(!g.events.some(e => ['candy', 'banana', 'powerup'].includes(e.type)));
  }
});
test('空中不能拾取或挡弹，落地可以，闪烁暗相位仍可拾取', () => {
  const g = arena(), t = g.tanks[0];
  g.pickups = [item('candy', { x: t.x, y: t.y })]; t.hp = 3;
  g.step(.01); assert.equal(t.hp, 3);
  g.time = 2.49; g.step(.01); assert.equal(t.hp, 4);
  const p = item('shield', { x: 45, y: 30 }); g.pickups = [p];
  g.time = 1;
  assert.equal(g.ray(35, 30, 20, 0, 0), null);
  g.bullets = [{ x: 35, y: 30, angle: 0, owner: 0, travel: 0 }]; g.step(.4);
  assert.equal(p.active, true); assert.equal(g.bullets.length, 1);
  g.time = 2.5; assert.equal(g.ray(35, 30, 20, 0, 0).kind, 'pickup');
  g.bullets = [{ x: 35, y: 30, angle: 0, owner: 0, travel: 0 }]; g.step(.4); assert.equal(p.active, false);
  const hidden = item('candy', { x: t.x, y: t.y }); g.pickups = [hidden];
  g.time = 22.75; assert.equal(g.pickupOpacity(hidden), .25); g.step(.01);
  assert.equal(hidden.active, false); assert.equal(t.hp, 5);
});
test('AI忽略空中补给，落地后才选择并拾取', () => {
  const g = arena(), ai = g.tanks[1];
  ai.hp = 1; ai.lockedUntil = 0;
  const p = item('candy', { x: ai.x + 15, y: ai.y }); g.pickups = [p];
  g.time = 1; g.chooseAI(ai); assert.notDeepEqual(ai.goal, { x: p.x, y: p.y });
  g.time = 2.5; g.chooseAI(ai); assert.deepEqual(ai.goal, { x: p.x, y: p.y });
  Object.assign(ai, { x: p.x, y: p.y, lockedUntil: Infinity }); g.step(.01);
  assert.equal(ai.hp, 2); assert.equal(p.active, false);
});
test('各类空投遵守安全区、可达性与间距；没有落点时不发到达提示', () => {
  const g = arena(); g.pickups = []; g.gasInset = 90; g.spawnSupplies();
  for (const p of g.pickups) {
    assert.ok(g.safe(p, config.powerups.spawnMargin));
    assert.ok(g.free(p.x, p.y, config.tank.size / 2 + config.pickups.radius));
    assert.ok(g.path({ x: 150, y: 150 }, p).length);
    for (const q of g.pickups) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= config.powerups.separation);
  }
  g.pickups = []; g.events = []; g.gasInset = 150; g.spawnSupplies();
  assert.equal(g.pickups.length, 0); assert.ok(!g.events.some(e => e.type === 'supply'));
});

test('盲盒拾取前不暴露内容，十种结果均在触碰时揭晓且只消费一次', () => {
  const outcomes = ['banana', 'candy', 'boost', 'rapid', 'shield', 'bomb', 'flame', 'explosive', 'freeze', 'electric'];
  for (const [i, kind] of outcomes.entries()) {
    const g = arena(), t = g.tanks[0], p = item('mystery', { x: t.x, y: t.y });
    g.pickups = [p]; g.events = []; t.hp = 3;
    let draws = 0; g.rand = () => { draws++; return (i + .5) / outcomes.length; };
    g.step(.01); assert.equal(draws, 0); assert.equal(p.type, 'mystery');
    assert.deepEqual(Object.keys(p).sort(), ['id', 'type', 'x', 'y', 'active', 'spawnedAt', 'landAt', 'expiresAt'].sort());
    g.time = 2.49; g.step(.01);
    assert.equal(p.active, false);
    const events = g.events.filter(e => e.type === 'pickup');
    assert.equal(events.length, 1); assert.equal(events[0].kind, kind); assert.equal(events[0].mystery, true);
    if (kind === 'banana') assert.ok(t.stunUntil > g.time);
    else if (kind === 'candy') assert.equal(t.hp, 4);
    else if (kind === 'bomb') assert.equal(t.hp, 2);
    else assert.ok(g.hasPowerup(t, kind));
    g.step(.01); assert.equal(g.events.filter(e => e.type === 'pickup').length, 1);
  }
});
test('满血普通糖果不消耗，盲盒开出糖果仍揭晓消耗且不超血上限', () => {
  const g = arena(), t = g.tanks[0]; g.time = 3; g.events = [];
  g.pickups = [item('candy', { x: t.x, y: t.y })]; g.step(.01);
  assert.equal(g.pickups[0].active, true); assert.ok(!g.events.some(e => e.type === 'pickup'));
  g.pickups = [item('mystery', { x: t.x, y: t.y })]; g.rand = () => 1.5 / 10; g.step(.01);
  assert.equal(g.pickups[0].active, false); assert.equal(t.hp, config.tank.hp);
  assert.equal(g.events.filter(e => e.type === 'pickup').length, 1);
});
test('玩家和AI踩炸弹扣1血，护盾不抵挡也不计分；致死后不能继续吃糖', () => {
  for (const id of [0, 1]) {
    const g = arena(), t = g.tanks[id]; g.time = 3; g.events = [];
    t.shieldUntil = 20; t.shieldCharges = 1;
    g.pickups = [item('bomb', { x: t.x, y: t.y })]; g.step(.01);
    assert.equal(t.hp, 4); assert.equal(t.shieldCharges, 1);
    assert.equal(g.events.filter(e => e.type === 'bomb').length, 1);
    assert.ok(g.tanks.every(t => t.score === 0 && t.hits === 0));
    t.hp = 1;
    const candy = item('candy', { x: t.x, y: t.y });
    g.pickups = [item('bomb', { x: t.x, y: t.y }), candy]; g.step(.01);
    assert.equal(t.hp, 0); assert.equal(t.alive, false); assert.equal(candy.active, true);
    assert.equal(t.cause, '炸弹'); assert.equal(g.events.find(e => e.type === 'death').cause, '炸弹');
  }
});
test('所有十类实际结果只发一条获得事件；空中、失效和被炮弹摧毁不发', () => {
  for (const kind of ['banana', 'candy', 'boost', 'rapid', 'shield', 'bomb', 'flame', 'explosive', 'freeze', 'electric']) {
    const g = arena(), t = g.tanks[0]; g.time = 3; t.hp = 3; g.events = [];
    g.pickups = [item(kind, { x: t.x, y: t.y })]; g.step(.01);
    assert.equal(g.events.filter(e => e.type === 'pickup').length, 1);
    assert.equal(g.events.find(e => e.type === 'pickup').kind, kind);
    assert.equal(g.events.find(e => e.type === 'pickup').mystery, false);
  }
  const g = arena(); g.time = 3; g.events = [];
  g.pickups = [item('bomb', { x: 45, y: 30 })];
  g.bullets = [{ x: 35, y: 30, angle: 0, owner: 0, travel: 0 }]; g.step(.4);
  assert.equal(g.pickups[0].active, false);
  assert.ok(!g.events.some(e => ['bomb', 'pickup'].includes(e.type)));
  assert.equal(g.tanks[0].hp, 5);
});
test('默认十一类均参与空投，盲盒与炸弹也闪烁到期，AI可以争夺未知盲盒', () => {
  const g = arena();
  for (const kind of ['banana', 'candy', 'boost', 'rapid', 'shield', 'bomb', 'mystery', 'flame', 'explosive', 'freeze', 'electric']) {
    g.pickups = [];
    assert.equal(g.spawnPickups(1, [kind]), 1);
    assert.equal(g.pickups[0].type, kind);
    assert.equal(g.pickups[0].landAt, g.time + config.pickups.descentSeconds);
  }
  for (const kind of ['bomb', 'mystery']) {
    const p = item(kind); g.time = 22.75; assert.equal(g.pickupOpacity(p), .25);
    g.time = 32.5; assert.equal(g.pickupReady(p), false); assert.equal(g.pickupOpacity(p), 0);
  }
  const ai = g.tanks[1]; g.tanks[0].x = 250;
  g.time = 3; const box = item('mystery', { x: ai.x + 10, y: ai.y }); g.pickups = [box];
  g.chooseAI(ai); assert.deepEqual(ai.goal, { x: box.x, y: box.y });
  box.type = 'bomb'; ai.goal = null; ai.path = []; ai.nextPath = 0; g.chooseAI(ai); assert.notDeepEqual(ai.goal, { x: box.x, y: box.y });
});

test('随机寿命覆盖上下边界与中间值，首批和空投均按落地起算且同批不同', () => {
  const initial = arena();
  assert.ok(new Set(initial.pickups.map(p => p.expiresAt)).size > 1);
  for (const initialBatch of [true, false]) {
    for (const value of [0, .5, 1 - Number.EPSILON]) {
      const g = arena(); g.pickups = []; g.time = initialBatch ? 0 : 60;
      let calls = 0;
      // 每个候选依次抽取类型、横纵坐标、寿命，固定落点以验证真实生成入口。
      g.rand = () => ++calls % 4 === 0 ? value : .5;
      g.spawnSupplies(initialBatch);
      assert.ok(g.pickups.length > 0);
      const p = g.pickups[0];
      assert.equal(p.landAt, initialBatch ? 0 : 62.5);
      assert.ok(Math.abs(p.expiresAt - p.landAt - (10 + 40 * value)) < 1e-10);
    }
  }
});
test('透明度边界、最短寿命即落地闪烁、空中正常显示和暗相位挡弹', () => {
  const g = arena(), p = item('shield', {x:45,y:30,expiresAt:12.5});
  for (const time of [0, 2.49, 2.5]) { g.time = time; assert.equal(g.pickupOpacity(p), 1); }
  for (const [offset, alpha] of [[.0625,.625+.375*Math.SQRT1_2],[.125,.625],[.25,.25],[.375,.625],[.5,1]]) {
    g.time=2.5+offset; assert.ok(Math.abs(g.pickupOpacity(p)-alpha)<1e-9);
  }
  g.time=2.75;g.pickups=[p];
  assert.equal(g.ray(35,30,20,0,0).kind,'pickup');
  g.bullets=[{x:35,y:30,angle:0,owner:0,travel:0}];g.step(.4);
  assert.equal(p.active,false); assert.equal(g.pickupOpacity(p),0);
});
test('拒绝无效寿命范围与超长闪烁，允许固定范围和零闪烁', () => {
  for (const patch of [{lifetimeMin:0},{lifetimeMax:0},{lifetimeMin:51},{lifetimeMax:9},{blinkSeconds:11},{lifetimeMin:NaN},{lifetimeMax:Infinity}]) {
    const c=structuredClone(config);Object.assign(c.pickups,patch);assert.throws(()=>validateConfig(c));
  }
  const c=structuredClone(config);c.pickups.lifetimeMax=10;assert.doesNotThrow(()=>validateConfig(c));
  c.pickups.blinkSeconds=0;const g=new Game(c,42),p=g.pickups[0];g.time=p.expiresAt-.01;
  assert.equal(g.pickupOpacity(p),1);g.time=p.expiresAt;assert.equal(g.pickupOpacity(p),0);
});


test('九类随机池首批与空投均可抽中糖果香蕉皮，不再固定追加', () => {
  const kinds = ['boost','rapid','shield','flame','explosive','freeze','electric','banana','candy'];
  for (const initial of [true, false]) for (const [i, kind] of kinds.entries()) {
    const g = arena(); g.pickups = []; g.time = initial ? 0 : 60;
    g.c.pickups.mysteryCount = g.c.pickups.bombCount = 0;
    g.c.powerups.initialCount = g.c.powerups.spawnBatch = 1;
    let calls = 0;
    g.rand = () => calls++ % 4 === 0 ? (i + .5) / kinds.length : .5;
    g.spawnSupplies(initial);
    assert.equal(g.pickups.length, 1); assert.equal(g.pickups[0].type, kind);
    assert.equal(g.pickups[0].landAt, initial ? 0 : 62.5);
    assert.equal(g.pickups[0].expiresAt - g.pickups[0].landAt, 30);
  }
});
test('糖果香蕉皮与强化共同占用上限，空中道具也占用名额', () => {
  const g = arena(); g.c.powerups.maxActive = 3;
  g.pickups = [item('banana'), item('candy'), item('shield')];
  assert.equal(g.spawnPowerups(9), 0);
  g.pickups[0].active = false;
  assert.equal(g.spawnPowerups(9), 1);
  assert.equal(g.pickups.filter(p => p.active).length, 3);
});


test('每类补给按安全区面积缩减数量，半边长为四分之一且关闭后为零', () => {
  for (const [inset, expected] of [[0,8],[75,2],[140,0],[150,0]]) {
    const g = arena(); g.pickups = []; g.gasInset = inset;
    g.c.pickups.mysteryCount = g.c.pickups.bombCount = g.c.powerups.spawnBatch = 8;
    g.c.powerups.maxActive = 12;
    g.spawnSupplies();
    assert.equal(g.pickups.filter(p => p.type === 'mystery').length, expected);
    assert.equal(g.pickups.filter(p => p.type === 'bomb').length, expected);
    assert.equal(g.pickups.filter(p => p.type !== 'mystery' && p.type !== 'bomb').length, expected);
  }
});
test('随机道具上限随面积缩减，已有存量超限时不补投也不强制删除', () => {
  const g = arena(); g.gasInset = 75; g.pickups = [item('banana'), item('candy'), item('shield')];
  assert.equal(g.spawnPowerups(100), 0);
  assert.equal(g.pickups.filter(p => p.active).length, 3);
  g.gasInset = 100;
  assert.equal(g.spawnPowerups(100), 0);
  assert.equal(g.pickups.filter(p => p.active).length, 3);
  g.pickups = [];
  assert.equal(g.spawnPowerups(100), 1);
});

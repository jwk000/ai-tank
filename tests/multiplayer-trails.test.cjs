const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../src/config.ts').default;
const { Game } = require('../src/engine.ts');
const Effects = require('../src/effects.ts').default;
const { battleSnapshot, applySnapshot } = require('../src/multiplayer-protocol.ts');

function setup() {
  const server = new Game(config, 42), client = new Game(config, 43);
  server.tanks = [];
  const fx = new Effects(config.effects, () => .5);
  return { server, client, fx, sync() {
    applySnapshot(client, JSON.parse(JSON.stringify(battleSnapshot(server))));
    fx.update(client);
    return fx.particles.filter(p => p.trail && p.time === client.time);
  } };
}

test('连续 JSON 快照保持子弹身份，只生成新增尾迹且重复显示不增粒子', () => {
  const { server, client, fx, sync } = setup();
  let previous;
  for (let i = 1; i <= 20; i++) {
    server.time = i * .05;
    server.bullets = [{ id: 7, x: i * 2.5, y: 20, angle: 0, travel: i * 2.5, owner: 0 }];
    const fresh = sync();
    assert.notEqual(client.bullets[0], previous, '真实 JSON 链路每次产生新对象');
    previous = client.bullets[0];
    assert.ok(fresh.length >= 5 && fresh.length <= 6, '每次只补画约 2.5 米');
    assert.ok(fresh.every(p => p.x >= (i - 1) * 2.5 - 1e-8 && p.x <= i * 2.5 + 1e-8));
    const count = fx.particles.length;
    sync();
    assert.equal(fx.particles.length, count, '相同快照不重复铺设尾迹');
  }
});

test('首次见弹及长间隔快照只补最近寿命范围，多弹缓存分别清理', () => {
  const { server, fx, sync } = setup();
  server.time = 1;
  server.bullets = [
    { id: 1, x: 50, y: 20, angle: 0, travel: 50, owner: 0 },
    { id: 2, x: 30, y: 80, angle: Math.PI / 2, travel: 50, owner: 1 },
  ];
  const limit = config.weapon.speed * config.effects.trail.seconds;
  let fresh = sync();
  assert.ok(fresh.length > 0);
  assert.ok(fresh.every(p => (p.y === 20 && p.x > 50 - limit && p.x <= 50) ||
    (Math.abs(p.x - 30) < 1e-8 && p.y > 80 - limit && p.y <= 80)));
  assert.equal(fx.trails.size, 2);
  server.time = 2;
  server.bullets = [{ id: 1, x: 100, y: 20, angle: 0, travel: 100, owner: 0 }];
  fresh = sync();
  assert.ok(fresh.length > 0 && fresh.every(p => p.x > 100 - limit && p.x <= 100));
  assert.deepEqual([...fx.trails.keys()], [1]);
  server.bullets = []; sync(); assert.equal(fx.trails.size, 0);
  server.bullets = [{ id: 1, x: 2.5, y: 0, angle: 0, travel: 2.5, owner: 0 }];
  sync(); fx.reset();
  assert.equal(fx.trails.size, 0); assert.equal(fx.particles.length, 0);
});

test('不同坦克连续发射普通弹与爆炸弹分配唯一 ID，快照保持 ID 且不改变实体编号与随机源', () => {
  const g = new Game(config, 42);
  g.preparationRemaining = 0;
  const seed = g.seed, entityId = g.nextId;
  g.fire(g.tanks[0]);
  g.tanks[1].weaponKind = 'explosive'; g.tanks[1].weaponUntil = 10;
  g.fire(g.tanks[1]); g.fire(g.tanks[0]);
  assert.equal(g.bullets.length, 3);
  assert.equal(g.bullets[1].explosive, true);
  const ids = g.bullets.map(b => b.id);
  assert.ok(ids.every(Number.isSafeInteger)); assert.equal(new Set(ids).size, 3);
  assert.equal(g.seed, seed); assert.equal(g.nextId, entityId);
  assert.deepEqual(JSON.parse(JSON.stringify(battleSnapshot(g))).bullets.map(b => b.id), ids);
  g.bullets = []; g.fire(g.tanks[0]);
  assert.ok(!ids.includes(g.bullets[0].id), '删除子弹后不复用 ID');
});

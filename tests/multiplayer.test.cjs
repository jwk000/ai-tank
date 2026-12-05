const test = require('node:test');
const assert = require('node:assert/strict');
const { WebSocket } = require('ws');
const { startServer } = require('../server/server.ts');
const { Game } = require('../src/engine.ts');
const { battleSnapshot, applySnapshot } = require('../src/multiplayer-protocol.ts');
const config = require('../src/config.ts').default;

function emptyConfig(n = 2) {
  const c = structuredClone(config);
  c.match.tanks = n; c.match.preparationSeconds = 0;
  c.powerups.initialCount = c.powerups.spawnBatch = 0;
  c.pickups.mysteryCount = c.pickups.bombCount = 0;
  for (const o of Object.values(c.obstacles)) if (typeof o === 'object') o.count = 0;
  return c;
}
async function client(port, options) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/multiplayer`, options);
  const inbox = [], waiters = [];
  ws.on('message', raw => {
    const m = JSON.parse(raw);
    const i = waiters.findIndex(w => w.match(m));
    if (i >= 0) { const [w] = waiters.splice(i, 1); clearTimeout(w.timer); w.resolve(m); }
    else inbox.push(m);
  });
  const c = { ws, send(m) { ws.send(JSON.stringify(m)); },
    wait(type, predicate = () => true) {
      const match = m => m.type === type && predicate(m);
      const i = inbox.findIndex(match);
      if (i >= 0) return Promise.resolve(inbox.splice(i, 1)[0]);
      return new Promise((resolve, reject) => {
        const w = { match, resolve, timer: null };
        w.timer = setTimeout(() => { waiters.splice(waiters.indexOf(w), 1); reject(Error(`等待 ${type} 超时`)); }, 4000);
        waiters.push(w);
      });
    },
  };
  c.id = (await c.wait('welcome')).id;
  return c;
}
async function setup(t, options = {}) {
  const server = await startServer({ port: 0, config: emptyConfig(), ...options });
  t.after(() => server.close());
  return server;
}
async function create(c, name = '房主', avatar = 'fox') {
  c.send({ type: 'create', name, avatar });
  return (await c.wait('room')).room.code;
}
async function join(c, code, name = '成员', avatar = 'cat') {
  c.send({ type: 'join', code, name, avatar });
  return c.wait('room');
}

test('两个真人独立移动、手动瞄准、开火命中，单机入口保持兼容', () => {
  const g = new Game(emptyConfig(), 42); g.setHumanPlayers([0, 1]);
  g.tanks.forEach((t, i) => Object.assign(t, { x: 50 + i * 50, y: 100, angle: 0, body: 0, team: i }));
  g.step(.1, {}, new Map([[0, { up: true }], [1, { down: true }]]));
  assert.ok(g.tanks[0].y < 100); assert.ok(g.tanks[1].y > 100);
  g.step(.1, {}, new Map([[0, { aimRight: true }], [1, { aimLeft: true }]]));
  assert.equal(g.tanks[0].angle, 0);
  assert.ok(Math.abs(g.tanks[1].angle - 12 * Math.PI / 180) < 1e-8);
  g.tanks[0].y = g.tanks[1].y = 100; g.tanks[0].angle = 0;
  g.step(1 / 60, {}, new Map([[0, { fire: true }]]));
  for (let i = 0; i < 100; i++) g.step(1 / 60, {}, new Map());
  assert.equal(g.tanks[0].shots, 1); assert.equal(g.tanks[1].hp, 4);
  assert.equal(g.tanks[1].shots, 0);
  const snapshot = JSON.parse(JSON.stringify(battleSnapshot(g)));
  assert.equal('path' in snapshot.tanks[0], false);
  const replica = new Game(emptyConfig(), 1); applySnapshot(replica, snapshot);
  assert.equal(replica.tanks[1].hp, 4); assert.equal(replica.time, g.time);
  const solo = new Game(emptyConfig(), 42), y = solo.tanks[0].y;
  solo.step(.1, { down: true }); assert.ok(solo.tanks[0].y > y);
});

test('草丛显示按本地玩家计算，玩家离开清除战斗状态', () => {
  const g = new Game(emptyConfig(), 42); g.setHumanPlayers([0, 1]);
  g.tanks[0].x = g.tanks[0].y = 50; g.tanks[1].x = g.tanks[1].y = 100;
  g.tanks[0].team = 0; g.tanks[1].team = 1;
  g.obstacles = [{ id: 0, type: 'grass', x: 100, y: 100, w: 20, h: 20, hp: 1, maxHp: 1, solid: false, destructible: false }];
  assert.equal(g.tankOpacity(g.tanks[1]), 0);
  g.playerId = 1; assert.equal(g.tankOpacity(g.tanks[1]), g.c.presentation.grassAllyAlpha);
  g.leavePlayer(1); assert.equal(g.tanks[1].alive, false); assert.equal(g.tanks[0].kills, 0);
});

test('房间最多10人，拒绝第11人、无效房间与跨房间控制', async t => {
  const server = await setup(t), people = await Promise.all(Array.from({ length: 11 }, () => client(server.port)));
  const code = await create(people[0]);
  for (let i = 1; i < 10; i++) await join(people[i], code, `成员${i}`);
  people[10].send({ type: 'join', code, name: '溢出' });
  assert.match((await people[10].wait('error')).message, /已满/);
  people[10].send({ type: 'join', code: 'QQQQQQ', name: '测试' });
  assert.match((await people[10].wait('error')).message, /有效/);
  people[10].send({ type: 'join', code: '000000', name: '测试' });
  assert.match((await people[10].wait('error')).message, /不存在/);
  for (const m of [{ type: 'start' }, { type: 'fillAI', enabled: true }, { type: 'kick', id: people[0].id }]) {
    people[1].send(m); assert.match((await people[1].wait('error')).message, /房主/);
  }
  const other = await create(people[10], '另一个房主'); assert.notEqual(other, code);
  people[10].send({ type: 'kick', id: people[1].id });
  assert.match((await people[10].wait('error')).message, /不在房间/);
  people[0].send({ type: 'kick', id: people[9].id });
  await people[9].wait('kicked');
  people[0].send({ type: 'start' });
  assert.equal((await people[0].wait('started')).snapshot.tanks.length, 9);
});

test('可选AI补满10辆、单人限制、开局锁房、房主断线解散', async t => {
  const server = await setup(t), a = await client(server.port), b = await client(server.port);
  const code = await create(a);
  a.send({ type: 'start' }); assert.match((await a.wait('error')).message, /至少需要/);
  a.send({ type: 'fillAI', enabled: true }); await a.wait('room', m => m.room.fillAI);
  a.send({ type: 'start' });
  const started = await a.wait('started');
  assert.equal(started.snapshot.tanks.length, 10);
  assert.equal(started.snapshot.tanks.filter(t => t.aiProfile).length, 9);
  b.send({ type: 'join', code, name: '迟到者' }); assert.match((await b.wait('error')).message, /已开局/);
  a.send({ type: 'fillAI', enabled: false }); assert.match((await a.wait('error')).message, /对局中/);
  a.ws.terminate();
  // 服务端处理关闭后，原房间必须不存在。
  await new Promise(resolve => setTimeout(resolve, 80));
  b.send({ type: 'join', code, name: '测试' }); assert.match((await b.wait('error')).message, /不存在/);
});

test('服务器同步双方操作，踢人淘汰，结算后可重开，房主离开通知成员', async t => {
  const server = await setup(t), a = await client(server.port), b = await client(server.port);
  const code = await create(a); await join(b, code, '第二人');
  a.send({ type: 'start' });
  const sa = await a.wait('started'), sb = await b.wait('started');
  assert.equal(sa.playerId, 0); assert.equal(sb.playerId, 1);
  assert.deepEqual(sa.snapshot, sb.snapshot);
  b.send({ type: 'input', input: { right: true, fire: true } });
  const fired = await a.wait('snapshot', m => m.snapshot.tanks[1].shots === 1);
  assert.equal(fired.snapshot.tanks[0].shots, 0);
  b.send({ type: 'input', input: { tankId: 0, right: true } }); assert.match((await b.wait('error')).message, /输入/);
  a.send({ type: 'kick', id: b.id }); await b.wait('kicked');
  const ended = await a.wait('snapshot', m => m.snapshot.over);
  assert.equal(ended.snapshot.tanks[1].alive, false); assert.equal(ended.snapshot.tanks[0].kills, 0);
  await join(b, code); a.send({ type: 'start' }); await a.wait('started'); await b.wait('started');
  a.send({ type: 'leave' }); assert.match((await b.wait('closed')).message, /解散/);
  assert.match((await a.wait('closed')).message, /解散/);
});

test('等待阶段普通成员离开不解散，房主断线解散，坏消息不破坏服务器', async t => {
  const server = await setup(t), a = await client(server.port), b = await client(server.port);
  const code = await create(a); await join(b, code);
  b.ws.send('{'); await b.wait('error'); b.ws.send('null'); await b.wait('error');
  b.send({ type: 'leave' }); await b.wait('left');
  await a.wait('room', m => m.room.members.length === 1);
  await join(b, code); a.ws.terminate(); assert.match((await b.wait('closed')).message, /解散/);
  await create(b, '<img src=x>');
});


test('心跳清理失活房主并通知成员，拒绝外部网页来源', async t => {
  const server = await setup(t, { heartbeatMs: 100 });
  const a = await client(server.port, { autoPong: false }), b = await client(server.port);
  const code = await create(a); await join(b, code);
  assert.match((await b.wait('closed')).message, /解散/);
  await new Promise((resolve, reject) => {
    const denied = new WebSocket(`ws://127.0.0.1:${server.port}/multiplayer`, { origin: 'https://example.com' });
    denied.once('open', () => { denied.terminate(); reject(Error('不应接受外部来源')); });
    denied.once('error', error => { assert.match(error.message, /401/); resolve(); });
  });
});

test('公网部署精确校验来源，拒绝缺失来源和相似主机', async t => {
  const origin = 'http://60.205.165.204';
  const server = await setup(t, { allowedOrigins: [origin, 'https://tank.example.com'] });
  const a = await client(server.port, { origin });
  assert.ok(await create(a));
  const b = await client(server.port, { origin: 'https://tank.example.com' });
  assert.ok(b.id);
  for (const deniedOrigin of [undefined, 'http://localhost', 'https://60.205.165.204',
    'http://60.205.165.204:8080', 'http://60.205.165.204.evil.example', 'null', 'not-a-url']) {
    await new Promise((resolve, reject) => {
      const socket = new WebSocket(`ws://127.0.0.1:${server.port}/multiplayer`, { origin: deniedOrigin });
      socket.once('open', () => { socket.terminate(); reject(Error(`错误放行来源：${deniedOrigin}`)); });
      socket.once('error', error => {
        try { assert.match(error.message, /401/); resolve(); } catch (failure) { reject(failure); }
      });
    });
  }
});

test('非法公网来源配置启动失败，默认本机网页仍能连接', async t => {
  for (const allowedOrigins of [[], [''], [' '], ['http://example.com/'], ['http://example.com/path'],
    ['http://user@example.com'], ['https://example.com?x=1'], ['https://example.com#x'],
    ['ws://example.com'], ['not-a-url'], ['http://example.com', '']]) {
    await assert.rejects(startServer({ port: 0, allowedOrigins }), /ALLOWED_ORIGINS/);
  }
  const server = await setup(t);
  const c = await client(server.port, { origin: 'http://localhost:5173' });
  assert.ok(c.id);
});


test('资料校验、名字头像广播与固定席位空缺复用', async t => {
  const server = await setup(t);
  const [a, b, c, d] = await Promise.all(Array.from({ length: 4 }, () => client(server.port)));
  for (const profile of [
    { name: '   ', avatar: 'fox' }, { name: '名字'.repeat(9), avatar: 'fox' },
    { name: '测试', avatar: 'https://example.com/avatar.png' }, { name: '测试', avatar: null },
  ]) {
    a.send({ type: 'create', ...profile }); assert.ok((await a.wait('error')).message);
  }
  const code = await create(a, '          房主          ', 'panda');
  const joinedB = (await join(b, code, '小狐狸', 'fox')).room;
  assert.deepEqual(joinedB.members.map(m => [m.slot, m.name, m.avatar]), [[0, '房主', 'panda'], [1, '小狐狸', 'fox']]);
  await join(c, code, '小老虎', 'tiger');
  b.send({ type: 'leave' }); await b.wait('left');
  const vacant = (await c.wait('room', m => m.room.members.length === 2)).room;
  assert.equal(vacant.members.find(m => m.id === c.id).slot, 2);
  d.send({ type: 'join', code, name: '非法头像', avatar: 'bad' }); await d.wait('error');
  const filled = (await join(d, code, '<小猫>', 'cat')).room;
  assert.equal(filled.members.find(m => m.id === d.id).slot, 1);
  assert.equal(filled.members.find(m => m.id === c.id).slot, 2);
  a.send({ type: 'kick', id: d.id }); await d.wait('kicked');
  const kicked = (await c.wait('room', m => m.room.members.length === 2 && !m.room.members.some(x => x.id === d.id))).room;
  assert.equal(kicked.members.find(m => m.id === c.id).slot, 2);
  const rejoined = (await join(b, code, '兔子', 'rabbit')).room;
  assert.equal(rejoined.members.find(m => m.id === b.id).slot, 1);
  assert.equal(new Set(rejoined.members.map(m => m.slot)).size, 3);
});

test('服务器消费单次冲刺请求并同步非房主冷却，冷却结束不自动重复', async t => {
  const c=emptyConfig();c.dash={duration:.1,distance:2,cooldown:.3};
  const server=await setup(t,{config:c}),a=await client(server.port),b=await client(server.port);
  const code=await create(a);await join(b,code);a.send({type:'start'});
  await a.wait('started');const initial=(await b.wait('started')).snapshot;
  b.send({type:'input',input:{dash:true}});
  b.send({type:'input',input:{dash:false}});
  const active=(await a.wait('snapshot',m=>m.snapshot.tanks[1].dashCooldown>0)).snapshot;
  assert.ok(active.events.some(e=>e.type==='dash'&&e.id===1));
  assert.equal(active.tanks[0].dashCooldown,0);
  const ended=(await a.wait('snapshot',m=>m.snapshot.time>.4)).snapshot;
  const p=ended.tanks[1],start=initial.tanks[1];
  assert.ok(Math.abs(Math.hypot(p.x-start.x,p.y-start.y)-2)<1e-8);
  assert.equal(p.dashRemaining,0);assert.equal(p.dashCooldown,0);
  const later=(await a.wait('snapshot',m=>m.snapshot.time>.6)).snapshot.tanks[1];
  assert.equal(later.x,p.x);assert.equal(later.y,p.y);assert.equal(later.dashCooldown,0);
  b.send({type:'input',input:{dash:'yes'}});assert.match((await b.wait('error')).message,/输入/);
});

test('服务器接受同时移动瞄准和三弹位快照，拒绝旧开关及非布尔瞄准',async t=>{
  const server=await setup(t),a=await client(server.port),b=await client(server.port);
  const code=await create(a);await join(b,code);a.send({type:'start'});
  await a.wait('started');const initial=(await b.wait('started')).snapshot.tanks[1];
  b.send({type:'input',input:{right:true,aimDown:true}});
  const moved=(await a.wait('snapshot',m=>m.snapshot.tanks[1].x>initial.x+.5)).snapshot.tanks[1];
  assert.notEqual(moved.angle,initial.angle);assert.deepEqual(moved.reloads,[0,0,0]);
  b.send({type:'input',input:{fire:true}});b.send({type:'input',input:{fire:false}});
  const fired=(await a.wait('snapshot',m=>m.snapshot.tanks[1].shots===1)).snapshot.tanks[1];
  assert.ok(fired.reloads[0]>0&&fired.reloads[0]<=3);assert.deepEqual(fired.reloads.slice(1),[0,0]);
  for(const input of [{aim:true},{aimDown:1},{reloads:[0,0,0]}]){
    b.send({type:'input',input});assert.match((await b.wait('error')).message,/输入/);
  }
});

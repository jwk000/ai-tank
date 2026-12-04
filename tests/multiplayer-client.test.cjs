const test = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./helpers/load-ts.cjs');

function harness(location = { protocol: 'http:', host: 'localhost:5173' }) {
  const nodes = new Map(), timers = new Set(), intervals = new Set(), sockets = [], messages = [];
  let panels = 0;
  const element = () => ({ attributes: {}, children: [], textContent: '', classList: { toggle() {}, add() {} }, setAttribute(k, v) { this.attributes[k] = v; }, append(...items) { this.children.push(...items); }, replaceChildren(...items) { this.children = items; } });
  const doc = { getElementById(id) { if (!nodes.has(id)) nodes.set(id, element()); return nodes.get(id); }, createElement: element };
  class Socket {
    static OPEN = 1;
    constructor(url) { this.url = url; this.readyState = 1; this.sent = []; sockets.push(this); }
    close() { this.readyState = 3; this.onclose?.(); }
    send(raw) { this.sent.push(JSON.parse(raw)); }
    receive(raw) { this.onmessage({ data: raw }); }
  }
  const { Multiplayer } = loadTs(require.resolve('../src/multiplayer.ts'), {
    WebSocket: Socket, location, performance: { now: () => 0 },
    setTimeout(fn) { timers.add(fn); return fn; }, clearTimeout(fn) { timers.delete(fn); },
    setInterval(fn) { intervals.add(fn); return fn; }, clearInterval(fn) { intervals.delete(fn); },
  });
  const client = new Multiplayer(doc, { panel() { panels++; }, home(m) { messages.push(m); }, reset() {}, start() {}, snapshot() {} });
  return { client, sockets, messages, timers, intervals, nodes, panelCount: () => panels };
}

test('Pages 连接 ECS 加密服务，ECS 和本地入口仍使用同源连接', async () => {
  for (const [protocol, host, expected] of [
    ['http:', 'localhost:5173', 'ws://localhost:5173/multiplayer'],
    ['https:', '60.205.165.204', 'wss://60.205.165.204/multiplayer'],
    ['https:', 'jwk000.github.io', 'wss://60.205.165.204/multiplayer'],
  ]) {
    const h = harness({ protocol, host });
    await h.client.connect();
    assert.equal(h.sockets[0].url, expected);
    h.client.disconnect();
  }
});

test('非法握手、连接错误与超时只显示离线提示，重试可成功', async () => {
  for (const raw of ['null', '[]', 'false', '{}', '{', '{"type":"welcome","id":12}']) {
    const h = harness(); await h.client.connect();
    assert.doesNotThrow(() => h.sockets[0].receive(raw));
    assert.deepEqual(h.messages, ['服务器不在线，无法联机']);
    assert.equal(h.panelCount(), 0); assert.equal(h.timers.size, 0);
    await h.client.connect(); h.sockets[1].receive('{"type":"welcome","id":"玩家"}');
    assert.equal(h.panelCount(), 1); assert.equal(h.client.id, '玩家'); h.client.disconnect();
    assert.equal(h.intervals.size, 0);
  }
  const h = harness(); await h.client.connect();
  [...h.timers][0](); assert.deepEqual(h.messages, ['服务器不在线，无法联机']);
  await h.client.connect(); h.sockets[1].onerror();
  assert.equal(h.messages.length, 2);
});

test('重复握手拒绝并释放计时器，离开后的旧连接消息不起作用', async () => {
  const h = harness(); await h.client.connect(); const s = h.sockets[0];
  s.receive('{"type":"welcome","id":"甲"}'); assert.equal(h.intervals.size, 1);
  s.receive('{"type":"welcome","id":"甲"}');
  assert.equal(h.intervals.size, 0); assert.match(h.messages[0], /连接中断/);
  s.receive('{"type":"welcome","id":"旧消息"}'); assert.equal(h.panelCount(), 1);
});


test('玩家资料可手填选头像或随机，创建加入都携带资料，固定显示十席', async () => {
  const h = harness(); await h.client.connect(); const s = h.sockets[0];
  s.receive('{"type":"welcome","id":"甲"}');
  const name = h.nodes.get('net-name'), choices = h.nodes.get('net-avatars').children;
  assert.equal(choices.length, 8); assert.ok(name.value.length > 0 && name.value.length <= 16);
  assert.equal(choices.filter(b => b.attributes['aria-pressed'] === 'true').length, 1);
  name.value = '手填名字'; choices[3].onclick(); h.nodes.get('net-create').onclick();
  assert.deepEqual(s.sent.at(-1), { type: 'create', name: '手填名字', avatar: 'panda' });
  name.value = '  '; const sent = s.sent.length; h.nodes.get('net-create').onclick(); assert.equal(s.sent.length, sent);
  assert.match(h.nodes.get('net-error').textContent, /名字/);
  h.nodes.get('net-random').onclick(); assert.ok(name.value.trim());
  h.nodes.set('net-code', { value: 'ab1234' }); h.nodes.get('net-join').onclick();
  assert.equal(s.sent.at(-1).type, 'join'); assert.equal(s.sent.at(-1).code, 'AB1234');
  s.receive(JSON.stringify({ type: 'room', room: { code: 'AB1234', hostId: '甲', fillAI: false, phase: 'waiting',
    members: [{ id: '甲', name: '房主', avatar: 'fox', slot: 0 }, { id: '乙', name: '猫', avatar: 'cat', slot: 4 }] } }));
  const seats = h.nodes.get('net-members').children;
  assert.equal(seats.length, 10); assert.equal(seats.filter(s => s.className.includes('occupied')).length, 2);
  assert.equal(seats[4].children[2].textContent, '猫'); assert.equal(seats[4].children[1].textContent, '🐱');
  assert.equal(seats[1].children[2].textContent, '等待玩家');
  h.client.disconnect();
});

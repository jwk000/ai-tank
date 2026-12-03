const test = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./helpers/load-ts.cjs');

function harness() {
  const nodes = new Map(), timers = new Set(), intervals = new Set(), sockets = [], messages = [];
  let panels = 0;
  const element = () => ({ textContent: '', classList: { toggle() {}, add() {} }, setAttribute() {}, append() {}, replaceChildren() {} });
  const doc = { getElementById(id) { if (!nodes.has(id)) nodes.set(id, element()); return nodes.get(id); }, createElement: element };
  class Socket {
    static OPEN = 1;
    constructor() { this.readyState = 1; sockets.push(this); }
    close() { this.readyState = 3; this.onclose?.(); }
    send() {}
    receive(raw) { this.onmessage({ data: raw }); }
  }
  const { Multiplayer } = loadTs(require.resolve('../src/multiplayer.ts'), {
    WebSocket: Socket, location: { protocol: 'http:', host: 'localhost:5173' }, performance: { now: () => 0 },
    setTimeout(fn) { timers.add(fn); return fn; }, clearTimeout(fn) { timers.delete(fn); },
    setInterval(fn) { intervals.add(fn); return fn; }, clearInterval(fn) { intervals.delete(fn); },
  });
  const client = new Multiplayer(doc, { panel() { panels++; }, home(m) { messages.push(m); }, reset() {}, start() {}, snapshot() {} });
  return { client, sockets, messages, timers, intervals, nodes, panelCount: () => panels };
}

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

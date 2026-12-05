import { isAvatar, type AvatarId } from '../src/player-profile';
import { createServer } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { Game } from '../src/engine';
import CONFIG from '../src/config';
import type { GameConfig } from '../src/config';
import type { Input } from '../src/types';
import { battleSnapshot, MAX_PLAYERS, SNAPSHOT_MS, type RoomView, type ServerMessage } from '../src/multiplayer-protocol';

type Session = { id: string; socket: WebSocket; name: string; avatar: AvatarId; slot?: number; room?: Room; tankId?: number;
  input: Input; inputAt: number; alive: boolean; rateAt: number; count: number };
type Room = { code: string; hostId: string; fillAI: boolean; phase: RoomView['phase'];
  members: Map<string, Session>; game?: Game; accumulator: number };

export async function startServer(options: { port?: number; config?: GameConfig; heartbeatMs?: number; allowedOrigins?: string[] } = {}) {
  const allowedOrigins = options.allowedOrigins;
  if (allowedOrigins !== undefined && (!allowedOrigins.length || allowedOrigins.some(origin => {
    try {
      const url = new URL(origin);
      return !['http:', 'https:'].includes(url.protocol) || url.origin !== origin;
    } catch { return true; }
  }))) throw Error('ALLOWED_ORIGINS 必须为完整的 HTTP/HTTPS 来源列表，不能包含路径或空项');
  const rooms = new Map<string, Room>();
  const sessions = new Map<string, Session>();
  const http = createServer((req, res) => {
    res.writeHead(req.url === '/health' ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(req.url === '/health' ? { online: true } : { error: '不存在的接口' }));
  });
  const wss = new WebSocketServer({ server: http, path: '/multiplayer', maxPayload: 4096,
    verifyClient: ({ origin }: { origin: string }) => {
      if (allowedOrigins !== undefined) return !!origin && allowedOrigins.includes(origin);
      if (!origin) return true;
      try { return ['http:', 'https:'].includes(new URL(origin).protocol) &&
        ['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname); }
      catch { return false; }
    },
  });
  function send(s: Session, message: ServerMessage) {
    if (s.socket.readyState !== WebSocket.OPEN) return;
    if (s.socket.bufferedAmount > 2 * 1024 * 1024) { s.socket.terminate(); return; }
    s.socket.send(JSON.stringify(message));
  }
  function view(room: Room): RoomView {
    return { code: room.code, hostId: room.hostId, fillAI: room.fillAI, phase: room.phase,
      members: [...room.members.values()].map(({ id, name, avatar, slot }) => ({ id, name, avatar, slot: slot! })) };
  }
  function broadcastRoom(room: Room) {
    for (const s of room.members.values()) send(s, { type: 'room', room: view(room) });
  }
  function leave(s: Session, reason: 'left' | 'kicked' = 'left') {
    const room = s.room;
    if (!room) return;
    s.input = {};
    if (s.id === room.hostId) {
      rooms.delete(room.code);
      for (const member of room.members.values()) {
        member.room = undefined;
        member.tankId = undefined;
        member.slot = undefined;
        member.input = {};
        send(member, { type: 'closed', message: '房主已离开，房间已解散' });
      }
      room.members.clear();
    } else {
      if (s.tankId !== undefined) room.game?.leavePlayer(s.tankId);
      room.members.delete(s.id);
      s.room = undefined;
      s.tankId = undefined;
      s.slot = undefined;
      send(s, { type: reason, message: reason === 'kicked' ? '你已被房主移出房间' : '已离开房间' });
      broadcastRoom(room);
    }
  }
  function host(s: Session): Room {
    if (!s.room || s.room.hostId !== s.id) throw Error('只有房主可以执行此操作');
    return s.room;
  }
  function name(value: unknown): string {
    if (typeof value !== 'string') throw Error('请输入有效的名字');
    const trimmed = value.trim();
    if (trimmed.length > 16) throw Error('昵称最长 16 个字符');
    if (!trimmed) throw Error('请输入名字，或点击随机生成');
    return trimmed;
  }
  function command(s: Session, raw: unknown) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('无效的消息');
    const m = raw as Record<string, unknown>;
    switch (m.type) {
      case 'create': {
        if (s.room) throw Error('请先离开当前房间');
        if (!isAvatar(m.avatar)) throw Error('请选择有效的头像');
        s.name = name(m.name); s.avatar = m.avatar; s.slot = 0;
        let code: string;
        do { code = randomBytes(3).toString('hex').toUpperCase(); } while (rooms.has(code));
        const room: Room = { code, hostId: s.id, fillAI: false, phase: 'waiting', members: new Map([[s.id, s]]), accumulator: 0 };
        rooms.set(code, room); s.room = room; broadcastRoom(room); break;
      }
      case 'join': {
        if (s.room) throw Error('请先离开当前房间');
        if (typeof m.code !== 'string' || !/^[0-9a-f]{6}$/i.test(m.code)) throw Error('请输入有效的六位房间码');
        const room = rooms.get(m.code.toUpperCase());
        if (!room) throw Error('房间不存在或已解散');
        if (room.phase === 'playing') throw Error('房间已开局，暂时不能加入');
        if (room.members.size >= MAX_PLAYERS) throw Error('房间已满，最多 10 人');
        if (!isAvatar(m.avatar)) throw Error('请选择有效的头像');
        s.name = name(m.name); s.avatar = m.avatar;
        const occupied = new Set([...room.members.values()].map(member => member.slot));
        s.slot = Array.from({ length: MAX_PLAYERS }, (_, slot) => slot).find(slot => !occupied.has(slot))!;
        room.members.set(s.id, s); s.room = room; broadcastRoom(room); break;
      }
      case 'fillAI': {
        const room = host(s);
        if (room.phase === 'playing') throw Error('对局中不能修改补位设置');
        if (typeof m.enabled !== 'boolean') throw Error('无效的 AI 设置');
        room.fillAI = m.enabled; broadcastRoom(room); break;
      }
      case 'kick': {
        const room = host(s);
        if (typeof m.id !== 'string' || m.id === s.id) throw Error('不能踢出自己');
        const target = room.members.get(m.id);
        if (!target) throw Error('玩家已不在房间');
        leave(target, 'kicked'); break;
      }
      case 'leave': leave(s); break;
      case 'start': {
        const room = host(s);
        if (room.phase === 'playing') throw Error('对局已经开始');
        if (!room.fillAI && room.members.size < 2) throw Error('至少需要 2 人，或选择 AI 补位');
        const config = structuredClone(options.config ?? CONFIG);
        config.match.tanks = room.fillAI ? MAX_PLAYERS : room.members.size;
        const game = new Game(config);
        game.setHumanPlayers([...room.members.values()].map((_, i) => i));
        room.game = game; room.phase = 'playing'; room.accumulator = 0;
        let i = 0;
        for (const member of room.members.values()) {
          member.tankId = i; member.input = {}; member.inputAt = performance.now();
          game.tanks[i++].name = member.name;
        }
        broadcastRoom(room);
        for (const member of room.members.values()) send(member, { type: 'started', config,
          playerId: member.tankId!, snapshot: battleSnapshot(game) });
        game.events = [];
        break;
      }
      case 'input': {
        if (!s.room?.game || s.room.phase !== 'playing' || s.tankId === undefined) return;
        if (!m.input || typeof m.input !== 'object' || Array.isArray(m.input)) throw Error('无效的输入');
        const input = m.input as Record<string, unknown>;
        const allowed = ['up', 'down', 'left', 'right', 'aimUp', 'aimDown', 'aimLeft', 'aimRight', 'fire', 'dash'];
        if (Object.entries(input).some(([k, v]) => !allowed.includes(k) || typeof v !== 'boolean')) throw Error('无效的输入字段');
        s.input = { ...input, fire: s.input.fire || !!input.fire, dash: s.input.dash || !!input.dash };
        s.inputAt = performance.now(); break;
      }
      default: throw Error('未知的消息类型');
    }
  }
  wss.on('connection', socket => {
    const now = performance.now();
    const s: Session = { id: randomUUID(), socket, name: '玩家', avatar: 'fox', input: {}, inputAt: now, alive: true, rateAt: now, count: 0 };
    sessions.set(s.id, s);
    socket.on('error', () => socket.terminate());
    socket.on('pong', () => { s.alive = true; });
    socket.on('close', () => { leave(s); sessions.delete(s.id); });
    socket.on('message', (data, binary) => {
      const now = performance.now();
      if (now - s.rateAt >= 1000) { s.rateAt = now; s.count = 0; }
      if (++s.count > 120) { socket.close(1008, '消息过于频繁'); return; }
      try {
        if (binary) throw Error('仅接受文本消息');
        command(s, JSON.parse(data.toString()));
      } catch (e) { send(s, { type: 'error', message: e instanceof Error ? e.message : '请求失败' }); }
    });
    send(s, { type: 'welcome', id: s.id });
  });
  let last = performance.now();
  const simulation = setInterval(() => {
    const now = performance.now(), delta = Math.min(0.1, (now - last) / 1000); last = now;
    for (const room of rooms.values()) {
      const game = room.game;
      if (!game || room.phase !== 'playing') continue;
      room.accumulator += delta;
      while (room.accumulator >= game.c.simulation.step && !game.over) {
        const inputs = new Map<number, Input>();
        for (const s of room.members.values()) {
          if (now - s.inputAt > 500) s.input = {};
          inputs.set(s.tankId!, { ...s.input }); s.input.fire = false; s.input.dash = false;
        }
        game.step(game.c.simulation.step, {}, inputs);
        room.accumulator -= game.c.simulation.step;
      }
    }
  }, 1000 / 60);
  const snapshots = setInterval(() => {
    for (const room of rooms.values()) {
      const game = room.game;
      if (!game || room.phase !== 'playing') continue;
      const snapshot = battleSnapshot(game);
      for (const s of room.members.values()) send(s, { type: 'snapshot', snapshot });
      game.events = [];
      if (game.over) { room.phase = 'ended'; broadcastRoom(room); }
    }
  }, SNAPSHOT_MS);
  const heartbeat = setInterval(() => {
    for (const s of sessions.values()) {
      if (!s.alive) { s.socket.terminate(); continue; }
      s.alive = false; s.socket.ping();
    }
  }, options.heartbeatMs ?? 5000);
  try {
    await new Promise<void>((resolve, reject) => {
      http.once('error', reject); http.listen(options.port ?? 2567, '127.0.0.1', resolve);
    });
  } catch (e) { clearInterval(simulation); clearInterval(snapshots); clearInterval(heartbeat); wss.close(); throw e; }
  const address = http.address();
  return {
    port: typeof address === 'object' && address ? address.port : 2567,
    async close() {
      clearInterval(simulation); clearInterval(snapshots); clearInterval(heartbeat);
      for (const s of sessions.values()) s.socket.terminate();
      await new Promise<void>(resolve => wss.close(() => http.close(() => resolve())));
    },
  };
}

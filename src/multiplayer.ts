import { AVATARS, randomProfile, type AvatarId } from './player-profile';
import { MAX_PLAYERS } from './multiplayer-protocol';
import type { GameConfig } from './config';
import type { Input } from './types';
import type { BattleSnapshot, ClientMessage, RoomView, ServerMessage } from './multiplayer-protocol';

interface Hooks {
  panel(): void;
  home(message: string): void;
  reset(): void;
  start(config: GameConfig, playerId: number, snapshot: BattleSnapshot): void;
  snapshot(snapshot: BattleSnapshot): void;
}
export class Multiplayer {
  room: RoomView | null = null;
  id = '';
  battle = false;
  private avatar: AvatarId = 'fox';
  private avatarButtons: HTMLButtonElement[] = [];
  private socket: WebSocket | null = null;
  private connecting = false;
  private timer?: ReturnType<typeof setTimeout>;
  private lastMessage = 0;
  private watchdog?: ReturnType<typeof setInterval>;
  constructor(private doc: Document, private hooks: Hooks) {
    this.el('multiplayer').onclick = () => void this.connect();
    this.el('room-manage').onclick = () => this.show();
    this.el('net-create').onclick = () => this.enterRoom(false);
    this.el('net-join').onclick = () => this.enterRoom(true);
    this.el('net-fill').onchange = () => this.send({ type: 'fillAI', enabled: this.input('net-fill').checked });
    this.el('net-start').onclick = () => this.send({ type: 'start' });
    this.el('net-leave').onclick = () => this.send({ type: 'leave' });
    this.el('net-home').onclick = () => { this.disconnect(); this.hooks.home(''); };
    this.avatarButtons = AVATARS.map(avatar => {
      const button = this.doc.createElement('button');
      button.type = 'button'; button.className = 'net-avatar-option'; button.textContent = avatar.icon;
      button.setAttribute('aria-label', `选择${avatar.name}头像`);
      button.onclick = () => this.selectAvatar(avatar.id);
      return button;
    });
    this.el('net-avatars').replaceChildren(...this.avatarButtons);
    const randomize = () => {
      const profile = randomProfile(); this.input('net-name').value = profile.name;
      this.selectAvatar(profile.avatar);
    };
    this.el('net-random').onclick = randomize;
    randomize();
  }
  private selectAvatar(id: AvatarId) {
    this.avatar = id;
    this.avatarButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(AVATARS[i].id === id)));
  }
  private enterRoom(join: boolean) {
    const name = this.input('net-name').value.trim();
    if (!name || name.length > 16) { this.error('请输入 1～16 字的名字，或点击随机生成'); return; }
    this.send(join
      ? { type: 'join', name, avatar: this.avatar, code: this.input('net-code').value.trim().toUpperCase() }
      : { type: 'create', name, avatar: this.avatar });
  }
  private el(id: string) { return this.doc.getElementById(id)!; }
  private input(id: string) { return this.el(id) as HTMLInputElement; }
  private error(message: string) { this.el('net-error').textContent = message; }
  private render() {
    const room = this.room, host = room?.hostId === this.id;
    this.el('net-lobby').classList.toggle('hidden', !!room);
    this.el('net-room').classList.toggle('hidden', !room);
    this.el('net-title').textContent = room ? '房间 ' + room.code : '多人联机';
    this.el('net-subtitle').textContent = room
      ? `${room.members.length} / 10 人 · ${room.phase === 'playing' ? '对局进行中' : room.phase === 'ended' ? '本局已结束' : '等待房主开始'}`
      : '创建房间，或输入房间码加入好友';
    this.el('room-manage').classList.toggle('hidden', !room);
    if (!room) return;
    this.input('net-fill').checked = room.fillAI;
    this.input('net-fill').disabled = !host || room.phase === 'playing';
    this.el('net-ai-count').textContent = room.fillAI ? `开局补充 ${10 - room.members.length} 辆 AI` : '仅真人参与';
    (this.el('net-start') as HTMLButtonElement).disabled = !host || room.phase === 'playing';
    this.el('net-start').textContent = room.phase === 'playing' ? '对局进行中' : host ? '开始战斗' : '等待房主开始';
    this.el('net-return').classList.toggle('hidden', !this.battle);
    this.el('net-members').replaceChildren(...Array.from({ length: MAX_PLAYERS }, (_, slot) => {
      const member = room.members.find(member => member.slot === slot);
      const row = this.doc.createElement('li'), number = this.doc.createElement('span');
      row.className = 'net-seat ' + (member ? 'occupied' : 'empty');
      row.setAttribute('data-slot', String(slot));
      number.className = 'net-seat-number'; number.textContent = String(slot + 1).padStart(2, '0'); row.append(number);
      const avatar = this.doc.createElement('span'), label = this.doc.createElement('strong'), meta = this.doc.createElement('small');
      avatar.className = 'net-seat-avatar';
      if (member) {
        const selected = AVATARS.find(avatar => avatar.id === member.avatar)!;
        avatar.textContent = selected.icon; avatar.setAttribute('role', 'img'); avatar.setAttribute('aria-label', selected.name + '头像');
        label.textContent = member.name;
        meta.textContent = [member.id === room.hostId ? '房主' : '玩家', member.id === this.id ? '你' : ''].filter(Boolean).join(' · ');
      } else {
        avatar.textContent = '+'; avatar.setAttribute('aria-hidden', 'true');
        label.textContent = '等待玩家';
        meta.textContent = room.fillAI && room.phase !== 'playing' ? '开局由 AI 补位' : '空位';
      }
      row.append(avatar, label, meta);
      if (host && member && member.id !== this.id) {
        const button = this.doc.createElement('button'); button.className = 'secondary'; button.textContent = '踢出';
        button.setAttribute('aria-label', `踢出 ${member.name}`);
        button.onclick = () => this.send({ type: 'kick', id: member.id }); row.append(button);
      }
      return row;
    }));
  }
  show() { this.error(''); this.hooks.panel(); this.render(); }
  async connect() {
    if (this.connecting) return;
    if (this.socket?.readyState === WebSocket.OPEN) { this.show(); return; }
    this.connecting = true;
    this.el('multiplayer-status').textContent = '正在连接服务器…';
    (this.el('multiplayer') as HTMLButtonElement).disabled = true;
    const url = location.host === 'jwk000.github.io'
      ? 'wss://60.205.165.204/multiplayer'
      : `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/multiplayer`;
    const socket = new WebSocket(url);
    this.socket = socket;
    let welcomed = false;
    const failed = () => {
      if (this.socket !== socket) return;
      const message = welcomed ? '与服务器连接中断，已退出联机' : '服务器不在线，无法联机';
      this.disconnect(); this.hooks.home(message);
    };
    this.timer = setTimeout(failed, 3000);
    socket.onerror = failed;
    socket.onclose = failed;
    socket.onmessage = event => {
      if (this.socket !== socket) return;
      let message: ServerMessage;
      try { message = JSON.parse(event.data); } catch { failed(); return; }
      if (!message || typeof message !== 'object' || Array.isArray(message) || typeof message.type !== 'string') { failed(); return; }
      if (welcomed && message.type === 'welcome') { failed(); return; }
      this.lastMessage = performance.now();
      if (!welcomed && message.type !== 'welcome') { failed(); return; }
      switch (message.type) {
        case 'welcome':
          if (typeof message.id !== 'string') { failed(); return; }
          clearTimeout(this.timer); welcomed = true; this.connecting = false; this.id = message.id;
          (this.el('multiplayer') as HTMLButtonElement).disabled = false;
          this.el('multiplayer-status').textContent = '';
          this.watchdog = setInterval(() => {
            // 等待大厅时没有快照，服务端心跳负责失活检测；战斗中额外检测停流。
            if (this.battle && this.room?.phase === 'playing' && performance.now() - this.lastMessage > 12000) failed();
          }, 1000);
          this.show(); break;
        case 'room': this.room = message.room; this.render(); break;
        case 'started': this.battle = true; this.hooks.start(message.config, message.playerId, message.snapshot); this.render(); break;
        case 'snapshot': if (this.battle) this.hooks.snapshot(message.snapshot); break;
        case 'error': this.error(message.message); break;
        case 'left': case 'closed': case 'kicked':
          this.room = null; this.battle = false; this.hooks.reset(); this.show(); this.error(message.message); break;
      }
    };
  }
  send(message: ClientMessage) {
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    if (message.type !== 'input') this.error('');
    this.socket.send(JSON.stringify(message));
  }
  inputState(input: Input) { if (this.battle && this.room?.phase === 'playing') this.send({ type: 'input', input }); }
  disconnect() {
    clearTimeout(this.timer); clearInterval(this.watchdog);
    const socket = this.socket; this.socket = null;
    socket?.close(); this.room = null; this.id = ''; this.battle = false; this.connecting = false;
    (this.el('multiplayer') as HTMLButtonElement).disabled = false;
    this.el('room-manage').classList.add('hidden');
  }
}

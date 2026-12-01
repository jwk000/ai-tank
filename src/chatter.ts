import type { AIProfile } from './ai';
import type { GameConfig } from './config';
import type { Game } from './engine';
import type { GameEvent, Tank } from './types';

type Sticker = 'dizzy' | 'confused' | 'aim' | 'cool' | 'panic' | 'love' | 'speed' | 'shield' | 'boom' | 'wave';
const line = (chance: number, priority: number, sticker: Sticker, ...texts: string[]) => ({ chance, priority, sticker, texts });
export const CHATTER = {
  banana: line(.85, 3, 'dizzy', '怎么停不下来了', '我的履带有自己的想法', '谁把漂移键焊死了'),
  recovered: line(.65, 3, 'confused', '我刚才似乎出现了幻觉', '世界终于不转了', '刚才那段不算，重播删掉'),
  kill: line(.75, 4, 'aim', '一发入魂归西天', '再见了我亲爱的达瓦希里', '炮弹已签收，概不退货'),
  rampage: line(.9, 5, 'cool', '别排队了，我装填跟不上', '今天手感像开了罐头', '这把履带都打热了'),
  hurt: line(.3, 1, 'panic', '谁敲我的铁皮脑袋', '别刮了，这可是原厂漆', '有话好说，别动炮'),
  low: line(.85, 4, 'panic', '我还能苟，问题不大', '血条短，嘴要硬', '现在投降包维修吗'),
  candy: line(.55, 2, 'love', '一口回血，两口上头', '这糖医保能报吗', '铁皮也需要一点甜'),
  boost: line(.55, 2, 'speed', '快到只剩车尾灯', '我的履带开会员了', '风追不上我，炮弹另说'),
  rapid: line(.55, 2, 'cool', '装填师傅开始加班', '下一位，别急都有份', '今天主打一个续杯'),
  shield: line(.55, 2, 'shield', '新贴的膜，别给我划了', '安全感这不就来了', '今天出门带锅盖了'),
  block: line(.65, 3, 'shield', '谢邀，刮痧很舒服', '您的炮弹已被拒收', '叮，免伤体验卡生效'),
  bomb: line(.8, 3, 'boom', '谁把惊喜写成惊吓', '快递里怎么有个响的', '拆箱有风险，履带需谨慎'),
  gas: line(.65, 3, 'panic', '这空气有点费血', '谁把地图煮开了', '撤了，这圈不包邮'),
  shuffle: line(.3, 1, 'wave', '刚才是误会，现在是队友', '换件衣服，重新做人', '友谊保质期只有一分钟'),
};
const AI_LINES: Record<AIProfile, string> = {
  assault: '冲锋的事，能叫上头吗', survivor: '活得久才有输出', scavenger: '顺手收个人头，继续捡',
  follower: '大哥，我补上了', sniper: '距离产生美，也产生快递', skirmisher: '打完就走，绝不加班',
};
export type ChatterKind = keyof typeof CHATTER;
export interface Bubble {
  id: number;
  kind: ChatterKind;
  text?: string;
  sticker?: Sticker;
  time: number;
}
type Snapshot = { hp: number; stunUntil: number; safe: boolean };
type Config = GameConfig['presentation']['chatter'];
export default class TankChatter {
  bubbles = new Map<number, Bubble>();
  private previous = new Map<number, Snapshot>();
  private last = new Map<number, Bubble>();
  private choices = new Map<string, string>();
  constructor(public c: Config, private random = Math.random) {}
  reset() {
    this.bubbles.clear();
    this.previous.clear();
    this.last.clear();
    this.choices.clear();
  }
  update(game: Game, events: readonly GameEvent[] = []) {
    const candidates: { id: number; kind: ChatterKind; tie: number }[] = [];
    const add = (id: number, kind: ChatterKind) => {
      if (!candidates.some((v) => v.id === id && v.kind === kind))
        candidates.push({ id, kind, tie: this.random() });
    };
    for (const [id, bubble] of this.bubbles) {
      const t = game.tanks[id];
      if (!t?.alive || t.hp <= 0 || game.time - bubble.time >= this.c.seconds) this.bubbles.delete(id);
    }
    for (const t of game.tanks) {
      const old = this.previous.get(t.id), safe = game.safe(t);
      if (t.alive && t.hp > 0 && old) {
        if (old.hp > 1 && t.hp === 1) add(t.id, 'low');
        if (old.safe && !safe) add(t.id, 'gas');
        if (old.stunUntil > 0 && old.stunUntil <= game.time && old.stunUntil === t.stunUntil)
          add(t.id, 'recovered');
      }
      // 已结束的失控不再写入快照，避免停车或后续帧重复触发。
      this.previous.set(t.id, { hp: t.hp, safe, stunUntil: t.stunUntil > game.time ? t.stunUntil : 0 });
    }
    for (const e of events) {
      if (e.type === 'pickup') add(e.id, e.kind);
      else if (e.type === 'kill' || e.type === 'rampage') add(e.id, e.type);
      else if (e.type === 'shield') add(e.id, 'block');
      else if (e.type === 'hit' && !e.lethal) add(e.target, 'hurt');
      else if (e.type === 'shuffle') for (const t of game.tanks) add(t.id, 'shuffle');
    }
    candidates.sort((a, b) => CHATTER[b.kind].priority - CHATTER[a.kind].priority || a.tie - b.tie);
    const spoken = new Set<number>();
    for (const { id, kind } of candidates) {
      const t = game.tanks[id], def = CHATTER[kind], last = this.last.get(id);
      if (!t?.alive || t.hp <= 0 || spoken.has(id)) continue;
      const recovery = kind === 'recovered' && last?.kind === 'banana';
      if (last && game.time - last.time < this.c.cooldown && def.priority <= CHATTER[last.kind].priority && !recovery) continue;
      if (this.random() >= def.chance) continue;
      if (!this.bubbles.has(id) && this.bubbles.size >= this.c.maxBubbles) {
        const weakest = [...this.bubbles.values()].sort((a, b) => CHATTER[a.kind].priority - CHATTER[b.kind].priority || a.time - b.time)[0];
        if (CHATTER[weakest.kind].priority >= def.priority) continue;
        this.bubbles.delete(weakest.id);
      }
      const texts = [...def.texts];
      if (kind === 'kill' && t.id !== 0 && t.aiProfile) texts.push(AI_LINES[t.aiProfile]);
      const key = `${id}:${kind}`, previous = this.choices.get(key);
      const available = texts.filter((text) => text !== previous);
      const sticker = this.random() >= this.c.textChance && previous !== def.sticker;
      const bubble: Bubble = { id, kind, time: game.time, ...(sticker
        ? { sticker: def.sticker }
        : { text: available[Math.floor(this.random() * available.length)] }) };
      this.choices.set(key, bubble.text ?? bubble.sticker!);
      this.bubbles.set(id, bubble);
      this.last.set(id, bubble);
      spoken.add(id);
    }
  }
}

export function drawSticker(ctx: CanvasRenderingContext2D, kind: Sticker, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#28332f';
  ctx.fillStyle = '#ffdb70';
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const stroke = (points: number[][]) => {
    ctx.beginPath(); points.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke();
  };
  ctx.fillStyle = '#28332f';
  for (const side of [-1, 1]) {
    const ex = side * 6;
    if (kind === 'dizzy') {
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 36; i++) {
        const a = i * .3, r = i * .15;
        i ? ctx.lineTo(ex + Math.cos(a) * r, -3 + Math.sin(a) * r) : ctx.moveTo(ex, -3);
      }
      ctx.stroke(); ctx.lineWidth = 2;
    } else if (kind === 'cool') {
      ctx.fillRect(ex - 4, -6, 9, 6);
    } else if (kind === 'love') {
      ctx.fillStyle = '#ed6e76'; ctx.beginPath(); ctx.moveTo(ex, 1);
      ctx.bezierCurveTo(ex - 10, -5, ex - 2, -11, ex, -6);
      ctx.bezierCurveTo(ex + 3, -11, ex + 10, -5, ex, 1); ctx.fill();
    } else if (kind === 'boom') {
      stroke([[ex - 3, -6], [ex + 3, 0]]); stroke([[ex + 3, -6], [ex - 3, 0]]);
    } else {
      ctx.beginPath(); ctx.ellipse(ex, -3, 1.7, kind === 'panic' ? 3 : 2, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.beginPath(); ctx.moveTo(-6, 5);
  ctx.quadraticCurveTo(0, kind === 'panic' || kind === 'boom' ? -1 : 12, 6, 5); ctx.stroke();
  ctx.strokeStyle = '#e68a36';
  if (kind === 'aim') {
    ctx.beginPath(); ctx.arc(17, -11, 6, 0, Math.PI * 2); ctx.stroke();
    stroke([[17, -20], [17, -2]]); stroke([[8, -11], [26, -11]]);
  } else if (kind === 'shield') {
    ctx.fillStyle = '#99dfe0'; ctx.beginPath(); ctx.moveTo(11, 2); ctx.lineTo(24, 2); ctx.lineTo(23, 12); ctx.lineTo(17, 17); ctx.lineTo(11, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (kind === 'speed') {
    for (let i = 0; i < 3; i++) stroke([[-26, -7 + i * 7], [-17, -7 + i * 7]]);
  } else if (kind === 'confused') {
    ctx.font = 'bold 19px sans-serif'; ctx.fillStyle = '#e68a36'; ctx.fillText('?', 20, -7);
  } else if (kind === 'wave') {
    stroke([[17, 8], [23, -2], [24, -12]]); stroke([[23, -2], [29, -8]]); stroke([[23, -2], [19, -11]]);
  } else if (kind === 'panic') {
    ctx.fillStyle = '#99dfe0'; ctx.beginPath(); ctx.ellipse(16, 4, 3, 5, -.3, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'boom') {
    stroke([[13, -18], [18, -25], [20, -17], [28, -20]]);
  }
  ctx.restore();
}

export interface BubbleRect { x: number; y: number; w: number; h: number }
export function drawBubbles(
  ctx: CanvasRenderingContext2D, chatter: TankChatter, tanks: Tank[], time: number,
  width: number, height: number, scale: number, cameraY: number,
): BubbleRect[] {
  const boxes: BubbleRect[] = [], c = chatter.c;
  ctx.save(); ctx.font = `600 ${c.fontPixels}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const b of [...chatter.bubbles.values()].sort((a, b) => CHATTER[b.kind].priority - CHATTER[a.kind].priority)) {
    const t = tanks[b.id];
    if (!t?.alive || t.hp <= 0) continue;
    const tx = t.x * scale, ty = (t.y - cameraY) * scale;
    if (tx < 0 || tx > width || ty < 0 || ty > height) continue;
    const lines: string[] = []; let current = '';
    for (const char of b.text ?? '') {
      if (current && ctx.measureText(current + char).width > c.maxWidth - 24) { lines.push(current); current = ''; }
      current += char;
    }
    if (current) lines.push(current);
    if (lines.length > 3) { lines.length = 3; lines[2] = lines[2].slice(0, -1) + '…'; }
    const w = b.sticker ? 78 : Math.min(c.maxWidth, Math.max(70, ...lines.map((s) => ctx.measureText(s).width + 24)));
    const h = b.sticker ? 56 : lines.length * 19 + 18;
    const x = Math.max(4, Math.min(width - w - 4, tx - w / 2));
    let y = ty - Math.max(28, 8 * scale + 6) - h;
    // 顶部战报与数据按钮占据固定 HUD 区域，边缘气泡放到名字下方。
    const top = 84;
    const below = y < top;
    if (below) y = Math.max(top, ty + 50);
    const overlaps = () => boxes.some((r) => x < r.x + r.w + 5 && x + w + 5 > r.x && y < r.y + r.h + 5 && y + h + 5 > r.y);
    for (let tries = 0; overlaps() && tries < c.maxBubbles; tries++) y -= h + 8;
    if (y < top || y + h > height - 4 || overlaps() || (below && y < ty + 50)) continue;
    boxes.push({ x, y, w, h });
    ctx.globalAlpha = Math.max(0, Math.min(1, (c.seconds - (time - b.time)) / c.fadeSeconds));
    ctx.fillStyle = '#fff9e9'; ctx.strokeStyle = '#28332f'; ctx.lineWidth = 2;
    const tailX = Math.max(x + 12, Math.min(x + w - 12, tx));
    ctx.beginPath(); ctx.moveTo(tailX - 6, below ? y : y + h);
    ctx.lineTo(tx, below ? ty + 45 : ty - 18);
    ctx.lineTo(tailX + 6, below ? y : y + h); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#28332f';
    lines.forEach((text, i) => ctx.fillText(text, x + w / 2, y + 18 + i * 19));
    if (b.sticker) drawSticker(ctx, b.sticker, x + w / 2 - 3, y + h / 2 + 1);
  }
  ctx.restore(); return boxes;
}

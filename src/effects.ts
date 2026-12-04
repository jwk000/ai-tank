import type { GameConfig } from './config';
import type { Game } from './engine';
import type { Point } from './types';

type BurstKind = 'muzzle' | 'impact' | 'explosion' | 'dash';
interface Particle extends Point {
  vx: number;
  vy: number;
  time: number;
  life: number;
  radius: number;
  smoke: boolean;
  trail?: boolean;
  dash?: boolean;
}
interface Burst extends Point {
  kind: BurstKind;
  angle: number;
  time: number;
}
interface TrackMark extends Point {
  angle: number;
  time: number;
  size: number;
}
/* 特效使用独立随机源与游戏时间，不影响战斗和暂停。 */
class TankEffects {
  c: GameConfig['effects'];
  random: () => number;
  particles: Particle[] = [];
  bursts: Burst[] = [];
  trails = new Map<number, Point>();
  time = 0;
  trackMarks: TrackMark[] = [];
  trackPositions = new Map<number, Point>();
  constructor(config: GameConfig['effects'], random = Math.random) {
    this.c = config;
    this.random = random;
    this.reset();
  }
  reset() {
    this.particles = [];
    this.bursts = [];
    this.trails = new Map();
    this.time = 0;
    this.trackMarks = [];
    this.trackPositions = new Map();
  }
  add(p: Particle) {
    this.particles.push(p);
    if (this.particles.length > this.c.maxParticles) this.particles.shift();
  }
  burst(kind: BurstKind, x: number, y: number, angle: number, time: number) {
    const d = this.c[kind];
    if (!d) return;
    this.bursts.push({ kind, x, y, angle, time });
    if (this.bursts.length > this.c.maxBursts) this.bursts.shift();
    for (let i = 0; i < d.particles; i++) {
      const a = angle + (kind === 'dash' ? Math.PI : 0) + ((this.random() - 0.5) * d.spreadDeg * Math.PI) / 180,
        speed = d.speed * (this.c.minSpeedRatio + (1 - this.c.minSpeedRatio) * this.random());
      this.add({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        time,
        life: d.seconds * (this.c.minLifeRatio + (1 - this.c.minLifeRatio) * this.random()),
        radius: d.particleRadius,
        smoke: false,
        dash: kind === 'dash',
      });
    }
    if (kind !== 'muzzle' && kind !== 'dash')
      for (let i = 0; i < this.c.smoke.count; i++) {
        const a = this.random() * Math.PI * 2,
          speed = this.c.smoke.speed;
        this.add({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          time,
          life: this.c.smoke.seconds,
          radius: this.c.smoke.radius,
          smoke: true,
        });
      }
  }
  update(game: Game) {
    this.time = game.time;
    this.particles = this.particles.filter((p) => game.time - p.time < p.life);
    this.bursts = this.bursts.filter((b) => game.time - b.time < this.c[b.kind].seconds);
    if (game.tanks) {
      const def = this.c.tracks;
      this.trackMarks = this.trackMarks.filter((m) => game.time - m.time < def.seconds);
      for (const t of game.tanks) {
        const prev = this.trackPositions.get(t.id);
        this.trackPositions.set(t.id, { x: t.x, y: t.y });
        if (!t.alive || !prev || game.isConcealed(t) || game.isConcealed({ ...t, ...prev })) continue;
        const dx = t.x - prev.x,
          dy = t.y - prev.y,
          distance = Math.hypot(dx, dy);
        const dashing = t.dashRemaining > 0 ||
          t.dashCooldown > game.c.dash.cooldown - game.c.dash.duration - 1e-9;
        if (distance > (dashing ? Math.max(def.maxSegment, game.c.dash.distance) : def.maxSegment)) continue;
        // 累积不足一个间距的位移，使履带痕迹与帧率无关。
        const count = Math.floor(distance / def.spacing);
        for (let i = 1; i <= count; i++) {
          const x = prev.x + (dx * i * def.spacing) / distance,
            y = prev.y + (dy * i * def.spacing) / distance;
          if (game.isConcealed({ ...t, x, y })) continue;
          this.trackMarks.push({ x, y, angle: t.body, time: game.time, size: game.c.tank.size });
          if (dashing) for (const side of [-1, 1]) this.add({
            x: x - Math.sin(t.dashAngle) * game.c.tank.size * side * 0.65,
            y: y + Math.cos(t.dashAngle) * game.c.tank.size * side * 0.65,
            vx: -Math.cos(t.dashAngle) * this.c.dash.speed,
            vy: -Math.sin(t.dashAngle) * this.c.dash.speed,
            time: game.time, life: this.c.dash.seconds,
            radius: this.c.dash.particleRadius, smoke: false, dash: true,
          });
        }
        this.trackPositions.set(
          t.id,
          count
            ? {
                x: prev.x + (dx * count * def.spacing) / distance,
                y: prev.y + (dy * count * def.spacing) / distance,
              }
            : prev,
        );
      }
      if (this.trackMarks.length > def.maxMarks)
        this.trackMarks.splice(0, this.trackMarks.length - def.maxMarks);
    }
    const active = new Set(game.bullets.map(b => b.id)),
      d = this.c.trail;
    for (const key of this.trails.keys()) if (!active.has(key)) this.trails.delete(key);
    for (const b of game.bullets) {
      let prev = this.trails.get(b.id);
      const maxLength = game.c.weapon.speed * d.seconds;
      // 快照可能首次到达较晚或长时间断流，不重新点亮已过期的历史尾迹。
      if (!prev || Math.hypot(b.x - prev.x, b.y - prev.y) > maxLength) {
        const length = Math.min(b.travel, maxLength);
        prev = { x: b.x - Math.cos(b.angle) * length, y: b.y - Math.sin(b.angle) * length };
      }
      const dx = b.x - prev.x,
        dy = b.y - prev.y,
        distance = Math.hypot(dx, dy);
      const count = Math.min(this.c.maxParticles, Math.floor(distance / d.spacing));
      for (let i = 1; i <= count; i++) {
        const f = (i * d.spacing) / distance,
          a = this.random() * Math.PI * 2;
        this.add({
          x: prev.x + dx * f,
          y: prev.y + dy * f,
          vx: Math.cos(a) * d.drift,
          vy: Math.sin(a) * d.drift,
          time: game.time,
          life: d.seconds,
          radius: d.radius,
          trail: true,
          smoke: false,
        });
      }
      if (count) {
        const f = (count * d.spacing) / distance;
        prev = { x: prev.x + dx * f, y: prev.y + dy * f };
      }
      this.trails.set(b.id, prev);
    }
  }
  drawTracks(ctx: CanvasRenderingContext2D) {
    const d = this.c.tracks;
    ctx.save();
    ctx.fillStyle = d.color;
    for (const m of this.trackMarks) {
      const v = Math.max(0, (this.time - m.time) / d.seconds);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.globalAlpha = d.alpha * (1 - v);
      for (const side of [-1, 1])
        ctx.fillRect(-d.length / 2, side * m.size * d.offsetRatio - d.width / 2, d.length, d.width);
      ctx.restore();
    }
    ctx.restore();
  }
  draw(ctx: CanvasRenderingContext2D) {
    const c = this.c,
      disc = (x: number, y: number, r: number, color: string, alpha: number) => {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      };
    ctx.save();
    // 烟雾绘制在火花下方，保留爆炸亮部。
    for (const p of this.particles.filter((p) => p.smoke)) {
      const age = Math.max(0, this.time - p.time),
        v = age / p.life;
      disc(
        p.x + p.vx * age,
        p.y + p.vy * age,
        p.radius * (1 + v * c.smoke.growth),
        c.smoke.color,
        c.smoke.alpha * (1 - v),
      );
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.bursts) {
      if (b.kind === 'dash') continue;
      const d = c[b.kind],
        v = Math.max(0, (this.time - b.time) / d.seconds),
        fade = 1 - v;
      if (b.kind === 'muzzle') {
        const d = c.muzzle;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.globalAlpha = fade;
        ctx.fillStyle = c.orange;
        ctx.beginPath();
        ctx.moveTo(-d.width / 2, 0);
        ctx.lineTo(d.length / 3, -d.width * fade);
        ctx.lineTo(d.length * fade, 0);
        ctx.lineTo(d.length / 3, d.width * fade);
        ctx.closePath();
        ctx.fill();
        disc((d.length * fade) / 3, 0, d.width * fade, c.white, fade);
        ctx.restore();
      } else {
        const d = c[b.kind];
        const radius = d.radius * (c.startRadiusRatio + (1 - c.startRadiusRatio) * v);
        disc(b.x, b.y, radius, c.orange, fade * c.glowAlpha);
        disc(b.x, b.y, radius * c.coreRatio, c.yellow, fade);
        disc(b.x, b.y, radius * c.coreRatio * c.coreRatio, c.white, fade * fade);
        ctx.globalAlpha = fade;
        ctx.strokeStyle = c.orange;
        ctx.lineWidth = c.shockwaveWidth;
        ctx.beginPath();
        ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const p of this.particles.filter((p) => !p.smoke)) {
      const age = Math.max(0, this.time - p.time),
        v = age / p.life,
        fade = 1 - v;
      const x = p.x + p.vx * age,
        y = p.y + p.vy * age;
      if (p.trail) {
        disc(x, y, p.radius * (1 + v * c.trail.growth), c.orange, fade * c.trail.alpha);
        disc(x, y, p.radius * fade, c.yellow, fade);
      } else {
        ctx.globalAlpha = fade;
        ctx.strokeStyle = p.dash ? c.dash.color : v < c.hotRatio ? c.yellow : c.orange;
        ctx.lineWidth = p.radius;
        ctx.beginPath();
        const tail = p.dash ? c.dash.tailSeconds : c.sparkTailSeconds;
        ctx.moveTo(x - p.vx * tail, y - p.vy * tail);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
export default TankEffects;

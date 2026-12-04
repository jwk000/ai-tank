import { POWERUP_KINDS, WEAPON_POWERUPS, type WeaponKind } from './types';
import { AI_PROFILES, AI_SKILLS, aiSettings, type AIProfile, type AISkill } from './ai';
import type { GameConfig } from './config';
import type {
  Point,
  Rect,
  Tank,
  Pickup,
  PickupKind,
  PickupResult,
  PowerupKind,
  Obstacle,
  Bullet,
  Bounds,
  Input,
  RayHit,
  EventData,
  GameEvent,
  EngineEffect,
} from './types';
const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const turn = (a: number, b: number, speed: number) => a + clamp(angleDiff(b, a), -speed, speed);
const deg = (n: number) => (n * Math.PI) / 180;
function segmentCircle(
  x: number,
  y: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  radius: number,
) {
  const ox = x - cx,
    oy = y - cy,
    a = dx * dx + dy * dy;
  const c = ox * ox + oy * oy - radius * radius;
  if (c <= 0) return 0;
  if (!a) return Infinity;
  const b = 2 * (ox * dx + oy * dy),
    d = b * b - 4 * a * c;
  if (d < 0) return Infinity;
  const t = (-b - Math.sqrt(d)) / (2 * a);
  return t >= 0 && t <= 1 ? t : Infinity;
}
function segmentRect(x: number, y: number, dx: number, dy: number, o: Rect, pad = 0) {
  let low = 0,
    high = 1;
  for (const [p, d, min, max] of [
    [x, dx, o.x - o.w / 2 - pad, o.x + o.w / 2 + pad],
    [y, dy, o.y - o.h / 2 - pad, o.y + o.h / 2 + pad],
  ]) {
    if (Math.abs(d) < Number.EPSILON) {
      if (p < min || p > max) return Infinity;
    } else {
      const a = (min - p) / d,
        b = (max - p) / d;
      low = Math.max(low, Math.min(a, b));
      high = Math.min(high, Math.max(a, b));
      if (low > high) return Infinity;
    }
  }
  return low;
}
function circleRect(x: number, y: number, r: number, o: Rect) {
  return (
    Math.hypot(
      x - clamp(x, o.x - o.w / 2, o.x + o.w / 2),
      y - clamp(y, o.y - o.h / 2, o.y + o.h / 2),
    ) < r
  );
}
function validateConfig(c: GameConfig) {
  const walk = (v: unknown, path = '配置'): void => {
    if (
      typeof v === 'number' &&
      (!Number.isFinite(v) || (v < 0 && !path.includes('steeringAnglesDeg')))
    )
      throw Error(path + ' 必须是有效的非负数');
    if (v && typeof v === 'object') for (const [k, n] of Object.entries(v)) walk(n, path + '.' + k);
  };
  walk(c);
  for (const [v, n] of [
    [c.world.size, '地图大小'],
    [c.tank.size, '坦克大小'],
    [c.tank.hp, '生命'],
    [c.tank.speed, '速度'],
    [c.weapon.reload, '装弹'],
    [c.weapon.speed, '弹速'],
    [c.weapon.range, '射程'],
    [c.gas.interval, '毒气间隔'],
    [c.gas.step, '毒气推进'],
    [c.gas.damageInterval, '毒气伤害间隔'],
    [c.match.shuffleSeconds, '换色间隔'],
    [c.pickups.lifetimeMin, '道具最短存续时间'],
    [c.pickups.lifetimeMax, '道具最长存续时间'],
    [c.pickups.blinkPeriod, '道具闪烁周期'],
    [c.pickups.descentSeconds, '空投下降时间'],
    [c.pickups.noticeSeconds, '补给提示时间'],
    [c.pickups.collectSeconds, '拾取特效时间'],
    [c.ai.pathCell, '寻路网格'],
    [c.simulation.step, '模拟步长'],
  ])
    if (!(Number(v) > 0)) throw Error(n + ' 必须大于 0');
  if (!Number.isInteger(c.match.tanks) || c.match.tanks < 2 || c.match.tanks > 64)
    throw Error('坦克数量需为 2～64 的整数');
  if (
    !Number.isInteger(c.match.teamCount) ||
    c.match.teamCount < 2 ||
    c.match.teamCount > c.presentation.teams.length
  )
    throw Error('阵营数超出颜色配置范围');
  if (!Number.isInteger(c.tank.hp) || c.tank.hp > 50) throw Error('生命值需为 1～50 的整数');
  if (c.world.size <= c.tank.size * 4 || c.world.spawnMargin >= c.world.size / 2)
    throw Error('地图太小或出生边距过大');
  if (c.ai.pathCell < c.tank.size / 2 || c.world.size / c.ai.pathCell > 150)
    throw Error('寻路网格过密');
  if (
    !(c.ai.arrivalTolerance > 0 && c.ai.arrivalTolerance < c.tank.size / 2) ||
    c.ai.safeMarginRatio > 0.25
  )
    throw Error('AI 到达容差或安全区余量比例无效');
  if (
    c.ai.separationDistance < c.tank.size ||
    !Number.isInteger(c.ai.goalSearchRings) ||
    c.ai.goalSearchRings < 1 ||
    !Number.isInteger(c.ai.goalSearchDirections) ||
    c.ai.goalSearchDirections < 1
  )
    throw Error('AI 避让距离或搜索次数无效');
  if (!(c.obstacles.slowMultiplier > 0 && c.obstacles.slowMultiplier <= 1))
    throw Error('可通行障碍统一减速倍率需大于 0 且不超过 1');
  if (!(c.presentation.grassAllyAlpha > 0 && c.presentation.grassAllyAlpha < 1))
    throw Error('草丛己方透明度需大于 0 且小于 1');
  for (const o of Object.values(c.obstacles))
    if (
      typeof o === 'object' &&
      (!Number.isInteger(o.count) || o.count > 200 || o.hp <= 0 || o.width <= 0 || o.height <= 0)
    )
      throw Error('障碍数量、耐久或尺寸无效');
  if (
    !Number.isInteger(c.combat.rampageKills) ||
    c.combat.rampageKills < 2 ||
    c.combat.streakWindow <= 0
  )
    throw Error('连杀阈值需至少为 2，连杀窗口需大于 0');
  if (
    !Array.isArray(c.names.pool) ||
    c.names.pool.some((n) => typeof n !== 'string' || !n.trim()) ||
    new Set(c.names.pool).size < c.match.tanks
  )
    throw Error('名字池需要提供足够的不重复中文名字');
  for (const key of ['masterVolume', 'effectsVolume', 'musicVolume'] as const)
    if (c.audio[key] > 1) throw Error('音量应在 0～1 之间');
  if (
    c.audio.hearingRange <= 0 ||
    !Number.isInteger(c.audio.maxVoices) ||
    c.audio.maxVoices < 1 ||
    c.audio.fadeSeconds <= 0 ||
    c.audio.noiseSeconds <= 0 ||
    c.audio.attackSeconds <= 0 ||
    c.audio.floorGain <= 0
  )
    throw Error('音效范围、声部数量和淡入时长需为正数');
  for (const v of Object.values(c.audio.sounds))
    if (
      ('sample' in v ? v.playbackRate <= 0 : v.frequency <= 0 || v.endFrequency <= 0) ||
      v.seconds <= c.audio.attackSeconds
    )
      throw Error('音效频率或时长无效');
  if (
    c.effects.trail.spacing <= 0 ||
    c.effects.trail.seconds <= 0 ||
    !Number.isInteger(c.effects.maxParticles) ||
    c.effects.maxParticles < 1 ||
    !Number.isInteger(c.effects.maxBursts) ||
    c.effects.maxBursts < 1
  )
    throw Error('粒子间距、寿命与数量上限需为正数');
  if (
    c.effects.tracks.spacing <= 0 ||
    c.effects.tracks.seconds <= 0 ||
    !Number.isInteger(c.effects.tracks.maxMarks) ||
    c.effects.tracks.maxMarks < 1 ||
    c.effects.damageFlash.seconds <= 0
  )
    throw Error('履带间距、寿命、数量上限与红闪时长需为正数');
  if (
    !Number.isInteger(c.powerups.initialCount) ||
    !Number.isInteger(c.powerups.spawnBatch) ||
    !Number.isInteger(c.powerups.maxActive) ||
    c.powerups.maxActive > 100 ||
    c.powerups.boost.speedMultiplier < 1 ||
    c.powerups.rapid.reloadRate < 1 ||
    !Number.isInteger(c.powerups.shield.charges) ||
    c.powerups.shield.charges < 1
  )
    throw Error('随机道具刷新参数或效果无效');
  if (!(c.presentation.viewWidthRatio >= 0.1 && c.presentation.viewWidthRatio <= 1))
    throw Error('视野比例需在 0.1～1 之间');
  if (c.pickups.lifetimeMin > c.pickups.lifetimeMax)
    throw Error('道具最短存续时间不能超过最长存续时间');
  if (c.pickups.blinkSeconds > c.pickups.lifetimeMin)
    throw Error('道具闪烁时间不能超过存续时间');
  for (const value of [c.powerups.flame.seconds, c.powerups.flame.range, c.powerups.flame.interval,
    c.powerups.freeze.seconds, c.powerups.freeze.range, c.powerups.freeze.frozenSeconds,
    c.powerups.explosive.radius, c.powerups.electric.range])
    if (value <= 0) throw Error('子弹效果持续时间、射程与间隔需大于 0');
  for (const kind of ['flame', 'freeze'] as const)
    if (c.powerups[kind].angle <= 0 || c.powerups[kind].angle > 360) throw Error('喷射角度需在 0～360 度之间');
  for (const kind of POWERUP_KINDS)
    if (c.powerups[kind].duration <= 0) throw Error('道具持续时间需大于 0');
  const chat = c.presentation.chatter;
  if (chat.seconds <= 0 || chat.fadeSeconds <= 0 || chat.fadeSeconds > chat.seconds ||
    chat.cooldown < chat.seconds || !Number.isInteger(chat.maxBubbles) || chat.maxBubbles < 1 ||
    chat.textChance > 1 || chat.fontPixels < 8 || chat.maxWidth < 70)
    throw Error('聊天气泡时长、冷却、数量、概率或尺寸无效');
  const face = c.presentation.expressions;
  if (
    !Number.isInteger(face.lowMaxHp) ||
    face.lowMaxHp < 1 ||
    !Number.isInteger(face.highMinHp) ||
    face.highMinHp <= face.lowMaxHp ||
    face.sizePixels <= 0 ||
    face.outlinePixels <= 0
  )
    throw Error('表情血量阈值或显示尺寸无效');
  if (
    !(
      face.intervalSeconds > 0 &&
      face.visibleSeconds > 0 &&
      face.visibleSeconds < face.intervalSeconds &&
      face.topOffsetWorld >= 0 &&
      face.gapPixels >= 0
    )
  )
    throw Error('表情显示间隔、时长或顶部间距无效');
  return true;
}
type AimState = { direction: number; seen: Set<number>; target: Tank | null; until: number };
class Game {
  c: GameConfig;
  seed: number;
  time: number;
  preparationRemaining: number;
  over: boolean;
  events: GameEvent[];
  effects: EngineEffect[];
  bullets: Bullet[];
  nextBulletId = 0;
  obstacles: Obstacle[];
  pickups: Pickup[];
  tanks: Tank[];
  nextShuffle: number;
  allianceAt: number | null;
  gasInset: number;
  nextId: number;
  gridN = 0;
  grid: boolean[] = [];
  playerId = 0;
  humanIds = new Set([0]);
  playerAims = new Map<number, AimState>();
  // 保留单机调用接口，联机吸附状态按坦克分别保存。
  get playerAim() { return this.playerAims.get(0) ?? null; }
  set playerAim(value: AimState | null) {
    if (value) this.playerAims.set(0, value);
    else this.playerAims.delete(0);
  }
  setHumanPlayers(ids: number[]) {
    this.humanIds = new Set(ids);
    this.playerAims.clear();
    for (const t of this.tanks) if (this.humanIds.has(t.id)) {
      t.aiProfile = null;
      t.aiSkill = null;
    }
  }
  leavePlayer(id: number) {
    const t = this.tanks[id];
    if (!t?.alive) return;
    t.hp = 0;
    t.alive = false;
    t.deathTime = this.time;
    t.cause = '离开房间';
    t.spray = null;
    t.vx = t.vy = 0;
    this.playerAims.delete(id);
    this.emit('death', { id, cause: t.cause });
  }

  constructor(config: GameConfig, seed = Date.now()) {
    validateConfig(config);
    this.c = structuredClone(config);
    this.seed = seed >>> 0 || 1;
    this.time = 0;
    this.preparationRemaining = this.c.match.preparationSeconds;
    this.over = false;
    this.events = [];
    this.effects = [];
    this.bullets = [];
    this.obstacles = [];
    this.pickups = [];
    this.tanks = [];
    this.nextShuffle = this.c.match.shuffleSeconds;
    this.allianceAt = null;
    this.gasInset = 0;
    this.nextId = 0;
    this.makeMap();
    this.makeTanks();
    this.assignAI();
    this.shuffle(false);
    // 名字随机过程不改变 AI、出生位置或回归回放使用的随机序列。
    const savedSeed = this.seed,
      names = [...new Set(this.c.names.pool)];
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    this.tanks.forEach((t, i) => (t.name = names[i]));
    this.seed = savedSeed;
    this.spawnSupplies(true);
  }
  rand() {
    let x = this.seed;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.seed = x >>> 0;
    return this.seed / 4294967296;
  }
  between(a: number, b: number) {
    return a + (b - a) * this.rand();
  }
  emit<K extends keyof EventData>(
    type: K,
    ...args: Record<string, never> extends EventData[K]
      ? [data?: EventData[K]]
      : [data: EventData[K]]
  ) {
    this.events.push({ type, time: this.time, ...args[0] } as GameEvent);
  }
  alive() {
    return this.tanks.filter((t) => t.alive);
  }
  isConcealed(t: Tank, observer?: Tank) {
    if (!t.alive) return false;
    let covered = false;
    for (const o of this.obstacles) {
      if (o.type !== 'grass' || o.hp <= 0 ||
        Math.abs(t.x - o.x) > o.w / 2 || Math.abs(t.y - o.y) > o.h / 2) continue;
      covered = true;
      // 不传观察者时只检查草丛覆盖；同草丛的存活观察者可以看见目标。
      if (observer?.alive && Math.abs(observer.x - o.x) <= o.w / 2 &&
        Math.abs(observer.y - o.y) <= o.h / 2) return false;
    }
    return covered;
  }
  tankOpacity(t: Tank) {
    if (!this.isConcealed(t)) return 1;
    return t.id === this.playerId || t.team === this.tanks[this.playerId].team || !this.isConcealed(t, this.tanks[this.playerId])
      ? this.c.presentation.grassAllyAlpha : 0;
  }
  forgetConcealed(t: Tank) {
    const lostAttack = t.target !== null && this.isConcealed(this.tanks[t.target], t);
    const lostFollow = t.followTarget !== null && this.isConcealed(this.tanks[t.followTarget], t);
    if (!lostAttack && !lostFollow) return;
    t.target = t.followTarget = null;
    t.goal = null;
    t.path = [];
    t.nextThink = t.nextPath = 0;
    t.aim = t.angle;
    if (lostAttack) {
      t.shotAt = null;
      t.lockedUntil = Math.min(t.lockedUntil, this.time);
    }
  }
  safe(p: Point, margin = 0, inset = this.gasInset) {
    const z = this.c.world.size;
    return (
      inset < z / 2 &&
      p.x >= inset + margin &&
      p.y >= inset + margin &&
      p.x <= z - inset - margin &&
      p.y <= z - inset - margin
    );
  }
  makeMap() {
    const c = this.c,
      z = c.world.size,
      spawnSeed = this.seed;
    this.seed = c.world.layoutSeed >>> 0 || 1;
    for (const [type, def] of Object.entries(c.obstacles)) {
      if (typeof def !== 'object') continue;
      let made = 0;
      for (let i = 0; i < c.world.placementAttempts && made < def.count; i++) {
        let w = def.width,
          h = def.height;
        if (type === 'wall' && this.rand() < 0.5) [w, h] = [h, w];
        const o = {
          id: this.nextId++,
          type,
          x: this.between(c.world.spawnMargin, z - c.world.spawnMargin),
          y: this.between(c.world.spawnMargin, z - c.world.spawnMargin),
          w,
          h,
          hp: def.hp,
          maxHp: def.hp,
          solid: def.solid,
          destructible: def.destructible !== false,
        };
        const center = {
          x: z / 2,
          y: z / 2,
          w: c.world.centerClearSize,
          h: c.world.centerClearSize,
        };
        if (
          def.solid &&
          Math.abs(o.x - center.x) < (o.w + center.w) / 2 &&
          Math.abs(o.y - center.y) < (o.h + center.h) / 2
        )
          continue;
        if (
          this.obstacles.some(
            (q) =>
              Math.abs(q.x - o.x) < (q.w + o.w) / 2 + c.obstacles.gap &&
              Math.abs(q.y - o.y) < (q.h + o.h) / 2 + c.obstacles.gap,
          )
        )
          continue;
        this.obstacles.push(o);
        made++;
      }
    }
    this.seed = spawnSeed;
    this.buildGrid();
  }

  makeTanks() {
    const c = this.c,
      z = c.world.size,
      r = c.tank.size / 2;
    for (let id = 0; id < c.match.tanks; id++) {
      let p: Point | null = null;
      for (let i = 0; i < c.world.placementAttempts; i++) {
        p = {
          x: this.between(c.world.spawnMargin, z - c.world.spawnMargin),
          y: this.between(c.world.spawnMargin, z - c.world.spawnMargin),
        };
        const separation =
          i < c.world.placementAttempts / 2
            ? c.world.spawnSeparation
            : c.tank.size + c.obstacles.gap;
        if (
          this.free(p.x, p.y, r) &&
          this.tanks.every((t) => dist(p!, t) > separation) &&
          this.pickups.every((q) => dist(p!, q) > r + c.pickups.radius) &&
          this.path(p, { x: z / 2, y: z / 2 }).length
        )
          break;
        p = null;
      }
      if (!p) throw Error('地图空间不足，无法生成全部坦克；请降低数量或障碍密度');
      const angle = this.between(0, TAU);
      this.tanks.push({
        id,
        name: '',
        aiProfile: null,
        aiSkill: null,
        ...p,
        hp: c.tank.hp,
        alive: true,
        team: 0,
        angle,
        body: angle,
        vx: 0,
        vy: 0,
        reload: 0,
        shotAt: null,
        lockedUntil: 0,
        stunUntil: 0,
        frozenUntil: 0,
        weaponKind: null,
        weaponUntil: 0,
        spray: null,
        boostUntil: 0,
        rapidUntil: 0,
        shieldUntil: 0,
        shieldCharges: 0,
        gasTime: 0,
        score: 0,
        hits: 0,
        kills: 0,
        streak: 0,
        lastKillTime: null,
        shots: 0,
        candies: 0,
        deathTime: null,
        cause: '',
        nextThink: this.between(c.ai.reactionMin, c.ai.reactionMax),
        nextPath: 0,
        path: [],
        goal: null,
        target: null,
        followTarget: null,
        aim: angle,
        moveX: 0,
        moveY: 0,
        wanderAt: 0,
        checkAt: c.ai.stuckSeconds,
        lastX: p.x,
        lastY: p.y,
        orbit: this.rand() < 0.5 ? -1 : 1,
      });
    }
  }
  assignAI() {
    const profiles: AIProfile[] = [], skills: AISkill[] = [];
    const draw = <T>(deck: T[], choices: T[]): T => {
      if (!deck.length) {
        deck.push(...choices);
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(this.rand() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
      }
      return deck.pop()!;
    };
    for (const t of this.tanks) {
      if (t.id === 0) continue;
      t.aiProfile = draw(profiles, Object.keys(AI_PROFILES) as AIProfile[]);
      t.aiSkill = draw(skills, Object.keys(AI_SKILLS) as AISkill[]);
    }
  }
  hasPowerup(t: Tank, type: string) {
    if (WEAPON_POWERUPS.includes(type as WeaponKind))
      return t.weaponKind === type && this.time < t.weaponUntil;
    return (
      this.time < t[(type + 'Until') as 'boostUntil' | 'rapidUntil' | 'shieldUntil'] &&
      (type !== 'shield' || t.shieldCharges > 0)
    );
  }
  speed(t: Tank) {
    return (
      this.c.tank.speed * (this.hasPowerup(t, 'boost') ? this.c.powerups.boost.speedMultiplier : 1)
    );
  }
  reloadSeconds(t: Tank) {
    const boosted = Math.max(0, t.rapidUntil - this.time),
      rate = this.c.powerups.rapid.reloadRate;
    return t.reload <= boosted * rate ? t.reload / rate : boosted + t.reload - boosted * rate;
  }
  pickupReady(p: Pickup) {
    return p.active && this.time >= p.landAt && this.time < p.expiresAt;
  }
  pickupOpacity(p: Pickup) {
    if (!p.active || this.time >= p.expiresAt) return 0;
    const blinkAt = p.expiresAt - this.c.pickups.blinkSeconds;
    if (this.time < p.landAt || this.time <= blinkAt) return 1;
    const phase = (this.time - blinkAt) / this.c.pickups.blinkPeriod;
    return 0.625 + 0.375 * Math.cos(phase * Math.PI * 2);
  }
  spawnSupplies(initial = false) {
    this.pickups = this.pickups.filter((p) => p.active && this.time < p.expiresAt);
    const c = this.c;
    const made = this.spawnPickups(c.pickups.bananaCount, ['banana'])
      + this.spawnPickups(c.pickups.candyCount, ['candy'])
      + this.spawnPickups(c.pickups.mysteryCount, ['mystery'])
      + this.spawnPickups(c.pickups.bombCount, ['bomb'])
      + this.spawnPowerups(initial ? c.powerups.initialCount : c.powerups.spawnBatch);
    if (initial) {
      for (const p of this.pickups) {
        p.expiresAt -= p.landAt - p.spawnedAt;
        p.landAt = p.spawnedAt;
      }
    } else if (made > 0) this.emit('supply');
  }
  spawnPowerups(count: number) {
    return this.spawnPickups(count, [...POWERUP_KINDS], this.c.powerups.maxActive);
  }
  spawnPickups(count: number, types: PickupKind[], maxActive = Infinity) {
    const c = this.c, p = c.powerups;
    const room = maxActive - this.pickups.filter((q) => q.active && types.includes(q.type)).length;
    const lo = this.gasInset + Math.max(p.spawnMargin, c.tank.size / 2 + c.pickups.radius),
      hi = c.world.size - lo;
    if (hi <= lo) return 0;
    let made = 0;
    const separation = types.includes('banana') || types.includes('candy') ? c.pickups.separation : p.separation;
    for (let i = 0; i < p.spawnAttempts && made < Math.min(count, room); i++) {
      const landAt = this.time + c.pickups.descentSeconds;
      const q: Pickup = {
        id: this.nextId++,
        type: types[Math.floor(this.rand() * types.length)],
        x: this.between(lo, hi),
        y: this.between(lo, hi),
        active: true,
        spawnedAt: this.time,
        landAt,
        expiresAt: landAt + this.between(c.pickups.lifetimeMin, c.pickups.lifetimeMax),
      };
      if (
        !this.free(q.x, q.y, c.tank.size / 2 + c.pickups.radius) ||
        this.pickups.some((v) => v.active && dist(q, v) < separation) ||
        this.alive().some((t) => dist(t, q) < separation)
      ) continue;
      if (!this.path({ x: c.world.size / 2, y: c.world.size / 2 }, q).length) continue;
      this.pickups.push(q);
      made++;
    }
    return made;
  }
  collectPowerup(t: Tank, p: Pickup) {
    const d = this.c.powerups[p.type as PowerupKind];
    if (!d || typeof d !== 'object') return false;
    p.active = false;
    if (WEAPON_POWERUPS.includes(p.type as WeaponKind)) {
      if (t.weaponKind !== p.type) t.spray = null;
      t.weaponKind = p.type as WeaponKind;
      t.weaponUntil = this.time + d.duration;
      t.nextThink = t.nextPath = 0;
    } else t[(p.type + 'Until') as 'boostUntil' | 'rapidUntil' | 'shieldUntil'] = this.time + d.duration;
    if (p.type === 'shield') t.shieldCharges = this.c.powerups.shield.charges;
    this.emit('powerup', { id: t.id, kind: p.type as PowerupKind });
    return true;
  }
  flankGoal(t: Tank, target: Tank, cover: Rect, bounds: Bounds) {
    const gap = this.c.tank.size / 2 + this.c.ai.coverClearance,
      candidates = [];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const p = { x: cover.x + sx * (cover.w / 2 + gap), y: cover.y + sy * (cover.h / 2 + gap) };
        if (
          p.x < bounds.lo ||
          p.x > bounds.hi ||
          p.y < bounds.lo ||
          p.y > bounds.hi ||
          !this.free(p.x, p.y, this.c.tank.size / 2)
        )
          continue;
        const hit = this.ray(p.x, p.y, target.x - p.x, target.y - p.y, t.id, true, 'ai');
        if (hit?.object === target) candidates.push(p);
      }
    candidates.sort((u, v) => dist(t, u) - dist(t, v));
    return candidates.find((p) => this.path(t, p).length) || null;
  }
  free(x: number, y: number, r: number, ignore: Tank | null = null, withTanks = false, perception = false) {
    const z = this.c.world.size;
    return (
      x >= r &&
      y >= r &&
      x <= z - r &&
      y <= z - r &&
      !this.obstacles.some((o) => o.hp > 0 && o.solid && circleRect(x, y, r, o)) &&
      (!withTanks ||
        !this.tanks.some(
          (t) => t !== ignore && t.alive && (!perception || !this.isConcealed(t, ignore ?? undefined)) && Math.hypot(t.x - x, t.y - y) < r + this.c.tank.size / 2,
        ))
    );
  }
  buildGrid() {
    const s = this.c.ai.pathCell;
    this.gridN = Math.ceil(this.c.world.size / s);
    this.grid = [];
    for (let y = 0; y < this.gridN; y++)
      for (let x = 0; x < this.gridN; x++)
        this.grid.push(this.free((x + 0.5) * s, (y + 0.5) * s, this.c.tank.size / 2));
  }
  path(from: Point, to: Point): Point[] {
    if (this.clearRoute(from, to)) return [{ x: to.x, y: to.y }];
    const n = this.gridN,
      s = this.c.ai.pathCell,
      index = (p: Point) =>
        clamp(Math.floor(p.y / s), 0, n - 1) * n + clamp(Math.floor(p.x / s), 0, n - 1);
    const start = index(from);
    let end = index(to);
    if (!this.grid[end]) {
      let best = Infinity;
      for (let k = 0; k < this.grid.length; k++)
        if (this.grid[k]) {
          const d = Math.hypot(((k % n) + 0.5) * s - to.x, (Math.floor(k / n) + 0.5) * s - to.y);
          if (d < best) {
            best = d;
            end = k;
          }
        }
    }
    if (start === end) return [{ x: to.x, y: to.y }];
    const g = new Map([[start, 0]]),
      parent = new Map<number, number>(),
      open = [start],
      closed = new Set();
    const heuristic = (k: number) =>
      Math.abs((k % n) - (end % n)) + Math.abs(Math.floor(k / n) - Math.floor(end / n));
    while (open.length) {
      let best = 0;
      for (let i = 1; i < open.length; i++)
        if (g.get(open[i])! + heuristic(open[i]) < g.get(open[best])! + heuristic(open[best]))
          best = i;
      const cur = open.splice(best, 1)[0];
      if (cur === end) {
        const result = [];
        let k = end;
        while (k !== start) {
          result.push({ x: ((k % n) + 0.5) * s, y: (Math.floor(k / n) + 0.5) * s });
          k = parent.get(k)!;
        }
        result.reverse();
        if (this.clearRoute(result[result.length - 1], to)) result.push({ x: to.x, y: to.y });
        return result;
      }
      closed.add(cur);
      const x = cur % n,
        y = Math.floor(cur / n);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx,
          ny = y + dy,
          k = ny * n + nx;
        if (nx < 0 || ny < 0 || nx >= n || ny >= n || !this.grid[k] || closed.has(k)) continue;
        const cost = g.get(cur)! + 1;
        if (cost < (g.get(k) ?? Infinity)) {
          g.set(k, cost);
          parent.set(k, cur);
          if (!open.includes(k)) open.push(k);
        }
      }
    }
    return [];
  }
  clearRoute(from: Point, to: Point) {
    const r = this.c.tank.size / 2;
    return (
      this.free(to.x, to.y, r) &&
      !this.obstacles.some(
        (o) =>
          o.hp > 0 &&
          o.solid &&
          segmentRect(from.x, from.y, to.x - from.x, to.y - from.y, o, r) !== Infinity,
      )
    );
  }
  shuffle(announce = true) {
    const living = this.alive(),
      colors = Math.min(this.c.match.teamCount, living.length);
    for (let i = living.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [living[i], living[j]] = [living[j], living[i]];
    }
    living.forEach((t, i) => {
      t.team = i % colors;
      t.target = null;
      t.followTarget = null;
      t.path = [];
      t.goal = null;
      t.nextPath = 0;
      t.dodgeBullet = undefined;
      t.dodgeAt = undefined;
      t.nextThink = this.time + this.between(this.c.ai.reactionMin, this.c.ai.reactionMax)
        * aiSettings(this.c, t).skill.reaction;
    });
    this.allianceAt = null;
    if (announce) this.emit('shuffle');
  }
  requestShot(t: Tank) {
    if (
      this.preparationRemaining > 0 ||
      !t.alive || t.hp <= 0 ||
      this.time < t.frozenUntil || !!t.spray ||
      t.reload > 0 ||
      t.shotAt !== null ||
      this.time < t.stunUntil ||
      this.time < t.lockedUntil
    )
      return false;
    t.shotAt = this.time + this.c.tank.shotStopBefore;
    t.lockedUntil = t.shotAt + this.c.tank.shotStopAfter;
    t.vx = t.vy = 0;
    return true;
  }
  fire(t: Tank) {
    if (this.preparationRemaining > 0 || !t.alive || t.hp <= 0 || this.time < t.frozenUntil || this.time < t.stunUntil) return;
    const c = this.c,
      kind = this.weaponKind(t),
      offset = c.tank.size / 2 + c.weapon.width / 2;
    if (kind === 'flame' || kind === 'freeze') {
      t.spray = { kind, until: this.time + c.powerups[kind].seconds, nextHit: new Map() };
      this.updateSpray(t);
    } else if (kind === 'electric') {
      this.areaDamage(t, t, c.powerups.electric.range, c.powerups.electric.damage);
      this.effects.push({ type: 'electric', x: t.x, y: t.y, radius: c.powerups.electric.range, life: c.presentation.effectSeconds });
    } else this.bullets.push({
      id: this.nextBulletId++,
      explosive: kind === 'explosive',
      x: t.x + Math.cos(t.angle) * offset,
      y: t.y + Math.sin(t.angle) * offset,
      angle: t.angle,
      owner: t.id,
      travel: 0,
    });
    t.reload = c.weapon.reload;
    t.shotAt = null;
    t.shots++;
    this.emit('shot', {
      id: t.id,
      x: t.x + Math.cos(t.angle) * offset,
      y: t.y + Math.sin(t.angle) * offset,
      angle: t.angle,
    });
    this.effects.push({
      type: 'muzzle',
      x: t.x + Math.cos(t.angle) * offset,
      y: t.y + Math.sin(t.angle) * offset,
      life: c.presentation.effectSeconds,
      team: t.team,
    });
  }
  weaponKind(t: Tank) {
    return this.time < t.weaponUntil ? t.weaponKind : null;
  }
  attackRange(t: Tank) {
    const kind = this.weaponKind(t);
    return kind && kind !== 'explosive' ? this.c.powerups[kind].range : this.c.weapon.range;
  }
  areaClear(from: Point, target: Point) {
    return !this.obstacles.some((o) => o.hp > 0 && o.type !== 'grass' &&
      segmentRect(from.x, from.y, target.x - from.x, target.y - from.y, o) !== Infinity);
  }
  proximityHit(b: Bullet, dx: number, dy: number, target: Tank, limit: number) {
    const radius = this.c.powerups.explosive.radius;
    const entry = segmentCircle(b.x, b.y, dx, dy, target.x, target.y, radius);
    if (entry >= limit) return Infinity;
    const clearAt = (at: number) => {
      const point = { x: b.x + dx * at, y: b.y + dy * at };
      return dist(point, target) <= radius + 1e-9 && this.areaClear(point, target);
    };
    if (clearAt(entry)) return entry;
    const candidates: number[] = [];
    // 视线遮挡仅在越过障碍角点射线时变化，检查这些边界以免大步长漏掉墙边近炸。
    for (const o of this.obstacles) {
      if (o.hp <= 0 || o.type === 'grass') continue;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const cx = o.x + sx * o.w / 2 - target.x, cy = o.y + sy * o.h / 2 - target.y;
        const cross = dx * cy - dy * cx;
        if (Math.abs(cross) < 1e-12) continue;
        const at = ((target.y - b.y) * -cx + (target.x - b.x) * cy) / cross;
        // 略过恰好接触角点的闭区间边界，距离误差小于百万分之一米。
        const after = at + 1e-7 / Math.max(1, Math.hypot(dx, dy));
        if (after >= entry && after <= 1 && after < limit) candidates.push(after);
      }
    }
    candidates.sort((a, b) => a - b);
    return candidates.find(clearAt) ?? Infinity;
  }
  areaDamage(owner: Tank, center: Point, radius: number, damage: number) {
    for (const target of this.tanks)
      if (target.alive && target.hp > 0 && target.team !== owner.team &&
        dist(center, target) <= radius + 1e-9 && this.areaClear(center, target))
        this.hurt(target, damage, owner);
  }
  updateSpray(t: Tank) {
    const spray = t.spray;
    if (!spray) return;
    if (!t.alive || t.hp <= 0 || this.time < t.frozenUntil || this.time < t.stunUntil || this.time >= spray.until - 1e-9) {
      t.spray = null;
      return;
    }
    const def = this.c.powerups[spray.kind];
    for (const target of this.tanks) {
      if (!target.alive || target.hp <= 0 || target.team === t.team ||
        this.time + 1e-9 < (spray.nextHit.get(target.id) ?? -Infinity) ||
        dist(t, target) > def.range + 1e-9 ||
        Math.abs(angleDiff(Math.atan2(target.y - t.y, target.x - t.x), t.angle)) > deg(def.angle / 2) + 1e-9 ||
        !this.areaClear(t, target)) continue;
      spray.nextHit.set(target.id, spray.kind === 'freeze' ? Infinity : this.time + this.c.powerups.flame.interval);
      const hp = target.hp;
      this.hurt(target, def.damage, t);
      if (spray.kind === 'freeze' && target.hp < hp && target.hp > 0) {
        target.frozenUntil = this.time + this.c.powerups.freeze.frozenSeconds;
        target.spray = null;
        target.shotAt = null;
        target.vx = target.vy = 0;
        this.playerAims.delete(target.id);
      }
    }
  }
  ray(
    x: number,
    y: number,
    dx: number,
    dy: number,
    owner: number,
    includePickups = true,
    perception: 'physical' | 'player' | 'ai' = 'physical',
  ): RayHit | null {
    let hit: RayHit | null = null,
      at = Infinity;
    const r = this.c.weapon.width / 2;
    const consider = <K extends RayHit['kind']>(
      object: Extract<RayHit, { kind: K }>['object'],
      kind: K,
      t: number,
    ) => {
      if (t < at) {
        at = t;
        hit = { object, kind, t } as RayHit;
      }
    };
    for (const t of this.tanks)
      if (t.alive && t.hp > 0 && t.id !== owner &&
        (perception === 'physical' || !this.isConcealed(t, this.tanks[owner]) ||
          (perception === 'player' && t.team === this.tanks[owner].team)))
        consider(t, 'tank', segmentCircle(x, y, dx, dy, t.x, t.y, this.c.tank.size / 2 + r));
    for (const o of this.obstacles)
      if (o.hp > 0 && o.type !== 'grass') consider(o, 'obstacle', segmentRect(x, y, dx, dy, o, r));
    if (includePickups)
      for (const p of this.pickups)
        if (this.pickupReady(p))
          consider(p, 'pickup', segmentCircle(x, y, dx, dy, p.x, p.y, this.c.pickups.radius + r));
    return hit;
  }
  hurt(t: Tank, damage: number, source: Tank | null = null) {
    if (!t.alive || t.hp <= 0) return;
    if (source && this.hasPowerup(t, 'shield')) {
      t.shieldCharges--;
      this.emit('shield', { id: t.id, x: t.x, y: t.y });
      return;
    }
    t.hp = Math.max(0, t.hp - damage);
    t.cause = source ? '炮击' : '毒气';
    if (source) {
      source.score += this.c.weapon.hitScore;
      source.hits++;
      this.emit('hit', { id: source.id, target: t.id, lethal: t.hp === 0 });
    }
    if (t.hp === 0 && source) {
      source.score += this.c.weapon.killScore;
      source.kills++;
      t.killedBy = source.id;
      this.emit('kill', { id: source.id, target: t.id, x: t.x, y: t.y });
      if (source.alive && source.hp > 0) {
        source.streak =
          source.lastKillTime !== null &&
          this.time - source.lastKillTime <= this.c.combat.streakWindow
            ? source.streak + 1
            : 1;
        source.lastKillTime = this.time;
        if (source.streak >= this.c.combat.rampageKills)
          this.emit('rampage', { id: source.id, streak: source.streak });
      }
    }
    if (t.hp === 0) {
      t.spray = null;
      t.streak = 0;
      t.lastKillTime = null;
    }
    this.effects.push({
      type: 'hit',
      x: t.x,
      y: t.y,
      life: this.c.presentation.effectSeconds,
      team: t.team,
    });
  }
  chooseAI(t: Tank) {
    this.forgetConcealed(t);
    t.followTarget = null;
    const c = this.c,
      a = c.ai,
      z = c.world.size,
      style = aiSettings(c, t),
      others = this.alive().filter((q) => q.team !== t.team && !this.isConcealed(q, t));
    const visible = others.filter(
      (q) =>
        dist(t, q) <= c.weapon.range &&
        this.ray(t.x, t.y, q.x - t.x, q.y - t.y, t.id, true, 'ai')?.object === q,
    );
    const target = (visible.length ? visible : others).sort(
      (u, v) =>
        u.hp * a.targetHealthWeight +
        dist(u, t) * a.targetDistanceWeight -
        (v.hp * a.targetHealthWeight + dist(v, t) * a.targetDistanceWeight),
    )[0];
    t.target = target?.id ?? null;
    const future = Math.min(z / 2, this.gasInset + c.gas.step);
    // 下一轮安全区完全消失时，继续在当前区域战斗。
    const planningInset = z - 2 * future > c.tank.size ? future : this.gasInset;
    const side = z - 2 * planningInset,
      margin = Math.min(
        a.safeMargin,
        Math.max(c.tank.size / 2 + a.arrivalTolerance, side * a.safeMarginRatio),
        side / 4,
      );
    const bounds = { lo: planningInset + margin, hi: z - planningInset - margin };
    const reposition = !this.safe(t, Math.max(0, margin - a.arrivalTolerance), planningInset);
    const untilShrink = c.gas.interval - (this.time % c.gas.interval);
    const urgent =
      this.gasInset < z / 2 &&
      (!this.safe(t) ||
        (future < z / 2 &&
          !this.safe(t, 0, future) &&
          untilShrink <= c.tank.shotStopBefore + c.tank.shotStopAfter + a.decisionInterval));
    let goal: Point | null = null;
    if (reposition)
      goal = { x: clamp(t.x, bounds.lo, bounds.hi), y: clamp(t.y, bounds.lo, bounds.hi) };
    if (!goal && t.hp < c.tank.hp && t.hp <= style.lowHp) {
      const sweets = this.pickups.filter(
        (p) =>
          this.pickupReady(p) &&
          p.type === 'candy' &&
          this.safe(p, 0, planningInset) &&
          dist(p, t) < a.healSearchRange,
      );
      sweets.sort((u, v) => this.candyCost(u, t, others) - this.candyCost(v, t, others));
      if (sweets.length && this.candyCost(sweets[0], t, others) < a.healSearchRange)
        goal = { x: sweets[0].x, y: sweets[0].y };
    }
    const closeWeapon = this.weaponKind(t);
    if (closeWeapon && closeWeapon !== 'explosive') {
      style.max = Math.min(style.max, this.attackRange(t) * 0.8);
      style.min = Math.min(style.min, style.max * 0.5);
    }
    const distance = target ? dist(t, target) : Infinity;
    const crowded = others.filter((q) => dist(q, t) < a.crowdedRadius).length >= style.crowd;
    const retreat = !!target && (distance < style.min || crowded ||
      (t.hp <= style.lowHp && distance < style.max) ||
      (t.aiProfile === 'skirmisher' && t.reload > 0));
    const retreatGoal = () => ({
      x: t.x + (t.x - target!.x) / (distance || 1) * a.retreatDistance,
      y: t.y + (t.y - target!.y) / (distance || 1) * a.retreatDistance,
    });
    if (!goal && retreat && (t.aiProfile === 'survivor' || t.aiProfile === 'follower' ||
      (t.aiProfile === 'skirmisher' && t.reload > 0)))
      goal = retreatGoal();
    if (!goal && t.aiProfile === 'follower') {
      const ally = this.alive().filter((q) => q !== t && q.team === t.team && !this.isConcealed(q, t))
        .sort((u, v) => dist(t, u) - dist(t, v))[0];
      if (ally) {
        t.followTarget = ally.id;
        goal = { x: ally.x - Math.cos(ally.body) * 14, y: ally.y - Math.sin(ally.body) * 14 };
      }
    }
    if (!goal && (t.aiProfile === 'scavenger' || !target || distance > style.min)) {
      const bonuses = this.pickups.filter(
        (p) =>
          this.pickupReady(p) &&
          ([...POWERUP_KINDS, 'mystery'].includes(p.type) ||
            (t.aiProfile === 'scavenger' && p.type === 'candy' && t.hp < c.tank.hp)) &&
          !this.hasPowerup(t, p.type) &&
          this.safe(p, 0, planningInset) &&
          dist(p, t) < style.search,
      );
      bonuses.sort((u, v) => this.candyCost(u, t, others) - this.candyCost(v, t, others));
      if (bonuses.length && this.candyCost(bonuses[0], t, others) < style.search)
        goal = { x: bonuses[0].x, y: bonuses[0].y };
    }
    if (!goal && target) {
      const cover = this.ray(t.x, t.y, target.x - t.x, target.y - t.y, t.id, true, 'ai');
      if (cover?.kind === 'obstacle' && cover.object.destructible === false)
        goal = this.flankGoal(t, target, cover.object, bounds);
    }
    if (!goal && target) {
      const d = dist(t, target),
        dx = (t.x - target.x) / (d || 1),
        dy = (t.y - target.y) / (d || 1);
      if (retreat) goal = retreatGoal();
      else if (d > style.max)
        goal = { x: target.x + dx * style.max, y: target.y + dy * style.max };
      else if (t.aiProfile === 'sniper' && visible.includes(target)) goal = { x: t.x, y: t.y };
      else {
        const orbit = Math.floor(this.time / a.orbitSeconds) % 2 ? t.orbit : -t.orbit;
        goal = { x: t.x - dy * a.retreatDistance * orbit, y: t.y + dx * a.retreatDistance * orbit };
      }
    }
    if (!goal && (this.time >= t.wanderAt || !t.goal)) {
      goal = { x: this.between(bounds.lo, bounds.hi), y: this.between(bounds.lo, bounds.hi) };
      t.wanderAt = this.time + a.wanderSeconds;
    }
    if (goal) {
      goal.x = clamp(goal.x, bounds.lo, bounds.hi);
      goal.y = clamp(goal.y, bounds.lo, bounds.hi);
      if (
        this.time >= t.nextPath ||
        t.aiProfile === 'follower' ||
        !t.goal ||
        (reposition && !this.safe(t.goal, Math.max(0, margin - a.arrivalTolerance), planningInset))
      ) {
        t.goal = this.spacedGoal(t, goal, bounds);
        t.path = this.path(t, t.goal);
        t.nextPath = this.time + a.repathInterval;
      }
    }
    t.urgent = urgent;
    if (target) {
      const flight = closeWeapon && closeWeapon !== 'explosive' ? 0 : dist(t, target) / c.weapon.speed * style.skill.lead;
      t.aim =
        Math.atan2(target.y + target.vy * flight - t.y, target.x + target.vx * flight - t.x) +
        deg(this.between(-a.aimErrorDeg, a.aimErrorDeg) * style.skill.error);
    }
  }
  spacedGoal(t: Tank, goal: Point, bounds: Bounds) {
    const a = this.c.ai,
      neighbors = this.alive().filter((q) => q !== t && !this.isConcealed(q, t)),
      candidates = [goal];
    for (let ring = 1; ring <= a.goalSearchRings; ring++)
      for (let i = 0; i < a.goalSearchDirections; i++) {
        const angle = TAU * (i / a.goalSearchDirections + t.id / this.c.match.tanks),
          radius = (a.goalSearchRadius * ring) / a.goalSearchRings;
        candidates.push({
          x: clamp(goal.x + Math.cos(angle) * radius, bounds.lo, bounds.hi),
          y: clamp(goal.y + Math.sin(angle) * radius, bounds.lo, bounds.hi),
        });
      }
    let best: Point | null = null,
      bestCost = Infinity;
    for (const p of candidates) {
      if (!this.free(p.x, p.y, this.c.tank.size / 2, t, true, true)) continue;
      let cost = dist(p, goal);
      for (const q of neighbors) {
        const gap = Math.min(dist(p, q), q.goal ? dist(p, q.goal) : Infinity);
        cost += Math.max(0, a.separationDistance - gap) * a.separationWeight;
      }
      if (cost < bestCost) {
        best = p;
        bestCost = cost;
      }
    }
    // 决赛圈没有空位时保持当前位置，不能挤入其他坦克。
    return best || { x: t.x, y: t.y };
  }
  steer(t: Tank, mx: number, my: number, dt: number) {
    const a = this.c.ai,
      desired = Math.atan2(my, mx),
      r = this.c.tank.size / 2;
    const neighbors = this.alive().filter((q) => q !== t && !this.isConcealed(q, t) && dist(q, t) < a.separationDistance);
    if (!neighbors.length) return this.move(t, mx, my, dt);
    let best: Point | null = null,
      bestScore = -Infinity;
    for (const offset of [0, ...a.steeringAnglesDeg]) {
      const angle = desired + deg(offset * t.orbit),
        dx = Math.cos(angle),
        dy = Math.sin(angle),
        step = this.speed(t) * dt;
      const next = { x: t.x + dx * step, y: t.y + dy * step };
      if (!this.free(next.x, next.y, r, t, true, true) || (this.safe(t) && !this.safe(next))) continue;
      let score = dx * Math.cos(desired) + dy * Math.sin(desired);
      for (const q of neighbors) {
        const d = dist(t, q);
        if (d > 0)
          score +=
            (((t.x - q.x) * dx + (t.y - q.y) * dy) / d) *
            a.separationWeight *
            (1 - d / a.separationDistance);
        const ahead = {
          x: t.x + dx * this.speed(t) * a.avoidanceLookahead,
          y: t.y + dy * this.speed(t) * a.avoidanceLookahead,
        };
        if (
          segmentCircle(t.x, t.y, ahead.x - t.x, ahead.y - t.y, q.x, q.y, this.c.tank.size) <
          Infinity
        )
          score -= a.separationWeight;
      }
      if (score > bestScore) {
        bestScore = score;
        best = { x: dx, y: dy };
      }
    }
    return best ? this.move(t, best.x, best.y, dt) : this.move(t, 0, 0, dt);
  }
  candyCost(p: Point, t: Tank, enemies: Tank[]) {
    return (
      dist(p, t) +
      enemies.filter((e) => dist(e, p) < this.c.ai.crowdedRadius).length * this.c.ai.threatPenalty
        * aiSettings(this.c, t).threat
    );
  }
  move(t: Tank, dx: number, dy: number, dt: number) {
    if (this.preparationRemaining > 0 || this.time < t.frozenUntil) return false;
    const c = this.c,
      r = c.tank.size / 2,
      len = Math.hypot(dx, dy);
    if (!len) {
      t.vx = t.vy = 0;
      return false;
    }
    let speed = this.speed(t);
    if (this.obstacles.some((o) => o.hp > 0 && !o.solid && circleRect(t.x, t.y, r, o)))
      speed *= c.obstacles.slowMultiplier;
    dx = (dx / len) * speed * dt;
    dy = (dy / len) * speed * dt;
    const ox = t.x,
      oy = t.y;
    if (this.free(t.x + dx, t.y + dy, r, t, true)) {
      t.x += dx;
      t.y += dy;
    } else {
      if (this.free(t.x + dx, t.y, r, t, true)) t.x += dx;
      if (this.free(t.x, t.y + dy, r, t, true)) t.y += dy;
    }
    t.vx = (t.x - ox) / dt;
    t.vy = (t.y - oy) / dt;
    if (t.vx || t.vy) t.body = Math.atan2(t.vy, t.vx);
    return Math.hypot(t.x - ox, t.y - oy) > Number.EPSILON;
  }
  aimTargetAngle(t: Tank, target: Tank) {
    if (!target.alive || target.hp <= 0 || target.team === t.team || this.isConcealed(target, t)) return null;
    const angle = Math.atan2(target.y - t.y, target.x - t.x),
      offset = this.c.tank.size / 2 + this.c.weapon.width / 2,
      dx = Math.cos(angle),
      dy = Math.sin(angle);
    const kind = this.weaponKind(t);
    if (kind && kind !== 'explosive')
      return dist(t, target) <= this.attackRange(t) && this.areaClear(t, target) ? angle : null;
    const hit = this.ray(
      t.x + dx * offset, t.y + dy * offset,
      dx * this.c.weapon.range, dy * this.c.weapon.range, t.id,
    );
    return hit?.object === target ? angle : null;
  }
  aimPlayer(t: Tank, input: Input, dt: number) {
    if (this.preparationRemaining > 0 || this.time < t.frozenUntil) return;
    const x = Number(!!input.right) - Number(!!input.left),
      y = Number(!!input.down) - Number(!!input.up);
    if (!input.aim || (!x && !y)) {
      this.playerAims.delete(t.id);
      return;
    }
    const direction = Math.atan2(y, x), cone = deg(10), epsilon = 1e-9;
    if (this.playerAims.get(t.id)?.direction !== direction)
      this.playerAims.set(t.id, { direction, seen: new Set(), target: null, until: 0 });
    const state = this.playerAims.get(t.id)!;
    if (state.target) {
      const angle = this.aimTargetAngle(t, state.target);
      if (angle !== null && Math.abs(angleDiff(angle, t.angle)) <= cone + epsilon) {
        if (this.time < state.until - epsilon) {
          t.angle = angle;
          return;
        }
        dt = Math.min(dt, Math.max(0, this.time - state.until));
      }
      state.target = null;
    }
    let difference = angleDiff(direction, t.angle);
    if (Math.abs(Math.abs(difference) - Math.PI) < epsilon) difference = Math.PI;
    const rotation = clamp(difference, -deg(this.c.tank.barrelTurnDeg) * dt, deg(this.c.tank.barrelTurnDeg) * dt);
    const sign = Math.sign(rotation) || 1;
    const candidates: { target: Tank; angle: number; entry: number; gap: number; distance: number }[] = [];
    for (const target of this.tanks) {
      if (target === t || state.seen.has(target.id)) continue;
      const angle = this.aimTargetAngle(t, target);
      if (angle === null) continue;
      const difference = angleDiff(angle, t.angle);
      let entry = Infinity;
      // 检查整段转动路径，避免较大步长跳过吸附窗口，并覆盖角度环绕。
      for (const wrap of [-TAU, 0, TAU]) {
        const offset = (difference + wrap) * sign;
        if (offset + cone >= -epsilon)
          entry = Math.min(entry, Math.max(0, offset - cone));
      }
      if (entry <= Math.abs(rotation) + epsilon)
        candidates.push({ target, angle, entry, gap: Math.abs(difference), distance: dist(t, target) });
    }
    candidates.sort((a, b) => {
      for (const difference of [a.entry - b.entry, a.gap - b.gap, a.distance - b.distance])
        if (Math.abs(difference) > epsilon) return difference;
      return a.target.id - b.target.id;
    });
    const candidate = candidates[0];
    if (candidate) {
      t.angle = candidate.angle;
      state.seen.add(candidate.target.id);
      state.target = candidate.target;
      state.until = this.time + 0.5;
    } else t.angle += rotation;
  }
  step(dt: number, input: Input = {}, inputs?: ReadonlyMap<number, Input>) {
    if (this.over) return;
    let justStarted = false;
    if (this.preparationRemaining > 0) {
      const waiting = Math.min(dt, this.preparationRemaining);
      this.preparationRemaining -= waiting;
      dt -= waiting;
      // 消除固定步长累积误差，避免多显示一帧倒计时。
      if (this.preparationRemaining < 1e-9) this.preparationRemaining = 0;
      if (dt < 1e-9) return;
      justStarted = true;
      input = { ...input, fire: false };
    }
    const c = this.c;
    this.time += dt;
    for (const p of this.pickups)
      if (this.time >= p.expiresAt) p.active = false;
    const inset = Math.min(
      c.world.size / 2,
      Math.floor((this.time + Number.EPSILON) / c.gas.interval) * c.gas.step,
    );
    if (inset !== this.gasInset) {
      this.gasInset = inset;
      this.emit('gas');
      this.pickups
        .filter((p) => POWERUP_KINDS.includes(p.type as PowerupKind) && !this.safe(p))
        .forEach((p) => (p.active = false));
      if (inset >= c.world.size / 2)
        this.pickups.filter((p) => p.type === 'candy').forEach((p) => (p.active = false));
    }
    if (this.time >= this.nextShuffle) {
      this.shuffle();
      this.nextShuffle += c.match.shuffleSeconds;
      this.spawnSupplies();
    }
    const living = this.alive();
    if (living.length > 1 && new Set(living.map((t) => t.team)).size === 1) {
      if (this.allianceAt === null) this.allianceAt = this.time + c.match.allianceBreakSeconds;
      if (this.time >= this.allianceAt) this.shuffle();
    } else this.allianceAt = null;
    for (const t of living) {
      const human = this.humanIds.has(t.id);
      const control = inputs?.get(t.id) ?? (t.id === 0 ? input : {});
      const tankInput = justStarted ? { ...control, fire: false } : control;
      const oldReload = t.reload;
      const fastTime = Math.max(0, Math.min(dt, t.rapidUntil - (this.time - dt)));
      t.reload = Math.max(0, t.reload - dt - fastTime * (c.powerups.rapid.reloadRate - 1));
      if (oldReload > 0 && t.reload === 0 && human) this.emit('ready', { id: t.id });
      if (!this.safe(t)) {
        t.gasTime += dt;
        while (t.gasTime >= c.gas.damageInterval) {
          t.gasTime -= c.gas.damageInterval;
          this.hurt(t, c.gas.damage);
        }
      }
      if (t.hp <= 0) continue;
      if (this.time < t.frozenUntil) {
        this.playerAims.delete(t.id);
        t.shotAt = null;
        t.spray = null;
        t.vx = t.vy = 0;
        continue;
      }
      if (this.time < t.stunUntil) {
        t.spray = null;
        this.playerAims.delete(t.id);
        t.shotAt = null;
        t.vx = t.vy = 0;
        t.body += deg(c.pickups.spinDeg) * dt;
        t.angle = t.body;
        continue;
      }
      if (!human) this.forgetConcealed(t);
      if (t.shotAt !== null && this.time >= t.shotAt) this.fire(t);
      let mx = 0,
        my = 0;
      if (human) {
        this.aimPlayer(t, tankInput, dt);
        if (!tankInput.aim) {
          mx = Number(!!tankInput.right) - Number(!!tankInput.left);
          my = Number(!!tankInput.down) - Number(!!tankInput.up);
        }
        if (tankInput.fire) this.requestShot(t);
      } else {
        if (this.time >= t.nextThink) {
          this.chooseAI(t);
          t.nextThink = this.time + c.ai.decisionInterval * aiSettings(c, t).skill.decision;
        }
        t.angle = turn(t.angle, t.aim, deg(c.tank.barrelTurnDeg) * dt);
        while (
          t.path.length &&
          dist(t, t.path[0]) < (t.path.length === 1 ? c.ai.arrivalTolerance : c.ai.waypointReach)
        )
          t.path.shift();
        if (t.path.length) {
          mx = t.path[0].x - t.x;
          my = t.path[0].y - t.y;
        }
        let dodging = false;
        for (const b of this.bullets) {
          const owner = this.tanks[b.owner];
          if (owner.team === t.team) continue;
          const dx = Math.cos(b.angle) * c.weapon.speed * c.ai.dodgeHorizon,
            dy = Math.sin(b.angle) * c.weapon.speed * c.ai.dodgeHorizon;
          if (
            segmentCircle(b.x, b.y, dx, dy, t.x, t.y, c.tank.size / 2 + c.ai.dodgeClearance) !==
            Infinity
          ) {
            if (t.dodgeBullet !== b) {
              t.dodgeBullet = b;
              t.dodgeAt = this.time + this.between(c.ai.reactionMin, c.ai.reactionMax)
                * aiSettings(c, t).skill.reaction;
            }
            if (this.time < t.dodgeAt!) continue;
            const side = Math.sin(Math.atan2(t.y - b.y, t.x - b.x) - b.angle) >= 0 ? 1 : -1;
            mx = -Math.sin(b.angle) * side;
            my = Math.cos(b.angle) * side;
            dodging = true;
            break;
          }
        }
        const target = t.target === null ? undefined : this.tanks[t.target];
        if (
          target?.alive &&
          !this.isConcealed(target, t) &&
          target.team !== t.team &&
          (!t.urgent || dist(t, target) <= c.ai.closeCombatRange) &&
          !dodging &&
          t.reload === 0 &&
          Math.abs(angleDiff(t.aim, t.angle)) < deg(c.ai.fireAngleToleranceDeg) &&
          dist(t, target) <= this.attackRange(t)
        ) {
          const visible = this.ray(t.x, t.y, target.x - t.x, target.y - t.y, t.id, true, 'ai');
          const aimed = this.ray(
            t.x,
            t.y,
            Math.cos(t.angle) * c.weapon.range,
            Math.sin(t.angle) * c.weapon.range,
            t.id, true, 'ai',
          );
          const breakCover =
            ((visible?.kind === 'obstacle' && visible.object.destructible !== false) ||
              visible?.kind === 'pickup') &&
            aimed?.object === visible.object;
          if (
            ((this.weaponKind(t) && this.weaponKind(t) !== 'explosive')
              ? this.areaClear(t, target) : (visible?.object === target || breakCover)) &&
            ((this.weaponKind(t) && this.weaponKind(t) !== 'explosive') || !(aimed?.kind === 'tank' && aimed.object.team === t.team))
          )
            this.requestShot(t);
        }
        if (this.time >= t.checkAt) {
          if (Math.hypot(t.x - t.lastX, t.y - t.lastY) < c.ai.stuckMovement) {
            t.nextPath = 0;
            t.path = [];
            t.orbit *= -1;
          }
          t.lastX = t.x;
          t.lastY = t.y;
          t.checkAt = this.time + c.ai.stuckSeconds;
        }
      }
      if (this.time < t.lockedUntil || t.shotAt !== null) {
        t.vx = t.vy = 0;
      } else if (human) this.move(t, mx, my, dt);
      else if (mx || my) {
        if (!this.steer(t, mx, my, dt)) {
          const a = Math.atan2(my, mx);
          for (const offset of c.ai.steeringAnglesDeg) {
            const x = t.x + Math.cos(a + deg(offset)) * this.speed(t) * dt,
              y = t.y + Math.sin(a + deg(offset)) * this.speed(t) * dt;
            if (this.safe(t) && !this.safe({ x, y })) continue;
            if (this.move(t, Math.cos(a + deg(offset)), Math.sin(a + deg(offset)), dt)) break;
          }
        }
      } else this.move(t, 0, 0, dt);
      for (const p of this.pickups) {
        if (t.hp <= 0) break;
        if (!this.pickupReady(p) || dist(t, p) > c.tank.size / 2 + c.pickups.radius) continue;
        const mystery = p.type === 'mystery';
        const outcomes: PickupResult[] = ['banana', 'candy', 'boost', 'rapid', 'shield', 'bomb', ...WEAPON_POWERUPS];
        const kind = mystery ? outcomes[Math.floor(this.rand() * outcomes.length)] : p.type as PickupResult;
        if (kind === 'candy' && t.hp >= c.tank.hp && !mystery) continue;
        p.active = false;
        this.emit('pickup', { id: t.id, kind, mystery });
        if (kind === 'banana') {
          this.playerAims.delete(t.id);
          t.spray = null;
          t.stunUntil = this.time + c.pickups.stunSeconds;
          t.body = this.between(0, TAU);
          t.shotAt = null;
          this.emit('banana', { id: t.id });
          break;
        }
        if (kind === 'bomb') {
          this.hurt(t, 1);
          t.cause = '炸弹';
          this.emit('bomb', { id: t.id, x: t.x, y: t.y });
        } else if (kind === 'candy') {
          t.hp = Math.min(c.tank.hp, t.hp + c.pickups.heal);
          t.candies++;
          this.emit('candy', { id: t.id });
        } else this.collectPowerup(t, { ...p, type: kind });
      }
    }

    for (const t of living) this.updateSpray(t);

    let rebuild = false;
    this.bullets = this.bullets.filter((b) => {
      const length = Math.min(c.weapon.speed * dt, c.weapon.range - b.travel),
        dx = Math.cos(b.angle) * length,
        dy = Math.sin(b.angle) * length;
      let hit = this.ray(b.x, b.y, dx, dy, b.owner);
      if (b.explosive) {
        const owner = this.tanks[b.owner], radius = c.powerups.explosive.radius;
        for (const target of this.tanks) {
          if (!target.alive || target.hp <= 0 || target.team === owner.team) continue;
          const at = this.proximityHit(b, dx, dy, target, hit?.t ?? Infinity);
          if (at < (hit?.t ?? Infinity))
            hit = { kind: 'tank', object: target, t: at };
        }
        if (hit) {
          const center = { x: b.x + dx * hit.t, y: b.y + dy * hit.t };
          if (hit.kind === 'obstacle' && hit.object.destructible !== false) {
            hit.object.hp = Math.max(0, hit.object.hp - c.weapon.damage);
            if (hit.object.hp === 0) rebuild = true;
          } else if (hit.kind === 'pickup') hit.object.active = false;
          this.areaDamage(owner, center, radius, c.weapon.damage);
          this.effects.push({ type: 'blast', ...center, radius, life: c.presentation.effectSeconds });
        }
      }
      if (hit) {
        this.emit('impact', { x: b.x + dx * hit.t, y: b.y + dy * hit.t, kind: hit.kind });
        this.effects.push({
          type: 'spark',
          x: b.x + dx * hit.t,
          y: b.y + dy * hit.t,
          life: c.presentation.effectSeconds,
        });
        if (hit.kind === 'tank') {
          const o = hit.object;
          const owner = this.tanks[b.owner];
          if (!b.explosive && owner.team !== o.team) this.hurt(o, c.weapon.damage, owner);
        } else if (hit.kind === 'obstacle') {
          const o = hit.object;
          if (!b.explosive && o.destructible !== false) {
            o.hp = Math.max(0, o.hp - c.weapon.damage);
            if (o.hp === 0) rebuild = true;
          }
        } else hit.object.active = false;
        return false;
      }
      b.x += dx;
      b.y += dy;
      b.travel += length;
      return (
        b.travel < c.weapon.range &&
        b.x >= 0 &&
        b.y >= 0 &&
        b.x <= c.world.size &&
        b.y <= c.world.size
      );
    });
    if (rebuild) this.buildGrid();
    for (const t of living)
      if (t.hp <= 0 && t.alive) {
        this.playerAims.delete(t.id);
        t.alive = false;
        t.deathTime = this.time;
        t.shotAt = null;
        t.vx = t.vy = 0;
        this.emit('death', { id: t.id, cause: t.cause });
        this.effects.push({
          type: 'explosion',
          x: t.x,
          y: t.y,
          life: c.presentation.effectSeconds,
          team: t.team,
        });
      }
    this.effects = this.effects.filter((e) => (e.life -= dt) > 0);
    if (this.alive().length <= 1) {
      this.over = true;
      this.emit('over');
    }
  }
  ranking() {
    const rows = [...this.tanks].sort(
      (a, b) =>
        Number(b.alive) - Number(a.alive) ||
        (b.deathTime ?? this.time) - (a.deathTime ?? this.time) ||
        b.score - a.score,
    );
    let rank = 1;
    return rows.map((t, i) => {
      if (i) {
        const p = rows[i - 1];
        if (t.alive !== p.alive || t.deathTime !== p.deathTime || t.score !== p.score) rank = i + 1;
      }
      return { tank: t, rank };
    });
  }
}
export { Game, validateConfig, segmentCircle, segmentRect, circleRect, angleDiff };

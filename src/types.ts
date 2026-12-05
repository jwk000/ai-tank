import type { AIProfile, AISkill } from './ai';
import type { GameConfig } from './config';

export interface Point {
  x: number;
  y: number;
}
export interface Rect extends Point {
  w: number;
  h: number;
}
export const WEAPON_POWERUPS = ['flame', 'explosive', 'freeze', 'electric'] as const;
export type WeaponKind = typeof WEAPON_POWERUPS[number];
export const POWERUP_KINDS = ['boost', 'rapid', 'shield', ...WEAPON_POWERUPS] as const;
export type PowerupKind = typeof POWERUP_KINDS[number];
export interface Spray {
  kind: 'flame' | 'freeze';
  until: number;
  nextHit: Map<number, number>;
}
export type PickupResult = PowerupKind | 'banana' | 'candy' | 'bomb';
export type PickupKind = PickupResult | 'mystery';
export interface Pickup extends Point {
  id: number;
  type: PickupKind;
  active: boolean;
  spawnedAt: number;
  landAt: number;
  expiresAt: number;
}
export interface Obstacle extends Rect {
  id: number;
  type: string;
  hp: number;
  maxHp: number;
  solid: boolean;
  destructible: boolean;
}
export interface Bullet extends Point {
  id: number;
  explosive?: boolean;
  angle: number;
  owner: number;
  travel: number;
}
export interface Tank extends Point {
  id: number;
  name: string;
  aiProfile: AIProfile | null;
  aiSkill: AISkill | null;
  hp: number;
  alive: boolean;
  team: number;
  angle: number;
  body: number;
  vx: number;
  vy: number;
  reloads: [number, number, number];
  dashRemaining: number;
  dashCooldown: number;
  dashAngle: number;
  shotAt: number | null;
  lockedUntil: number;
  stunUntil: number;
  frozenUntil: number;
  weaponKind: WeaponKind | null;
  weaponUntil: number;
  spray: Spray | null;
  boostUntil: number;
  rapidUntil: number;
  shieldUntil: number;
  shieldCharges: number;
  gasTime: number;
  score: number;
  hits: number;
  kills: number;
  streak: number;
  lastKillTime: number | null;
  shots: number;
  candies: number;
  deathTime: number | null;
  cause: string;
  nextThink: number;
  nextPath: number;
  path: Point[];
  goal: Point | null;
  target: number | null;
  followTarget: number | null;
  aim: number;
  moveX: number;
  moveY: number;
  wanderAt: number;
  checkAt: number;
  lastX: number;
  lastY: number;
  orbit: number;
  killedBy?: number;
  urgent?: boolean;
  dodgeBullet?: Bullet;
  dodgeAt?: number;
}
export interface Input {
  up?: boolean;
  down?: boolean;
  left?: boolean;
  right?: boolean;
  aimUp?: boolean;
  aimDown?: boolean;
  aimLeft?: boolean;
  aimRight?: boolean;
  fire?: boolean;
  dash?: boolean;
}
export interface Bounds {
  lo: number;
  hi: number;
}
export type RayHit =
  | { kind: 'tank'; object: Tank; t: number }
  | { kind: 'obstacle'; object: Obstacle; t: number }
  | { kind: 'pickup'; object: Pickup; t: number };
export interface EventData {
  shot: Point & { id: number; angle: number };
  dash: Point & { id: number; angle: number };
  impact: Point & { kind: RayHit['kind'] };
  hit: { id: number; target: number; lethal: boolean };
  kill: Point & { id: number; target: number };
  rampage: { id: number; streak: number };
  powerup: { id: number; kind: PowerupKind };
  shield: Point & { id: number };
  banana: { id: number };
  candy: { id: number };
  pickup: { id: number; kind: PickupResult; mystery: boolean };
  bomb: Point & { id: number };
  death: { id: number; cause: string };
  shuffle: Record<string, never>;
  supply: Record<string, never>;
  gas: Record<string, never>;
  ready: { id?: number };
  over: Record<string, never>;
}
export type GameEvent = {
  [K in keyof EventData]: { type: K; time: number } & EventData[K];
}[keyof EventData];
export interface EngineEffect extends Point {
  type: string;
  life: number;
  radius?: number;
  team?: number;
}
export type ExpressionConfig = GameConfig['presentation']['expressions'];
export type Mood = 'low' | 'medium' | 'high' | null;

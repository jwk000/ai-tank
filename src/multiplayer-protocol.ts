import type { AvatarId } from './player-profile';
import type { Game } from './engine';
import type { GameConfig } from './config';
import type { Input, Tank } from './types';

export const MAX_PLAYERS = 10;
export const SNAPSHOT_MS = 50;
export interface RoomView {
  code: string;
  hostId: string;
  fillAI: boolean;
  phase: 'waiting' | 'playing' | 'ended';
  members: { id: string; name: string; avatar: AvatarId; slot: number }[];
}
type TankView = Omit<Tank, 'spray' | 'path' | 'goal' | 'target' | 'followTarget' |
  'nextThink' | 'nextPath' | 'aim' | 'moveX' | 'moveY' | 'wanderAt' | 'checkAt' |
  'lastX' | 'lastY' | 'orbit' | 'urgent' | 'dodgeBullet' | 'dodgeAt'> & {
  spray: { kind: 'flame' | 'freeze'; until: number } | null;
};
export interface BattleSnapshot extends Pick<Game, 'time' | 'preparationRemaining' | 'over' |
  'gasInset' | 'nextShuffle' | 'allianceAt' | 'bullets' | 'obstacles' | 'pickups' | 'effects' | 'events'> {
  tanks: TankView[];
}
export type ClientMessage =
  | { type: 'create'; name: string; avatar: AvatarId }
  | { type: 'join'; code: string; name: string; avatar: AvatarId }
  | { type: 'fillAI'; enabled: boolean }
  | { type: 'kick'; id: string }
  | { type: 'start' | 'leave' }
  | { type: 'input'; input: Input };
export type ServerMessage =
  | { type: 'welcome'; id: string }
  | { type: 'room'; room: RoomView }
  | { type: 'started'; playerId: number; config: GameConfig; snapshot: BattleSnapshot }
  | { type: 'snapshot'; snapshot: BattleSnapshot }
  | { type: 'error' | 'closed' | 'kicked' | 'left'; message: string };

export function battleSnapshot(game: Game): BattleSnapshot {
  const { time, preparationRemaining, over, gasInset, nextShuffle, allianceAt,
    bullets, obstacles, pickups, effects, events } = game;
  return { time, preparationRemaining, over, gasInset, nextShuffle, allianceAt,
    bullets, obstacles, pickups, effects, events,
    tanks: game.tanks.map(t => {
      const { spray, path, goal, target, followTarget, nextThink, nextPath, aim, moveX, moveY,
        wanderAt, checkAt, lastX, lastY, orbit, urgent, dodgeBullet, dodgeAt, ...view } = t;
      return { ...view, reloads: [...t.reloads], spray: spray ? { kind: spray.kind, until: spray.until } : null };
    }),
  };
}

export function applySnapshot(game: Game, snapshot: BattleSnapshot) {
  const { tanks, ...world } = snapshot;
  Object.assign(game, world);
  game.tanks = tanks.map((t, i) => ({ ...game.tanks[i], ...t, reloads: [...t.reloads],
    spray: t.spray ? { ...t.spray, nextHit: new Map<number, number>() } : null,
  }));
}

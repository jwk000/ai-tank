import type { GameConfig } from './config';
import type { Tank } from './types';

export const AI_PROFILES = {
  assault: '⚔',
  survivor: '🛡',
  scavenger: '📦',
  follower: '👥',
  sniper: '🎯',
  skirmisher: '⚡',
};
export type AIProfile = keyof typeof AI_PROFILES;
export const AI_SKILLS = {
  rookie: { name: '新手', decision: 2, reaction: 1.5, error: 2.5, lead: 0 },
  standard: { name: '标准', decision: 1, reaction: 1, error: 1, lead: 0.6 },
  elite: { name: '精英', decision: 0.65, reaction: 0.6, error: 0.4, lead: 1 },
};
export type AISkill = keyof typeof AI_SKILLS;

export function aiLabel(t: Tank) {
  return t.aiProfile ? AI_PROFILES[t.aiProfile] : '';
}

export function aiSettings(c: GameConfig, t: Tank) {
  const a = c.ai, skill = AI_SKILLS[t.aiSkill ?? 'standard'];
  let min = a.preferredMin, max = a.preferredMax, lowHp = a.lowHp;
  let search = c.powerups.searchRange, threat = 1, crowd = a.crowdedEnemies;
  switch (t.aiProfile) {
    case 'assault':
      min *= 0.55; max *= 0.55; lowHp = 1; search *= 0.5; crowd += 2;
      break;
    case 'survivor':
      min *= 1.35; max *= 1.35; lowHp = c.tank.hp - 1; threat = 2; crowd = 2;
      break;
    case 'scavenger':
      search *= 1.6; threat = 0.35;
      break;
    case 'sniper':
      min = c.weapon.range * 0.65; max = c.weapon.range * 0.85;
      break;
    case 'skirmisher':
      min *= 0.85; max *= 0.85;
      break;
  }
  max = Math.min(max, c.weapon.range * 0.85);
  min = Math.min(min, max * 0.8);
  return { min, max, lowHp, search, threat, crowd, skill };
}

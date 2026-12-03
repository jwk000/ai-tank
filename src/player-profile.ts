export const AVATARS = [
  { id: 'fox', name: '狐狸', icon: '🦊' },
  { id: 'bear', name: '熊', icon: '🐻' },
  { id: 'cat', name: '猫', icon: '🐱' },
  { id: 'panda', name: '熊猫', icon: '🐼' },
  { id: 'rabbit', name: '兔子', icon: '🐰' },
  { id: 'tiger', name: '老虎', icon: '🐯' },
  { id: 'dog', name: '小狗', icon: '🐶' },
  { id: 'frog', name: '青蛙', icon: '🐸' },
] as const;
export type AvatarId = typeof AVATARS[number]['id'];
export function isAvatar(value: unknown): value is AvatarId {
  return AVATARS.some(avatar => avatar.id === value);
}
export function randomProfile() {
  const prefixes = ['勇敢的', '机灵的', '快乐的', '冷静的', '闪亮的', '神秘的', '飞驰的', '悠闲的'];
  const avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
  return { name: prefixes[Math.floor(Math.random() * prefixes.length)] + avatar.name, avatar: avatar.id };
}

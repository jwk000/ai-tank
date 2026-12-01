import type { ExpressionConfig, Mood, Tank } from './types';
/* 血量表情只参与绘制，不改变战斗状态。 */
function visible(time: number, c: ExpressionConfig) {
  return time >= c.intervalSeconds && time % c.intervalSeconds < c.visibleSeconds;
}
function state(t: Pick<Tank, 'alive' | 'hp'>, c: ExpressionConfig): Mood {
  if (!t.alive || t.hp <= 0) return null;
  if (t.hp <= c.lowMaxHp) return 'low';
  return t.hp >= c.highMinHp ? 'high' : 'medium';
}
function draw(
  ctx: CanvasRenderingContext2D,
  mood: Mood,
  c: ExpressionConfig,
  x: number,
  y: number,
  color: string,
) {
  if (!mood) return;
  const r = c.sizePixels / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  ctx.lineWidth = c.outlinePixels / r;
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.ink;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = c.ink;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * 0.34, -0.22, mood === 'low' ? 0.13 : 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'high') {
    ctx.moveTo(-0.43, 0.17);
    ctx.quadraticCurveTo(0, 0.7, 0.43, 0.17);
    ctx.moveTo(-0.52, -0.5);
    ctx.lineTo(-0.2, -0.39);
    ctx.moveTo(0.52, -0.5);
    ctx.lineTo(0.2, -0.39);
  } else if (mood === 'medium') {
    ctx.moveTo(-0.33, 0.32);
    ctx.lineTo(0.33, 0.32);
    ctx.moveTo(-0.5, -0.43);
    ctx.lineTo(-0.19, -0.43);
    ctx.moveTo(0.19, -0.43);
    ctx.lineTo(0.5, -0.43);
  } else {
    ctx.ellipse(0, 0.35, 0.16, 0.23, 0, 0, Math.PI * 2);
    ctx.moveTo(-0.52, -0.45);
    ctx.lineTo(-0.21, -0.58);
    ctx.moveTo(0.52, -0.45);
    ctx.lineTo(0.21, -0.58);
  }
  ctx.stroke();
  if (mood === 'low') {
    ctx.fillStyle = c.sweat;
    ctx.beginPath();
    ctx.moveTo(0.77, -0.78);
    ctx.quadraticCurveTo(1.16, -0.2, 0.8, -0.16);
    ctx.quadraticCurveTo(0.5, -0.2, 0.77, -0.78);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
export { state, visible, draw };

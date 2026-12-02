import type { GameConfig } from './config';
import type { Point } from './types';

export function cameraView(c: GameConfig, width: number, height: number, focus: Point, remaining: number) {
  const size = c.world.size, visibleWidth = size * c.presentation.viewWidthRatio;
  const scale = width / visibleWidth, visibleHeight = height / scale;
  const slideSeconds = Math.min(3, c.match.preparationSeconds);
  const progress = slideSeconds > 0
    ? Math.max(0, Math.min(1, (c.match.preparationSeconds - remaining) / slideSeconds)) : 1;
  const blend = progress * progress * (3 - 2 * progress);
  const offset = (position: number, visible: number) => {
    const center = (size - visible) / 2;
    const target = visible >= size ? center : Math.max(0, Math.min(size - visible, position - visible / 2));
    return center + (target - center) * blend;
  };
  return { scale, x: offset(focus.x, visibleWidth), y: offset(focus.y, visibleHeight) };
}

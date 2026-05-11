// File: server/src/objects/bullet.ts (STUB)
// 用途：F5-game.ts 粘贴前置 stub —— 提供 Bullet 最小接口让 tsc 通过
// 来源：tank-io 自定义，将继承 F4 BaseBullet
// 替换时机：E7-S7.3 (弹丸生成) 完成后由真实实现取代
//
// W2 Day 3 任务 E1-S5: paste-suroi-skeletons —— 在 cp F5 之前先 cp 本 stub

import { BaseBullet } from "@tank-io/common/utils/baseBullet";
import { type Player } from "./player";

/**
 * 服务端子弹（继承 BaseBullet）
 *
 * 设计契约（不可改）：
 * - 继承 BaseBullet 的所有字段（position/velocity/dead/maxDistance 等）
 * - update(): 服务端每帧调用，返回 DamageRecord 数组（碰撞产生的伤害事件）
 *   注：BaseBullet.updateAndGetCollisions(delta, objects) 返回 BulletCollision[]
 *       Bullet.update() 在子类中包装为生成 DamageRecord 的方法
 *
 * 真实实现见 E7-S7.3-S7.5，本 stub 仅满足 F5-game.ts 的 `for (const bullet of this.bullets)` 循环。
 */
export interface DamageRecord {
    readonly object: Player;
    readonly damage: number;
    readonly source: Player;
}

export interface Bullet extends BaseBullet {
    update(): DamageRecord[];
}

// File: server/src/objects/gameObject.ts (STUB)
// 用途：F5-game.ts 粘贴前置 stub —— 提供 GameObject 最小接口让 tsc 通过
// 来源：tank-io 自定义（非 Suroi 派生），最小实现以满足 Grid / BaseBullet / Game 的依赖
// 替换时机：当 E5-S5.4 (ECS-lite 实体基类) 完成后，本 stub 由真实实现取代
//
// W2 Day 3 任务 E1-S5: paste-suroi-skeletons —— 在 cp F5 之前先 cp 本 stub

import { type Hitbox } from "@tank-io/common/utils/hitbox";
import { type Vector } from "@tank-io/common/utils/vector";

/**
 * 游戏对象基础接口
 *
 * 设计契约（不可改）：
 * - id: 全局唯一 uint16（由 Game._idAllocator 分配）
 * - position: 世界坐标（像素）
 * - hitbox: 可选碰撞体；undefined 表示点对象
 * - dead: 死亡标记，dead=true 的对象会被 Grid / BaseBullet 跳过
 * - damageable: 是否可受伤；墙=true，地面装饰=false
 * - type: 对象类型枚举（坦克/子弹/墙/树/石/拾取物/补给箱）
 *
 * 真实实现见 E5-S5.4，本 stub 仅满足 F3-grid.ts、F4-baseBullet.ts、F5-game.ts 的 import。
 */
export interface GameObject {
    readonly id: number;
    readonly type: number;
    position: Vector;
    readonly hitbox?: Hitbox;
    dead: boolean;
    readonly damageable: boolean;

    // F5-game.ts 调用的可选生命周期方法（真实实现按需提供）
    update?(): void;
    serializePartial?(): void;
    serializeFull?(): void;
}

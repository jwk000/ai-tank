// File: common/src/utils/baseBullet.ts
// 改编自 Suroi commit afe53e6e7044953112dcfeb8d7b78c0b7f074829
// 来源：common/src/utils/baseBullet.ts (496 行)
// 目标路径：common/src/utils/baseBullet.ts
// 用途：客户端 + 服务器共享的子弹模拟逻辑（每帧移动 + 扫掠碰撞 + 最近优先排序）
// 改动：移除近战反射、图层、修饰符、反弹计数；保留扫掠碰撞核心
//
// W2 Day 2 任务 E1-S5: paste-suroi-skeletons —— 直接复制本文件到目标路径

// ADR-011-amend-2 (§13.C.7 M1): 本地最小契约定义，替代 Suroi 上游 ../definitions/bullets 模块
// 真实字段扩展见 §13.C.4 / E7-S7.3 弹丸定义 Story
export interface BulletDefinition {
    readonly range: number;
    readonly speed: number;
    readonly damage: number;
}

import { Collision, Geometry, type IntersectionResponse, Numeric } from "./math";
import { Vec, type Vector } from "./vector";
import { type Hitbox } from "./hitbox";

/**
 * 子弹选项
 */
export interface BulletOptions {
    readonly position: Vector;
    readonly rotation: number;
    readonly source: BulletDefinition;
    readonly sourceID: number;
    readonly range?: number;
    readonly variance?: number;
}

/**
 * 碰撞信息
 */
interface BulletCollision {
    // ADR-011-amend-2 (§13.C.7 M2): 收窄为 NonNullable，因 L146 if (intersection) 已过滤 null 分支
    readonly intersection: NonNullable<IntersectionResponse>;
    readonly object: GameObject;
    readonly dealDamage: boolean;
}

/**
 * 游戏对象接口（用于碰撞检测）
 */
type GameObject = {
    readonly hitbox?: Hitbox;
    readonly damageable: boolean;
    readonly id: number;
    readonly dead: boolean;
    readonly position: Vector;
};

/**
 * 共享子弹模拟逻辑
 *
 * 设计：
 * - 客户端和服务器都使用此类进行子弹模拟
 * - 每帧移动：position += velocity * delta
 * - 扫掠碰撞检测：使用 intersectsLine(oldPos, newPos) 避免穿透
 * - 碰撞排序：按距离初始位置从近到远排序（最近优先）
 * - 范围限制：超过最大距离时自动标记为死亡
 *
 * 来自 Suroi 行 153-351，简化：移除近战反射、图层系统、修饰符
 */
export class BaseBullet {
    protected _oldPosition: Vector;
    position: Vector;
    readonly initialPosition: Vector;

    readonly rotation: number;
    readonly velocity: Vector;
    readonly direction: Vector;

    readonly maxDistance: number;
    readonly maxDistanceSquared: number;

    readonly sourceID: number;
    readonly collidedIDs = new Set<number>();

    dead = false;

    readonly definition: BulletDefinition;

    /**
     * 构造函数
     *
     * 来自 Suroi 行 197-241，简化：移除 layer、modifiers、reflectionCount、variance
     */
    constructor(options: BulletOptions) {
        this.initialPosition = Vec.clone(options.position);
        this._oldPosition = this.position = options.position;
        this.rotation = options.rotation;
        this.sourceID = options.sourceID;

        this.definition = options.source;

        // 计算最大距离
        const range = options.range ?? this.definition.range;
        const variance = options.variance ?? 0;
        this.maxDistance = range * (variance + 1);
        this.maxDistanceSquared = this.maxDistance ** 2;

        // 计算方向向量：sin(θ) 为 x，-cos(θ) 为 y
        // 这是因为在游戏中，θ=0 指向上方（-y 方向）
        this.direction = Vec(Math.sin(this.rotation), -Math.cos(this.rotation));

        // 计算速度向量 = 方向 × 速度标量
        this.velocity = Vec.scale(this.direction, this.definition.speed);
    }

    /**
     * 每帧更新 + 碰撞检测
     *
     * 流程：
     * 1. 保存旧位置（用于扫掠碰撞检测）
     * 2. 更新位置：position += velocity * delta
     * 3. 检查是否超过最大距离
     * 4. 遍历所有对象，检测碰撞
     * 5. 使用扫掠线碰撞检测：intersectsLine(oldPos, newPos)
     * 6. 按距离初始位置从近到远排序
     *
     * 来自 Suroi 行 250-351，简化：移除近战反射、图层检查、修饰符
     */
    updateAndGetCollisions(delta: number, objects: Iterable<GameObject>): BulletCollision[] {
        // 1. 保存旧位置
        const oldPosition = this._oldPosition = Vec.clone(this.position);

        // 2. 更新位置
        this.position = Vec.add(this.position, Vec.scale(this.velocity, delta));

        // 3. 检查最大距离
        if (Geometry.distanceSquared(this.initialPosition, this.position) > this.maxDistanceSquared) {
            this.dead = true;
            this.position = Vec.add(this.initialPosition, Vec.scale(this.direction, this.maxDistance));
        }

        const collisions: BulletCollision[] = [];

        // 4. 遍历所有对象
        for (const object of objects) {
            // 跳过无效目标
            if (
                !object.damageable
                || object.dead
                || this.collidedIDs.has(object.id)
                || (object.id === this.sourceID)  // 不能击中发射者
            ) continue;

            // 5. 扫掠碰撞检测
            const intersection = object.hitbox?.intersectsLine(oldPosition, this.position);

            if (intersection) {
                collisions.push({
                    intersection,
                    object,
                    dealDamage: true
                });
            }
        }

        // 6. 按距离初始位置从近到远排序
        collisions.sort(
            (a, b) =>
                Geometry.distanceSquared(a.intersection.point, this.initialPosition)
                - Geometry.distanceSquared(b.intersection.point, this.initialPosition)
        );

        return collisions;
    }
}

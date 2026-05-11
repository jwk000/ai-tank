// File: server/src/game.ts
// 改编自 Suroi commit afe53e6e7044953112dcfeb8d7b78c0b7f074829
// 来源：server/src/game.ts (1358 行，核心 ~400 行)
// 目标路径：server/src/game.ts
// 用途：房间主循环 — 30Hz 模拟 / 12Hz 快照 / 三遍玩家更新 / 漂移修正 setTimeout
// 改动：模拟频率 40Hz→30Hz；移除毒气/空投/爆炸/perks/插件/队伍系统
//
// W2 Day 3 任务 E1-S5: paste-suroi-skeletons —— 直接复制本文件到目标路径

import { type Vector } from "@tank-io/common/utils/vector";
import { Geometry, Statistics } from "@tank-io/common/utils/math";
import { Grid } from "./utils/grid";
import { type Player } from "./objects/player";
import { type Bullet } from "./objects/bullet";
import { type GameObject } from "./objects/gameObject";

/**
 * 游戏房间实例
 *
 * 设计：
 * - 每个房间对应一个 Game 实例
 * - 固定步长循环：30Hz（每帧 ~33ms）
 * - 快照频率：12Hz（每 2-3 帧发送一次）
 * - 三遍玩家更新：(1) 移动/动作，(2) 序列化/可见性，(3) 清理
 *
 * 来自 Suroi 行 55-567，简化：移除毒气、空投、爆炸、perks、插件系统
 */
export class Game {
    readonly id: number;
    readonly grid: Grid;

    readonly livingPlayers = new Set<Player>();
    readonly connectedPlayers = new Set<Player>();
    readonly bullets = new Set<Bullet>();

    readonly fullDirtyObjects = new Set<GameObject>();
    readonly partialDirtyObjects = new Set<GameObject>();

    readonly packets: any[] = [];

    private _now = Date.now();
    get now(): number { return this._now; }

    private _dt = 1000 / 30;  // 30Hz
    get dt(): number { return this._dt; }

    private readonly idealDt = 1000 / 30;
    private readonly _tickTimes: number[] = [];
    private _stopped = false;

    private readonly _timeouts = new Set<any>();

    // 游戏状态
    allowJoin = true;
    over = false;
    startedTime = Number.MAX_VALUE;

    get aliveCount(): number {
        return this.livingPlayers.size;
    }

    // ADR-011-amend-2 (§13.C.7 M4): Suroi logger 的最小占位，grid.ts:58 调用
    warn(msg: string): void {
        console.warn(`[Game ${this.id}] ${msg}`);
    }

    /**
     * 构造函数
     *
     * 来自 Suroi 行 240-267，简化：移除地图、毒气、插件系统
     */
    constructor(id: number, width: number, height: number) {
        this.id = id;
        this.grid = new Grid(this, width, height);

        console.log(`[Game ${this.id}] Created`);

        // 启动 tick 循环
        this.tick();
    }

    /**
     * 主循环
     *
     * 流程：
     * 1. 更新时间戳和 delta 时间
     * 2. 执行延时回调
     * 3. 更新所有子弹
     * 4. 应用伤害（延时，确保所有子弹都更新后）
     * 5. 第一遍玩家更新：移动、动作
     * 6. 序列化脏对象
     * 7. 第二遍玩家更新：计算可见对象、发送快照
     * 8. 第三遍玩家更新：清理
     * 9. 重置脏标记
     * 10. 检查游戏结束条件
     * 11. 性能日志
     * 12. 调度下一帧
     *
     * 来自 Suroi 行 310-567，简化：移除毒气、空投、爆炸、perks
     */
    tick(): void {
        const now = Date.now();
        this._dt = now - this._now;
        this._now = now;

        // 1. 执行延时回调
        for (const timeout of this._timeouts) {
            if (timeout.killed) {
                this._timeouts.delete(timeout);
                continue;
            }
            if (this.now > timeout.end) {
                timeout.callback();
                this._timeouts.delete(timeout);
            }
        }

        // 2. 更新所有子弹
        let damageRecords: any[] = [];
        for (const bullet of this.bullets) {
            damageRecords = damageRecords.concat(bullet.update());
            if (bullet.dead) {
                this.bullets.delete(bullet);
            }
        }

        // 3. 延时应用伤害（确保所有子弹都更新后再处理碰撞）
        for (const { object, damage, source } of damageRecords) {
            object.damage({ amount: damage, source });
        }

        // 4. 第一遍：玩家移动、动作
        for (const player of this.livingPlayers) {
            player.update?.();
        }

        // 5. 序列化脏对象
        for (const obj of this.partialDirtyObjects) {
            if (this.fullDirtyObjects.has(obj)) continue;
            obj.serializePartial?.();
        }
        for (const obj of this.fullDirtyObjects) {
            obj.serializeFull?.();
        }

        // 6. 第二遍：发送快照
        for (const player of this.connectedPlayers) {
            player.secondUpdate?.();
        }

        // 7. 第三遍：清理
        for (const player of this.connectedPlayers) {
            player.postPacket?.();
        }

        // 8. 重置脏标记
        this.fullDirtyObjects.clear();
        this.partialDirtyObjects.clear();
        this.packets.length = 0;

        // 9. 检查游戏结束
        if (this.aliveCount <= 1 && this.livingPlayers.size > 0) {
            const winner = Array.from(this.livingPlayers)[0];
            console.log(`[Game ${this.id}] Game Over - Winner: ${winner.name}`);
            this.over = true;
            this.allowJoin = false;

            // 1 秒后断开所有玩家
            this.addTimeout(() => {
                for (const player of this.connectedPlayers) {
                    player.disconnect?.("Game ended");
                }
                this._stopped = true;
            }, 1000);
        }

        // 10. 性能日志
        const tickTime = Date.now() - now;
        this._tickTimes.push(tickTime);

        if (this._tickTimes.length >= 200) {
            const mspt = Statistics.average(this._tickTimes);
            const stddev = Statistics.stddev(this._tickTimes);
            console.log(
                `[Game ${this.id}] ms/tick: ${mspt.toFixed(2)} ± ${stddev.toFixed(2)} | ` +
                `Load: ${((mspt / this.idealDt) * 100).toFixed(1)}%`
            );
            this._tickTimes.length = 0;
        }

        // 11. 调度下一帧（漂移修正）
        if (!this._stopped) {
            setTimeout(this.tick.bind(this), this.idealDt - (Date.now() - now));
        }
    }

    /**
     * 添加延时回调
     *
     * 用途：玩家死亡后延时重生、空投定时器、毒气收缩等
     *
     * 来自 Suroi 行 187-191
     */
    addTimeout(callback: () => void, delay = 0): any {
        const timeout = { callback, end: this.now + delay, killed: false };
        this._timeouts.add(timeout);
        return timeout;
    }

    /**
     * 添加玩家到房间
     */
    addPlayer(player: Player): void {
        this.connectedPlayers.add(player);
        if (!player.dead) {
            this.livingPlayers.add(player);
        }
    }

    /**
     * 从房间移除玩家
     */
    removePlayer(player: Player): void {
        this.connectedPlayers.delete(player);
        this.livingPlayers.delete(player);
    }

    /**
     * 玩家死亡
     */
    playerDied(player: Player): void {
        this.livingPlayers.delete(player);
        player.dead = true;
    }

    /**
     * 发送包给所有玩家
     */
    broadcastPacket(packet: any): void {
        this.packets.push(packet);
    }

    /**
     * 结束房间
     */
    kill(): void {
        this._stopped = true;
        for (const player of this.connectedPlayers) {
            player.disconnect?.("Game killed");
        }
    }
}

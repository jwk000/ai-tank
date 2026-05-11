// File: server/src/objects/player.ts (STUB)
// 用途：F5-game.ts 粘贴前置 stub —— 提供 Player 最小接口让 tsc 通过
// 来源：tank-io 自定义，最小实现以满足 Game 的依赖
// 替换时机：E7-S7.1 (输入消费) / E2-S2.4 (JWT 鉴权后玩家加入) 完成后由真实实现取代
//
// W2 Day 3 任务 E1-S5: paste-suroi-skeletons —— 在 cp F5 之前先 cp 本 stub

import { type GameObject } from "./gameObject";

/**
 * 玩家对象（坦克 + 连接）
 *
 * 设计契约（不可改）：
 * - 继承 GameObject 的所有字段
 * - name: 玩家显示名（≤16 字节 UTF-8）
 * - 三遍更新方法（与 Game.tick 严格对应）：
 *   - update(): 第一遍 —— 处理输入、移动、动作
 *   - secondUpdate(): 第二遍 —— AOI 计算、生成快照包
 *   - postPacket(): 第三遍 —— 发送包、清理脏标记
 * - disconnect(reason): WS 断开 + 清理（由 Game.kill / 玩家主动退出调用）
 *
 * 真实实现见 E7 的多个 Story（S7.1-S7.8），本 stub 仅满足 F5-game.ts import。
 */
export interface Player extends GameObject {
    readonly name: string;
    update(): void;
    secondUpdate(): void;
    postPacket(): void;
    disconnect(reason: string): void;
    damage(args: { amount: number; source?: Player }): void;
}

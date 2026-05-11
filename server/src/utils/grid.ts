// File: server/src/utils/grid.ts
// 改编自 Suroi commit afe53e6e7044953112dcfeb8d7b78c0b7f074829
// 来源：server/src/utils/grid.ts (169 行)
// 目标路径：server/src/utils/grid.ts
// 用途：均匀空间网格 (32×32 像素单元)，加速碰撞检测
// 改动：移除图层过滤、spawnHitbox；ObjectPool → Set<GameObject>
//
// W2 Day 2 任务 E1-S5: paste-suroi-skeletons —— 直接复制本文件到目标路径

import { type Hitbox } from "@tank-io/common/utils/hitbox";
import { Numeric } from "@tank-io/common/utils/math";
import { Vec, type Vector } from "@tank-io/common/utils/vector";
import { type Game } from "../game";
import { type GameObject } from "../objects/gameObject";

/**
 * 均匀空间网格，用于加速碰撞检测
 *
 * 设计：
 * - 网格单元尺寸：32×32 像素
 * - 每个单元存储一个 Map<objectID, GameObject>
 * - 多单元对象（大碰撞体）被插入到所有覆盖的单元中
 * - 范围查询通过遍历覆盖的单元实现，O(k) 复杂度（k = 查询范围内的对象数）
 *
 * 来自 Suroi 行 13-169，简化：移除图层过滤、spawn hitbox
 */
export class Grid {
    readonly width: number;
    readonly height: number;
    readonly cellSize = 32;  // 单元尺寸（像素）

    // 2D 数组：_grid[x][y] = Map<objectID, GameObject>
    private readonly _grid: Map<number, GameObject>[][];

    // 跟踪每个对象占据的网格单元
    // 用途：快速移除对象时，无需遍历整个网格
    private readonly _objectsCells = new Map<number, Vector[]>();

    // 所有对象的集合（简化版，Suroi 用 ObjectPool）
    readonly objects = new Set<GameObject>();

    constructor(public readonly game: Game, width: number, height: number) {
        // 计算网格行列数
        this.width = Math.floor(width / this.cellSize);
        this.height = Math.floor(height / this.cellSize);

        // 初始化 2D 数组（按需创建单元）
        this._grid = Array.from({ length: this.width + 1 }, () => []);
    }

    /**
     * 添加对象到网格
     *
     * 来自 Suroi 行 39-47
     */
    addObject(object: GameObject): void {
        if (this.objects.has(object)) {
            this.game.warn(`[Grid] Tried to add object ${object.type} again`);
            return;
        }
        this.objects.add(object);
        this.updateObject(object);
    }

    /**
     * 更新对象位置（重新分配网格单元）
     *
     * 流程：
     * 1. 从旧单元中移除对象
     * 2. 根据新位置计算覆盖的网格单元范围
     * 3. 将对象插入到所有覆盖的单元中
     * 4. 记录对象占据的单元列表
     *
     * 来自 Suroi 行 53-97，简化：移除 spawn hitbox、图层检查
     */
    updateObject(object: GameObject): void {
        // 1. 从旧网格单元中移除
        this._removeFromGrid(object);
        const cells: Vector[] = [];

        const hitbox = object.hitbox;

        if (hitbox === undefined) {
            // 点对象：只占据一个网格单元
            const pos = this._roundToCells(object.position);
            (this._grid[pos.x][pos.y] ??= new Map()).set(object.id, object);
            cells.push(pos);
        } else {
            // 扩展对象：占据多个网格单元
            const rect = hitbox.toRectangle();

            // 计算碰撞体覆盖的网格单元范围
            const min = this._roundToCells(rect.min);
            const max = this._roundToCells(rect.max);

            // 遍历所有覆盖的单元，插入对象
            for (let x = min.x, maxX = max.x; x <= maxX; x++) {
                const xRow = this._grid[x];
                for (let y = min.y, maxY = max.y; y <= maxY; y++) {
                    (xRow[y] ??= new Map()).set(object.id, object);
                    cells.push(Vec(x, y));
                }
            }
        }

        // 2. 记录对象占据的网格单元
        this._objectsCells.set(object.id, cells);
    }

    /**
     * 从网格中移除对象
     *
     * 来自 Suroi 行 112-115
     */
    removeObject(object: GameObject): void {
        this._removeFromGrid(object);
        this.objects.delete(object);
    }

    /**
     * 范围查询：返回与给定碰撞体相交的所有对象
     *
     * 实现：
     * 1. 将碰撞体转换为矩形
     * 2. 计算矩形覆盖的网格单元范围
     * 3. 遍历所有覆盖的单元，收集对象
     *
     * 复杂度：O(k)，其中 k = 查询范围内的对象数
     *
     * 来自 Suroi 行 125-158，简化：移除图层过滤
     */
    intersectsHitbox(hitbox: Hitbox): Set<GameObject> {
        // 1. 将碰撞体转换为矩形
        const rect = hitbox.toRectangle();

        // 2. 计算矩形覆盖的网格单元范围
        const min = this._roundToCells(rect.min);
        const max = this._roundToCells(rect.max);

        const objects = new Set<GameObject>();

        // 3. 遍历所有覆盖的单元
        for (let x = min.x, maxX = max.x; x <= maxX; x++) {
            const xRow = this._grid[x];
            for (let y = min.y, maxY = max.y; y <= maxY; y++) {
                const objectsMap = xRow[y];
                if (!objectsMap) continue;

                // 收集该单元中的所有对象
                for (const object of objectsMap.values()) {
                    objects.add(object);
                }
            }
        }

        return objects;
    }

    /**
     * 内部方法：从网格中移除对象
     *
     * 来自 Suroi 行 99-107
     */
    private _removeFromGrid(object: GameObject): void {
        const cells = this._objectsCells.get(object.id);
        if (!cells) return;

        // 从所有占据的单元中删除对象
        for (const cell of cells) {
            this._grid[cell.x][cell.y].delete(object.id);
        }
        this._objectsCells.delete(object.id);
    }

    /**
     * 内部方法：将世界坐标转换为网格坐标
     *
     * 来自 Suroi 行 163-168
     */
    private _roundToCells(vector: Vector): Vector {
        return {
            x: Numeric.clamp(Math.floor(vector.x / this.cellSize), 0, this.width),
            y: Numeric.clamp(Math.floor(vector.y / this.cellSize), 0, this.height)
        };
    }
}

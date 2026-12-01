# 2026-12-01 · 工程目录说明归档

## 任务记录

任务“说明工程目录结构”状态为“待验收”，关联 commit 为本记录提交。

- 用户要求解释工程目录结构；本轮只说明现状，不修改代码。
- 负责人：主 Agent、doc-reviewer、board-keeper。
- 主 Agent 已检查目录、入口与工作区配置，目录职责如下。

| 目录或文件 | 当前职责 |
| --- | --- |
| `tank-brawl/` | 独立可玩的单机坦克原型；其中 `dist/` 是直接维护的静态源码，`tests/` 为原型测试 |
| `client/` | 既有多人 `tank-io` 客户端工作区，入口目前仍为 ready 占位 |
| `server/` | 既有多人项目服务端，包含账号、JWT、SQLite、WebSocket 与游戏骨架 |
| `common/` | 多人项目共享代码工作区 |
| `pnpm-workspace.yaml` | 仅注册 `client`、`server`、`common` 三个工作区；根 `pnpm test` 不包含原型测试，原型使用 `npm test --prefix tank-brawl` |
| `docs/`、`.sisyphus/` | 说明、进度和设计文档 |
| `tests/e2e/` | 根项目端到端冒烟测试 |

## 验收与关联记录

- 验收标准：说明与实际文件及工作区配置一致，明确原型源码和多人项目骨架的区别；Markdown 检查与文档审查通过。
- 本轮不修改代码，不运行游戏测试。
- 上轮“登记 master 单分支验收结果”已提交 `4020579` 并同步；本轮看板据此回填为“已完成”。
- 本归档后续仅追加，不覆盖已有记录。


> 历史路径仅指当时结构，当前见 [单机 TypeScript 工程重构方案](../single-game-layout.md)。

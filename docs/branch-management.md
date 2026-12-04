# 分支管理说明

## 当前规则

2026-12-04 用户要求 GitHub Pages 接入 ECS 联机服务，按 [Pages 联机接入设计](pages-multiplayer.md) 将已验收的联机开发分支快进整合到 `master` 并发布；`master` 同时提供单机与多人入口，开发分支保留。发布状态以当前看板与对应工作流结果为准。目录结构及验收方式见 [单机项目目录说明](single-game-layout.md)。

## 历史说明

2026-12-03 按用户要求创建 `codex/multiplayer-local` 分支，当时 `master` 保留单机版本，联机阶段不合并或推送；本轮 Pages 联机发布要求覆盖这一阶段限制。

2026-12-01 曾将旧多人项目与 `tank-brawl-prototype` 的历史完整合并到 `master`，随后删除原型分支。该次分支整理保留了两套代码；后续按用户要求清理旧多人代码，并将单机游戏提升至仓库根目录。

旧项目的提交历史仍可通过 Git 查询，此前工作区只维护单机游戏；本轮联机开发范围以 [多人联机设计](multiplayer.md) 为准。此前分支整理的验收记录见 [历史归档](progress-history/2026-12-01-master-only.md)。

# 坦克大乱斗项目进度看板

> 由 `board-keeper` 维护。当前快照：2026-12-01，单机 TypeScript 工程目录方案修订中。

## 当前里程碑

只保留单机《坦克大乱斗》，按源码与编译产物分离的工程目录重构，删除旧多人项目文件。源码放入 `src/`，音频放入 `public/assets/`，根 `index.html` 作为页面入口；`dist/` 仅为生成产物且不提交。

用户已确认将 JavaScript 同步迁移为真正的 TypeScript 源码，使用 Vite 与 TypeScript 构建；测试保留 `.cjs` 并通过 `tsx` 引用 `src/*.ts` 执行。原先直接提升源码到根 `dist/` 的方案已失效，修订后的设计须重新审查。

## 当前任务

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
| --- | --- | --- | --- | --- | --- |
| 明确单机 TypeScript 工程重构方案 | 主 Agent、doc-reviewer、board-keeper | 待验收 | 明确标准工程布局、源码迁移范围、删除范围及验收；类型策略明确；Markdown 与文档重新审查通过；设计独立提交 | [目录重构方案](single-game-layout.md) | 本记录提交 |
| 重构为单机 TypeScript 工程 | 主 Agent、doc-reviewer、board-keeper | 进行中 | 根 npm test 的 8 个脚本、build 与 typecheck 全部通过；玩法不变；资源完整；dist 不跟踪；旧项目清除；当前说明正确；审查与提交完成 | [目录重构方案](single-game-layout.md) | 尚未提交 |

- 当前仅修订方案及文档记录，源码尚未移动；主 Agent 已按用户删除另一套项目的要求清理旧多人设计文档及 5 月归档。
- 本轮归档：[2026-12-01-single-game-layout.md](progress-history/2026-12-01-single-game-layout.md)。

## 已完成的单机相关任务

以下为历史结果，目录和分支描述反映当时状态；当前结构以本轮方案及后续验收为准。旧多人项目的详细看板和已删除文档可从 Git 历史查阅。

| 任务名 | 负责 Agent | 状态 | 验收结果 | 关联文档 | 关联 commit |
| --- | --- | --- | --- | --- | --- |
| 迁移坦克大乱斗源码到 GitHub | 主 Agent、doc-reviewer、board-keeper | 已完成 | 原型文件校验一致；7 个测试脚本通过；远程交付核验完成 | [迁移归档](progress-history/2026-12-01-tank-brawl-import.md) | `71f69cf`、`f0358e8`、`349f233`、`75a0769` |
| 增加坦克血量表情 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 血量分档、伤害治疗切换及死亡隐藏验证通过；8 个测试脚本与浏览器验收通过 | [表情归档](progress-history/2026-12-01-tank-expressions.md) | `acda1bd`、`38c3fb8`、`4c5c841` |
| 调整坦克表情显示节奏 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 间歇显示、暂停冻结、上下分离布局验证通过；8 个测试脚本与浏览器验收通过 | [节奏归档](progress-history/2026-12-01-tank-expression-timing.md) | `58c23bf`、`2d74038`、`db79b2c` |
| 明确 master 单分支管理规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 规则经文档审查并独立提交 | [分支管理说明](branch-management.md) | `501ef67` |
| 统一项目为 master 单分支 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 双侧历史保留；本地及远程仅 master，提交一致；原型 8 个测试脚本通过 | [分支归档](progress-history/2026-12-01-master-only.md) | `6400197` |
| 登记 master 单分支验收结果 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 看板与归档审查通过，已提交同步 | [分支归档](progress-history/2026-12-01-master-only.md) | `4020579` |
| 说明工程目录结构 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 当时目录与三包工作区关系核验通过，文档已审查提交 | [目录说明归档](progress-history/2026-12-01-project-structure.md) | `4c76484` |

## 状态与记录规则

- 状态枚举：`待办` / `进行中` / `待验收` / `已完成` / `已关闭`。
- 任务完成须符合 `AGENTS.md` 的文档审查、自动验收、提交和看板归档要求。
- 单机历史归档保留在 `docs/progress-history/`，后续仅追加；旧多人文档本轮删除源于用户明确要求。

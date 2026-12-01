# 2026-12-01 · 坦克大乱斗迁移进度归档

以下为迁移启动时的完整看板快照。后续证据仅追加，不覆盖历史。

# tank-io 项目进度看板

> 由 `board-keeper` 维护。每次对话结束时刷新本文件，并将历史快照归档至 `docs/progress-history/`。
> 当前快照对应：**2026-05-09 21:19** 对话轮次（v1.5 Momus OKAY 阶段收束）。

---

## 当前里程碑：W0 立项阶段（即将收束 → W1 启动）

- **MVP 目标周期**：W1–W6（4–6 周）
- **当前位置**：W0（立项设计）即将完成；下一对话开启 W1 Day 1（E1-S1.1 monorepo 初始化）
- **关键交付**：MVP 立项计划书 v1.5（`.sisyphus/plans/tank-io-mvp-v1.md`，1407 行）+ 10 个骨架/stub/配置文件（`.sisyphus/plans/skeletons/`）

---

## 任务列表

### W0 · 立项设计（即将收束）

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
|---|---|---|---|---|---|
| MVP 玩法 + MDA 分析 | 主 Agent + Oracle | 已完成 | §2.5 16 条 DC（DC1.1–DC6.6）落地 | `tank-io-mvp-v1.md` §2 | _即将创建_ |
| 技术栈选型与架构设计 | 主 Agent + librarian | 已完成 | §3–§7 + §13.B 11 条 ADR 落地 | `tank-io-mvp-v1.md` §3–§7、§13.B | _即将创建_ |
| WBS 任务拆解（10 Epic） | 主 Agent | 已完成 | §9 E1–E10 拆到 Story（部分到 Task）；§9.5 QA 表覆盖 | `tank-io-mvp-v1.md` §9 | _即将创建_ |
| Suroi 派生骨架精读与落盘 | librarian + 主 Agent | 已完成 | F1–F5 五骨架真实落盘 + SHA-256 校验 | `tank-io-mvp-v1.md` §13.C、`.sisyphus/plans/skeletons/F1-F5*.ts` | _即将创建_ |
| 地图与 UI 蓝图 | 主 Agent | 已完成 | §13.D 80×80 ASCII 地图 + 升级菜单 UI 草图 + HUD 规范 + 渲染层级 | `tank-io-mvp-v1.md` §13.D | _即将创建_ |
| Stub + Playwright bootstrap | 主 Agent | 已完成 | 3 stub（gameObject/player/bullet）+ F6 双文件落盘；§9 E1 增 S1.5/S1.6；§13.C.6 cp 时序约束 | `tank-io-mvp-v1.md` §13.C.6/§9.2/§9.5、`.sisyphus/plans/skeletons/F5-stub-*.ts`、`F6-*.ts` | _即将创建_ |
| **完成 tank-io MVP 立项计划书 v1.5（Momus OKAY）** | 主 Agent + Momus | **待验收 → 已完成** | Momus v1.5 复审 OKAY；doc-reviewer APPROVED；board-keeper 已更新；commit 完成 | 本表 + `tank-io-mvp-v1.md` v1.5 | _本次对话即将提交_ |

### W1 · 工程脚手架与账号系统（待办）

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 |
|---|---|---|---|---|
| E1-S1.1 monorepo 初始化 | Backend | 待办 | `pnpm install && pnpm -r typecheck` 0 退出 | §9.5 E1 |
| E1-S1.2 三包骨架 | Backend + Frontend | 待办 | client/server/common 各有 package.json + 入口；`pnpm -r build` 通过 | §9.5 E1 |
| E1-S1.3 ESLint + Prettier | Backend | 待办 | `as any` / `@ts-ignore` 触发 lint 失败 | §9.5 E1 |
| E1-S1.4 GitHub Actions CI | Backend | 待办 | 带 `as any` PR CI fail；移除后通过 | §9.5 E1 |
| E1-S1.5 Playwright bootstrap | Backend | 待办 | 按 §13.C.6 F6 命令拷贝 + `pnpm test:e2e` 通过 2 冒烟 | §9.5 E1、§13.C.6 |
| E1-S1.6 一键启动脚本 | Backend | 待办 | `pnpm dev` 5s 内双端就绪 | §9.5 E1 |
| E1-S5 paste-suroi-skeletons | Backend | 待办（W2 Day 1–3） | 按 §13.C.6 cp 清单逐文件拷贝 + `pnpm -F server typecheck` 通过 | §13.C.6 |
| E2-S2.1 SQLite 初始化 | Backend | 待办 | `tankio.db` 含 users/stats 表 | §9.5 E2 |
| E2-S2.2 注册接口 | Backend | 待办 | 重复注册 409 | §9.5 E2 |
| E2-S2.3 登录接口 | Backend | 待办 | JWT 返回；错误密码 401 | §9.5 E2 |
| E2-S2.4 JWT 鉴权 | Backend | 待办 | 伪造 token WS close 4001 | §9.5 E2 |

### W2–W6 · 后续 Epic（概览）

| Epic | 周 | 状态 |
|---|---|---|
| E3 客户端骨架（大厅/登录 UI） | W1 | 待办 |
| E4 WS 通信与协议 | W1–W2 | 待办 |
| E5 服务端模拟核心 | W2 | 待办（含 paste-skeletons E1-S5） |
| E6 移动同步 | W2–W3 | 待办 |
| E7 战斗系统 | W3 | 待办 |
| E8 物资 / 拾取 / buff / XP / 升级 / 空投 / 结算 | W4 | 待办 |
| E9 反作弊基线 | W5 | 待办 |
| E10 抛光 | W5–W6 | 待办 |

---

## 状态枚举

- `待办` / `进行中` / `待验收` / `已完成` / `已关闭`

## 强制检查清单（任务完成判定，引自 AGENTS.md）

任务标记为 **已完成** 必须同时满足：

- [ ] 设计文档已更新且经 `doc-reviewer` 通过
- [ ] 代码实现与文档一致（`doc-reviewer` 通过）
- [ ] 自动验收全部通过
- [ ] 已执行 `git commit`，message 为任务名
- [ ] `board-keeper` 已更新 `docs/PROGRESS.md` 并归档历史

---

## 历史归档

- `docs/progress-history/2026-05-09-2119.md` — v1.5 Momus OKAY，立项收束（本次对话快照）

> 历史只追加、不覆盖、不删除。


## 2026-12-01 · 单机坦克大乱斗源码迁移

当前里程碑：将已完成的单机《坦克大乱斗》原型以未压缩源码目录交付到本仓库，并上传独立 GitHub 分支。既有 tank-io 项目与本地主分支的未推送提交保留。

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
| --- | --- | --- | --- | --- | --- |
| 迁移坦克大乱斗源码到 GitHub | 主 Agent、doc-reviewer、board-keeper | 进行中 | 原始源码、目标本地副本和发布副本哈希一致；7 个测试脚本通过；排除 outputs、嵌套 .git、.openai、压缩包及凭证；独立分支推送与远程回读核验通过 | [迁移说明](tank-brawl-import.md) | 待提交 |

- 发布分支：`tank-brawl-prototype`，基于远程 `origin/master`。
- 交付位置：`tank-brawl/`，包括可直接运行的游戏文件、素材、测试及说明。
- 当前证据：迁移工作已启动；测试、审查、提交及推送结果待主 Agent 提供。
- 本轮归档：[2026-12-01-tank-brawl-import.md](progress-history/2026-12-01-tank-brawl-import.md)。


## 2026-12-01 · 自动验收通过，等待发布

任务“迁移坦克大乱斗源码到 GitHub”状态更新为“待验收”。

- 迁移说明提交：`71f69cf`；模块隔离说明提交：`f0358e8`。两阶段文档审查均已通过。
- 源码清单共 22 个文件，20 个原文件字节完全一致；新增 `.gitignore` 和 `package.json` 模块边界，解决父项目 ESM 对 CommonJS 测试的影响。
- 自动测试日志 `/tmp/ai-tank-import-tests.txt`：7 个测试脚本通过，0 失败。
- 主 Agent 已核验副本哈希和凭证模式；仅复制 README、dist、tests，排除生成记录 outputs、站点配置 .openai、嵌套 .git 及压缩包。
- 源码提交与独立分支推送回读仍待完成，不提前登记发布成功。


## 2026-12-01 · 发布与本地交付验收通过

任务“迁移坦克大乱斗源码到 GitHub”状态更新为“已完成”。

- 源码提交：[`349f233252a83893b4dc2b067d6e97a2bd9e87ea`](https://github.com/jwk000/ai-tank/commit/349f233252a83893b4dc2b067d6e97a2bd9e87ea)，提交名为“迁移坦克大乱斗源码到 GitHub”。
- 发布位置：[GitHub tank-brawl-prototype 分支源码目录](https://github.com/jwk000/ai-tank/tree/tank-brawl-prototype/tank-brawl)。推送完成后，`git ls-remote` 提交一致。
- GitHub API 回读 22 个 `tank-brawl/` 文件的 blob 哈希，逐一等于本地 `git hash-object`；证据保存于 `/tmp/ai-tank-github-tree.json`。
- 用户目录 `~/ai-games/ai-tank/tank-brawl/` 已交付全部 22 个未压缩文件，与发布副本逐字节一致。
- 从用户目标目录运行 `npm test`，结果为 7 个测试脚本通过、0 失败，日志为 `/tmp/ai-tank-local-tests.txt`。
- `doc-reviewer` 最终源码一致性审查通过；此前迁移说明与模块隔离说明审查均已通过。
- 原始本地 `master` 提交 `3c8ff70` 及其 20 个未推送旧提交继续保留。主 Agent 随后完成看板提交推送与目标工作区分支切换。


> 历史路径仅指当时结构，当前见 [单机 TypeScript 工程重构方案](../single-game-layout.md)。

# tank-io 项目进度看板

> 由 `board-keeper` 维护。每次对话结束时刷新本文件，并将历史快照归档至 `docs/progress-history/`。
> 当前快照对应：2026-12-01，分支整理进行中。早期里程碑与下方记录保留为历史。

---

## 当前里程碑：W0 立项阶段（即将收束 → W1 启动）

- **MVP 目标周期** ：W1–W6（4–6 周）
- **当前位置** ：W0（立项设计）即将完成；下一对话开启 W1 Day 1（E1-S1.1 monorepo 初始化）
- **关键交付** ：MVP 立项计划书 v1.5（`.sisyphus/plans/tank-io-mvp-v1.md`，1407 行）+ 10 个骨架/stub/配置文件（`.sisyphus/plans/skeletons/`）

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

> 以下为当时交付记录，分支名称表示当时状态；当前分支规则以 [分支管理说明](branch-management.md) 为准。

当前里程碑：将已完成的单机《坦克大乱斗》原型以未压缩源码目录交付到本仓库，并上传独立 GitHub 分支。既有 tank-io 项目与本地主分支的未推送提交保留。

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
| --- | --- | --- | --- | --- | --- |
| 迁移坦克大乱斗源码到 GitHub | 主 Agent、doc-reviewer、board-keeper | 已完成 | 原始源码、目标本地副本和发布副本哈希一致；7 个测试脚本通过；排除 outputs、嵌套 .git、.openai、压缩包及凭证；独立分支推送与远程回读核验通过 | [迁移说明](tank-brawl-import.md) | 说明：`71f69cf`、`f0358e8`；源码：[`349f233`](https://github.com/jwk000/ai-tank/commit/349f233252a83893b4dc2b067d6e97a2bd9e87ea) |

- 发布分支：[`tank-brawl-prototype`](https://github.com/jwk000/ai-tank/tree/tank-brawl-prototype/tank-brawl)，基于远程 `origin/master`。
- 交付位置：`tank-brawl/`，包括可直接运行的游戏文件、素材、测试及说明。
- 当前证据：迁移说明已提交 `71f69cf`，模块隔离说明已提交 `f0358e8`，两阶段文档审查均由 `doc-reviewer` 通过。
- 源码清单：`tank-brawl/` 已提交并上传 22 个文件；20 个原文件字节完全一致，新增 `.gitignore` 与 `package.json`，用于源码跟踪和隔离父项目的 ESM 配置。
- 自动验收：`/tmp/ai-tank-import-tests.txt` 记录 7 个测试脚本通过、0 失败。主 Agent 已完成副本哈希校验与凭证模式扫描；仅复制 README、dist、tests，排除原 outputs、.openai、.git 和压缩包。
- 最终验收：源码提交 `349f233252a83893b4dc2b067d6e97a2bd9e87ea` 已推送，`git ls-remote` 返回提交一致；GitHub API 回读的 22 个文件 blob 哈希逐一匹配本地 `git hash-object`，记录于 `/tmp/ai-tank-github-tree.json`。
- 本地交付：`~/ai-games/ai-tank/tank-brawl/` 的 22 个文件与发布副本逐字节一致；从该目录运行 `npm test`，7 个测试脚本通过、0 失败，日志为 `/tmp/ai-tank-local-tests.txt`。
- 审查结果：`doc-reviewer` 最终源码一致性审查通过；主 Agent 完成远程和本地交付核验，任务登记为已完成。
- 本轮归档：[2026-12-01-tank-brawl-import.md](progress-history/2026-12-01-tank-brawl-import.md)。


## 2026-12-01 · 坦克血量表情

> 以下为当时交付记录，当前分支规则以 [分支管理说明](branch-management.md) 为准。

当前里程碑：为坦克增加随生命值变化的可见表情，保持既有玩法与数值规则。

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
| --- | --- | --- | --- | --- | --- |
| 增加坦克血量表情 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 1 点生命显示惊慌、2～4 点显示警惕、5 点显示自信；伤害和治疗后及时切换；死亡隐藏；参数集中配置；现有测试通过；浏览器验证与 GitHub 同步完成 | [血量表情说明](tank-brawl-expressions.md) | 设计：`acda1bd`；代码：[`38c3fb8`](https://github.com/jwk000/ai-tank/commit/38c3fb84d3b26f182c7fd21cabd216a3ac1242c4) |

- 当前证据：设计说明已提交 `acda1bd`，血量表情已实现。
- 自动测试：`/tmp/ai-tank-expressions-tests.txt` 记录 8 个测试脚本通过、0 失败；新增覆盖 1、2、3、4、5 点生命边界、伤害和治疗切换、死亡隐藏、配置阈值及非法参数。
- 浏览器验证：主 Agent 已检查三档表情实际渲染，游戏内名字旁布局没有覆盖，控制台无错误。
- 最终审查：实现与 README 已由 `doc-reviewer` 审查通过。
- GitHub 同步：代码提交 `38c3fb84d3b26f182c7fd21cabd216a3ac1242c4` 已推送至 `tank-brawl-prototype`；主 Agent 使用 `git ls-remote origin refs/heads/tank-brawl-prototype` 回读，SHA 完全一致。测试、浏览器验收和发布核验均完成。
- 本轮归档：[2026-12-01-tank-expressions.md](progress-history/2026-12-01-tank-expressions.md)。


## 2026-12-01 · 坦克表情显示节奏调整

> 以下为当时交付记录，当前分支规则以 [分支管理说明](branch-management.md) 为准。

当前里程碑：让坦克血量表情按游戏时间间歇显示，并缩小尺寸、分离名字与表情的布局。

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
| --- | --- | --- | --- | --- | --- |
| 调整坦克表情显示节奏 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 开局隐藏，游戏时间 5 秒首次出现，每 5 秒显示 1 秒；暂停冻结节奏；表情缩为 14 像素，位于坦克正上方，名字保留在坦克下方稳定居中且不重叠；阈值、间隔、时长、尺寸、间距集中配置；测试与浏览器验收通过；GitHub 同步完成 | [血量表情说明](tank-brawl-expressions.md) | 设计：`58c23bf`；代码：[`2d74038`](https://github.com/jwk000/ai-tank/commit/2d74038c77a663b7443ce31456e1c179cbab16e3) |

- 工作目录：`~/ai-games/ai-tank/`；发布分支沿用 `tank-brawl-prototype`。
- 当前证据：设计提交 `58c23bf`；实现已完成。名字保持原有坦克下方位置（`labelOffsetPixels: +18`），表情独立放在坦克正上方。
- 自动测试：`/tmp/ai-tank-expression-timing-tests.txt` 记录 8 个测试脚本全部通过、0 失败；新增周期边界、可配置时长、暂停冻结与重开隐藏的真实渲染循环验证。
- 浏览器验证：主 Agent 截图确认开局隐藏、14 像素表情在顶部居中显示、随后隐藏；名字保持下方且未挪动，控制台 errors 和 warns 均为空。
- 最终审查：`doc-reviewer` 对实现及 README 的最终审查通过。
- GitHub 同步：代码提交 `2d74038c77a663b7443ce31456e1c179cbab16e3` 已推送，主 Agent 使用 `git ls-remote` 回读完全一致；实现、测试、浏览器验收及发布核验已完成。
- 本轮归档：[2026-12-01-tank-expression-timing.md](progress-history/2026-12-01-tank-expression-timing.md)。


## 2026-12-01 · 统一项目分支

当前里程碑：完整保留旧项目与单机坦克原型的提交历史，将开发和发布统一到 `master`。

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
| --- | --- | --- | --- | --- | --- |
| 明确 master 单分支管理规则 | 主 Agent、doc-reviewer、board-keeper | 待验收 | 分支管理说明明确保留两侧历史、统一 master 的范围与验收；Markdown 检查与文档审查通过；单独提交文档 | [分支管理说明](branch-management.md) | 尚未提交 |
| 统一项目为 master 单分支 | 主 Agent、doc-reviewer、board-keeper | 进行中 | 两侧原提交均为最终 master 的祖先；游戏源码不变；原型 8 个测试脚本通过；本地及远程仅 master 且 SHA 一致；文档审查、提交与归档完成 | [分支管理说明](branch-management.md) | 尚未提交 |

- 整理前：本地 `master` 为 `3c8ff70`，`tank-brawl-prototype` 为 `db79b2c`；两侧分别有 20 个与 10 个独有提交。
- 已确认：合并预检无冲突。原型 8 个测试脚本已通过（主 Agent 提供）；合并、推送、分支清理及最终审查尚未完成。
- 本轮归档：[2026-12-01-master-only.md](progress-history/2026-12-01-master-only.md)。

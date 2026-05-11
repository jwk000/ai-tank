# tank-io 项目进度看板

> 由 `board-keeper` 维护。每次对话结束时刷新本文件，并将历史快照归档至 `docs/progress-history/`。
> 当前快照对应：**2026-05-11 10:47** 对话轮次（W1 E1 工程脚手架与工具链 6 Story 全部完成）。

---

## 当前里程碑：W1 工程脚手架（E1 已收束 → E2 启动）

- **MVP 目标周期**：W1–W6（4–6 周）
- **当前位置**：W1 Day 1–5 任务全部完成（E1-S1.1 ~ E1-S1.6 6 Story 全过）；下一对话开启 W1 后半段 — E2 账号系统（S2.1 ~ S2.4）
- **关键交付**：
  - 文档：MVP 立项计划书 **v1.6**（Node v22 LTS 升级 + pnpm@11.x + Playwright@1.x 显式锁定）
  - 代码：pnpm workspaces monorepo（client/server/common 三包，build/typecheck/lint/format/e2e 全链可跑）
  - CI：GitHub Actions `.github/workflows/ci.yml`（lint + format:check + typecheck + build + test + e2e）
  - 自动化：`pnpm dev` 一键启动双端（实测 2 秒就绪，5 秒上限内）

---

## 任务列表

### W0 · 立项设计（已收束）

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
|---|---|---|---|---|---|
| MVP 玩法 + MDA 分析 | 主 Agent + Oracle | 已完成 | §2.5 16 条 DC（DC1.1–DC6.6）落地 | `tank-io-mvp-v1.md` §2 | `ed8295d` |
| 技术栈选型与架构设计 | 主 Agent + librarian | 已完成 | §3–§7 + §13.B 11 条 ADR 落地 | `tank-io-mvp-v1.md` §3–§7、§13.B | `ed8295d` |
| WBS 任务拆解（10 Epic） | 主 Agent | 已完成 | §9 E1–E10 拆到 Story（部分到 Task）；§9.5 QA 表覆盖 | `tank-io-mvp-v1.md` §9 | `ed8295d` |
| Suroi 派生骨架精读与落盘 | librarian + 主 Agent | 已完成 | F1–F5 五骨架真实落盘 + SHA-256 校验 | `tank-io-mvp-v1.md` §13.C、`.sisyphus/plans/skeletons/F1-F5*.ts` | `ed8295d` |
| 地图与 UI 蓝图 | 主 Agent | 已完成 | §13.D 80×80 ASCII 地图 + 升级菜单 UI 草图 + HUD 规范 + 渲染层级 | `tank-io-mvp-v1.md` §13.D | `ed8295d` |
| Stub + Playwright bootstrap | 主 Agent | 已完成 | 3 stub（gameObject/player/bullet）+ F6 双文件落盘；§9 E1 增 S1.5/S1.6；§13.C.6 cp 时序约束 | `tank-io-mvp-v1.md` §13.C.6/§9.2/§9.5、`.sisyphus/plans/skeletons/F5-stub-*.ts`、`F6-*.ts` | `ed8295d` |
| 完成 tank-io MVP 立项计划书 v1.5（Momus OKAY） | 主 Agent + Momus | 已完成 | Momus v1.5 复审 OKAY；doc-reviewer APPROVED；board-keeper 已更新；commit 完成 | 本表 + `tank-io-mvp-v1.md` v1.5 | `ed8295d` |

### W1 · 工程脚手架（E1 已完成）

| 任务名 | 负责 Agent | 状态 | 验收实证 | 关联文档 | 关联 commit |
|---|---|---|---|---|---|
| 文档变更：§3.1/§3.3 Node v20 LTS → v22 LTS | 主 Agent + doc-reviewer | 已完成 | §3.1 表升级；§3.3 锁定块新增 `node@22.x` / `pnpm@11.x` / `@playwright/test@1.x`；追加 v1.6 Changelog | `tank-io-mvp-v1.md` §3.1 / §3.3 / v1.6 Changelog | `d1b489c`, `dae529a` |
| **E1-S1.1 monorepo 初始化** | Backend | 已完成 | `pnpm install` + `pnpm -r typecheck` 双 0 退出；生成 `pnpm-lock.yaml` | §9.5 E1 / S1.1 | `37eadfd` |
| **E1-S1.2 三包骨架** | Backend + Frontend | 已完成 | `pnpm -r build` 三包全过：common（tsc -b）+ server（tsc -b）+ client（vite build 39ms）；`server /health` 返回 200 JSON | §9.5 E1 / S1.2 | `c5d060e` |
| **E1-S1.3 ESLint + Prettier** | Backend | 已完成 | 干净代码 `pnpm lint` 通过；canary 三种逃逸（`as any` / `@ts-ignore` / `@ts-expect-error`）均被拦截；`pnpm format:check` 通过 | §9.5 E1 / S1.3、§11.1 | `83d6cf0` |
| **E1-S1.4 GitHub Actions CI** | Backend | 已完成 | `.github/workflows/ci.yml` 含 7 steps（pnpm + Node 22 + lint + format:check + typecheck + build + test + e2e）；本地完整模拟 CI 全过；反向验证 `as any` 触发 lint fail | §9.5 E1 / S1.4 | `3907b50` |
| **E1-S1.5 Playwright bootstrap** | Backend | 已完成 | 按 §13.C.6 cp F6 双文件，SHA-256 校验匹配（`2fb2f98480cdbf10` / `fb2f0bcaaeab07a8`）；`pnpm test:e2e`：2 pass + 1 skip（双 tab 模板，待 E3/E6） | §9.5 E1 / S1.5、§13.C.6 | `c149def` |
| **E1-S1.6 一键启动脚本** | Backend | 已完成 | `pnpm dev` 实测 **2s 内**双端就绪（5s 上限内）；`http://localhost:5173` 200；`http://localhost:8080/health` 200 + `{ok,tickHz:30,protocol:1}` | §9.5 E1 / S1.6 | `5d6a74d` |

### W1 · 账号系统（E2，下次对话开始）

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 |
|---|---|---|---|---|
| E2-S2.1 SQLite 初始化 | Backend | 待办 | `tankio.db` 含 users/stats 表 | §9.5 E2 / §4.5 |
| E2-S2.2 注册接口 | Backend | 待办 | 重复注册 409 | §9.5 E2 |
| E2-S2.3 登录接口 | Backend | 待办 | JWT 返回；错误密码 401 | §9.5 E2 |
| E2-S2.4 JWT 鉴权 | Backend | 待办 | 伪造 token WS close 4001 | §9.5 E2 / §4.6 |

### W2 · 服务端模拟核心（待办）

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 |
|---|---|---|---|---|
| E1-S5 paste-suroi-skeletons | Backend | 待办（W2 Day 1–3） | 按 §13.C.6 cp 清单逐文件拷贝 + `pnpm -F server typecheck` 通过 | §13.C.6 |
| E5-S5.1 ~ S5.7 | Backend | 待办 | 30Hz 主循环 + grid CRUD + 程序生成地图 + ECS-lite + 圆/AABB + swept 子弹 + 房间生命周期 | §9.5 E5 |

### W2–W6 · 后续 Epic（概览）

| Epic | 周 | 状态 |
|---|---|---|
| E3 客户端骨架（大厅/登录 UI） | W1 (末) ~ W2 | 待办 |
| E4 WS 通信与协议 | W1–W2 | 待办 |
| E5 服务端模拟核心 | W2 | 待办 |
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

- [x] 设计文档已更新且经 `doc-reviewer` 通过
- [x] 代码实现与文档一致（`doc-reviewer` 通过）
- [x] 自动验收全部通过
- [x] 已执行 `git commit`，message 为任务名
- [x] `board-keeper` 已更新 `docs/PROGRESS.md` 并归档历史

（以上 5 条对 W1 E1 全部 6 Story 与本对话的文档变更，逐 commit 满足）

---

## 本次对话产出概要（2026-05-11）

### 文档（2 commit）
1. `d1b489c` — §3.1/§3.3 Node v20 LTS → v22 LTS（v1.6 Changelog 留痕，先文档后代码）
2. `dae529a` — pnpm@10.x → @11.x（与本地 `npm i -g pnpm@latest` 实测 11.0.9 对齐）

### 代码（6 commit，逐 Story 提交）
1. `37eadfd` — E1-S1.1 monorepo 初始化（package.json + pnpm-workspace.yaml + tsconfig.base.json + .gitignore + .npmrc）
2. `c5d060e` — E1-S1.2 三包骨架（client + server + common，含 vite + tsx + composite tsconfig）
3. `83d6cf0` — E1-S1.3 ESLint + Prettier（flat config + canary 验证 3 种逃逸）
4. `3907b50` — E1-S1.4 GitHub Actions CI（`.github/workflows/ci.yml`）
5. `c149def` — E1-S1.5 Playwright bootstrap（cp F6 双文件 + SHA-256 校验）
6. `5d6a74d` — E1-S1.6 一键启动脚本（`run-p dev:server dev:client`，2s 内就绪）

### 关键技术决策（已就绪）
- pnpm 11.0.9 + Node v22+（本地）/ Node 22 LTS（CI）
- `engine-strict=true`，禁止跨包 hoist（`shamefully-hoist=false`），与 §11.2 模块边界一致
- `@typescript-eslint/no-explicit-any: error` + `ban-ts-comment` 全 4 项禁用
- TypeScript composite projects（common ← server / client 引用，支持 incremental tsc -b）
- Playwright webServer 双端并行启动 + reuseExistingServer（本地 reuse, CI 新起）

---

## 历史归档

- `docs/progress-history/2026-05-09-2119.md` — v1.5 Momus OKAY，立项收束
- `docs/progress-history/2026-05-11-1047.md` — W1 E1 工程脚手架 6 Story 全完成（本次对话快照）

> 历史只追加、不覆盖、不删除。

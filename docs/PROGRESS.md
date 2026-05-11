# tank-io 项目进度看板

> 由 `board-keeper` 维护。每次对话结束时刷新本文件，并将历史快照归档至 `docs/progress-history/`。
> 当前快照对应：**2026-05-11 12:50** 对话轮次（M1 "Hello Tank" 最小可玩包目标启动）。

---

## 当前里程碑：M1 "Hello Tank" 最小可玩包

- **目标**：4 名玩家分别注册→登录→进同一房间→**看到彼此 4 辆静止坦克**；离开/掉线 5s 内被其他玩家观察到坦克消失。
- **对应文档**：`tank-io-mvp-v1.md` §8.2 M1 验收 + §1.2 MVP 成功标准（核心循环最小子集）。
- **范围（用户已确认"不裁剪"，按文档完整 E2/E4/E5/E3）**：
  1. E2 全 4 Story（账号系统）
  2. E1-S5 paste-suroi-skeletons（§13.C.6 拷贝 F1~F5）
  3. E4 全 3 Story（二进制协议 + 量化 + Ping/Pong）
  4. E5 全 7 Story（30Hz 主循环 + grid + 地图 + ECS-lite + 碰撞 + swept 子弹 + 房间生命周期）
  5. E3 全 3 Story（登录页 / 大厅页 / 重连提示）
  6. M1 收束：战斗场景容器 + 静态坦克多人可见 + 4-tab Playwright 验收
- **工作量估算**：约 7 个工作日（与 §8.1 甘特图 M1 占 W1 全周一致）
- **关键交付**：浏览器 4 tab 同房间看到 4 辆静态坦克；服务端 30Hz tick 稳定；下行 < 1KB/s/玩家空闲态。
- **M1 验收脚本（Playwright + 手动）**：
  ```
  1. 4 个浏览器 tab 各自注册不同账号（验 E2）
  2. 全部登录并点"加入战斗"进入同一房间（验 E3 + E4 鉴权 + E5 房间）
  3. 每个 tab 看到 4 辆坦克（自己 + 3 个他人）（验 E5 广播 + 客户端渲染）
  4. 关闭任一 tab，其余 3 tab 在 5s 内看到该坦克消失（验 E5 生命周期 + 离线广播）
  5. 服务端 /health 持续 200，tick 计数稳定 30Hz ± 1
  6. WS 字节统计：空闲态下行 < 1KB/s/玩家
  ```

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

### M1 · 账号系统（E2）

| 任务名 | 负责 Agent | 状态 | 验收实证 / 标准 | 关联文档 | 关联 commit |
|---|---|---|---|---|---|
| E2-S2.1 SQLite 初始化 | Backend | 已完成 | `server/data/tankio.db` 生成；`.tables` 显示 `stats users`；users/stats schema 与 §4.5 一字不差；§4.5 补充 WAL+FK pragma 实现要求 | §9.5 E2 / §4.5 | `88bb3bd` |
| E2-S2.2 注册接口 | Backend | 已完成 | 6 场景实测：alice 首注册 200、重复 409、`u` 短/`p` 短各 400、空 body 400、未知路由 404；DB 校验 `users(id=1,alice,hashlen=60)` + `stats(1,0,0,0,0)` 事务双写成功；§4.6 校验链：username `[A-Za-z0-9_]{3,20}` / password [6,128] / body ≤4KB / bcrypt rounds=10 | §9.5 E2 / §4.3.1 / §4.5 / §4.6 | `8e13f6b` |
| E2-S2.3 登录接口 | Backend | 已完成 | 6 场景实测：正确密码 200+JWT、错误密码 401、不存在用户 401（信息泄露最小化，§4.6）、`u`/`p` 校验失败 400、空 body 400；JWT 解码验证 `header={alg:HS256}` + `payload={uid,username,iat,exp}` + TTL=86400s（§4.5 "token 过期时长=24h"）；sign/verify 闭环 4 场景全过（正常/篡改/垃圾/unknown）；jose@6.2.3（librarian 推荐，纯 ESM 零依赖） | §9.5 E2 / §4.3.1 / §4.5 / §4.6 | `dd56be7` |
| E2-S2.4 JWT 鉴权 | Backend | 进行中（下一步） | 伪造 token WS close 4001 | §9.5 E2 / §4.6 |

### M1 · 骨架拷贝 + WS 通信与协议（E1-S5 + E4）

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 |
|---|---|---|---|---|
| E1-S5 paste-suroi-skeletons | Backend | 待办 | 按 §13.C.6 cp 清单逐文件拷贝 + `pnpm -F server typecheck` 通过 | §13.C.6 |
| E4-S4.1 二进制编解码（common） | Network + Backend | 待办 | Vitest 往返；fuzz 1000 次无断言失败 | §9.5 E4 |
| E4-S4.2 量化函数 | Network + Backend | 待办 | Vitest 误差 < 0.5 像素 | §9.5 E4 |
| E4-S4.3 Ping/Pong | Network + Backend | 待办 | HUD 调试栏显示 RTT | §9.5 E4 |

### M1 · 服务端模拟核心（E5）

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 |
|---|---|---|---|---|
| E5-S5.1 30Hz 主循环 | Backend | 待办 | 60s 后 tick = 1800 ± 30 | §9.5 E5 |
| E5-S5.2 grid CRUD | Backend | 待办 | 100 实体 + 32 单位邻域查询；查询 < 1ms | §9.5 E5 |
| E5-S5.3 程序生成地图 | Backend | 待办 | 同 seed 同布局；无重叠 | §9.5 E5 |
| E5-S5.4 ECS-lite | Backend | 待办 | 1000 次增删无内存泄漏 | §9.5 E5 |
| E5-S5.5 圆-AABB 碰撞 | Backend | 待办 | 12 边界用例全过 | §9.5 E5 |
| E5-S5.6 swept 子弹 | Backend | 待办 | 100/100 次命中，不穿透 | §9.5 E5 |
| E5-S5.7 房间生命周期 | Backend | 待办 | 满员开战；最后一人结算；空房 30s 销毁 | §9.5 E5 |

### M1 · 客户端骨架（E3）

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 |
|---|---|---|---|---|
| E3-S3.1 登录页 | Frontend | 待办 | 注册→大厅；localStorage 含 token | §9.5 E3 |
| E3-S3.2 大厅页 | Frontend | 待办 | 加入战斗→战斗场景容器；背景 `#0E1116` 已渲染 | §9.5 E3 |
| E3-S3.3 重连提示 | Frontend | 待办 | server STOP 后 5s 内弹模态 + 重试按钮 | §9.5 E3 |

### M1 · 收束（多人可见验收）

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 |
|---|---|---|---|---|
| 战斗场景静态坦克渲染（4 tab 多人可见） | Frontend + Backend | 待办 | 4 tab 同房间，每 tab 看到 4 辆坦克；任一 tab 关闭后其余 5s 内见消失 | §8.2 M1 |
| Playwright two-tab join same room 解 skip + 4-tab 脚本 | Backend | 待办 | `pnpm test:e2e` 全通过；4-tab 脚本作为补充手测清单 | §9.5 E1 / S1.5 |

### W2–W6 · 后续 Epic（M2 起，概览）

| Epic | 周 | 状态 |
|---|---|---|
| E6 移动同步（预测+插值+纠正） | W2–W3 | 待办（M2 启动） |
| E7 战斗系统 | W3 | 待办（M2） |
| E8 物资 / 拾取 / buff / XP / 升级 / 空投 / 结算 | W4 | 待办（M3） |
| E9 反作弊基线 | W5 | 待办（M4） |
| E10 抛光（音效/调参/部署/内测） | W5–W6 | 待办（M4） |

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

## 本次对话产出概要（2026-05-11 12:50 起）

### 决策
- 用户确认 M1 "Hello Tank" 为最小可玩包目标（4 人同房间见到彼此静态坦克）
- 用户确认 **E5 不裁剪**，按文档完整 7 Story 实施（grid + 地图 + 碰撞 + swept 子弹一次到位）
- 任务顺序：E2 → E1-S5 skeletons → E4 → E5 → E3 → M1 收束

### 已完成（本对话）
1. `1b654a5` — board-keeper: 登记 M1 'Hello Tank' 里程碑目标 + 任务拆解
2. `88bb3bd` — **E2-S2.1 SQLite 初始化**
   - 依赖：`better-sqlite3@^11.10.0` + `@types/better-sqlite3@7.6.0`（落在 §3.3 锁定的 11.x）
   - 代码：`server/src/db/index.ts`（getDb 单例 + WAL + FK + IF NOT EXISTS 幂等建表）
   - 文档：§4.5 增补 Pragma 默认值实现要求
   - 验收：`server/data/tankio.db` 生成；sqlite3 CLI 验证 `users` `stats` 两表 schema 与 §4.5 一字不差
   - 全链路：pnpm-r typecheck/build/test/lint/format:check 全绿；LSP 无诊断
3. `8e13f6b` — **E2-S2.2 注册接口**
   - 依赖：`bcrypt@^5.1.1` + `@types/bcrypt@5.0.2`
   - pnpm 11 配置修正：移除 `package.json#pnpm`，迁移到 `pnpm-workspace.yaml` 使用 `allowBuilds` map（pnpm 11 新字段，替代旧 `onlyBuiltDependencies`）
   - 代码：
     - `server/src/auth/userRepo.ts`：`findUserByUsername` + `createUser`（事务内 users + stats 双写，保证 §4.5 FK 引用一致）
     - `server/src/auth/routes.ts`：`handleRegister`（输入校验 + bcrypt hash + 200/400/409/500 contract）
     - `server/src/main.ts`：HTTP server 路由分发接入 POST /register
   - 协议 contract（与 §9.5 E2 验收命令对齐）：`{u: string, p: string}` 短字段
   - 响应 contract：成功 `{ok:true, id, username}`；失败 `{ok:false, error:"<CODE>", message?}`
   - 校验链（§4.6 反作弊基线）：`USERNAME_REGEX=/^[A-Za-z0-9_]{3,20}$/`、`PASSWORD_MIN=6` / `PASSWORD_MAX=128`、`BODY_BYTES_LIMIT=4KB`、`BCRYPT_ROUNDS=10`
   - 验收 6 场景实测（黑盒 curl）：
     - R1 alice 首注册 → 200 `{ok,id:1,username:alice}`
     - R2 alice 重复 → 409 `{error:USERNAME_TAKEN}`
     - R3 username="ab" → 400 `{error:INVALID_USERNAME}`
     - R4 password="12" → 400 `{error:INVALID_PASSWORD}`
     - R5 空 body → 400 `{error:INVALID_BODY}`
     - R6 未知路由 → 404
   - DB 校验：`users(id=1, alice, hashlen=60)` + `stats(1, 0, 0, 0, 0)` 事务双写成功
   - 全链路：pnpm typecheck/lint/build 全绿

4. `dd56be7` — **E2-S2.3 登录接口**
   - 依赖选型（librarian 调研）：**`jose@6.2.3`** 替代 `jsonwebtoken`（后者 ESM 兼容性差，named import 失败；jose 纯 ESM + 零依赖 + 内置 TS 类型 + 70M 周下载）
   - 代码：
     - `server/src/auth/jwt.ts`：`signToken({uid,username})` + `verifyToken(token)` HS256，TTL=24h，secret 走 `TANKIO_JWT_SECRET` 环境变量（缺失时 dev fallback + console.warn）
     - `server/src/auth/routes.ts`：抽出 `parseCredentials` 给 register/login 复用；新增 `handleLogin`（bcrypt.compare + signToken；wrong-pwd 与 unknown-user 都返回 401 `INVALID_CREDENTIALS` 防 user enumeration）
     - `server/src/main.ts`：POST /login 路由分发
   - 协议 contract：`{u, p}` → 成功 `{ok:true, token, uid, username}` / 401 `{ok:false, error:"INVALID_CREDENTIALS"}`
   - 验收 6 场景实测：
     - L1 正确密码 → 200，token 解码 `payload={uid:1, username:"alice", iat, exp}` TTL=86400s
     - L2 错误密码 → 401 `INVALID_CREDENTIALS`
     - L3 不存在用户 → 401 `INVALID_CREDENTIALS`（与 L2 不可区分，§4.6 信息泄露最小化）
     - L4 username "ab" → 400 `INVALID_USERNAME`
     - L5 password "12" → 400 `INVALID_PASSWORD`
     - L6 空 body → 400 `INVALID_BODY`
   - sign/verify 闭环：正常 ↔ 闭环；篡改/垃圾/unknown 全返 null
   - 全链路：pnpm typecheck/lint/build 全绿

### 即将开始
- E2-S2.4 JWT WS 鉴权（伪造/过期 token close 4001）

---

## 历史归档

- `docs/progress-history/2026-05-09-2119.md` — v1.5 Momus OKAY，立项收束
- `docs/progress-history/2026-05-11-1047.md` — W1 E1 工程脚手架 6 Story 全完成
- `docs/progress-history/2026-05-11-1250.md` — M1 "Hello Tank" 启动前快照（本次对话起点）

> 历史只追加、不覆盖、不删除。

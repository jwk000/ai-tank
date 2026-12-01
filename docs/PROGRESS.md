# tank-io 项目进度看板

> 由 `board-keeper` 维护。每次对话结束时刷新本文件，并将历史快照归档至 `docs/progress-history/`。
> 当前快照对应：2026-12-01，工程目录说明待验收。早期里程碑与下方记录保留为历史。

---

## 当前里程碑：M1 "Hello Tank" 最小可玩包

- **目标** ：4 名玩家分别注册→登录→进同一房间→**看到彼此 4 辆静止坦克** ；离开/掉线 5s 内被其他玩家观察到坦克消失。
- **对应文档** ：`tank-io-mvp-v1.md` §8.2 M1 验收 + §1.2 MVP 成功标准（核心循环最小子集）。
- **范围（用户已确认"不裁剪"，按文档完整 E2/E4/E5/E3）**：
  1. E2 全 4 Story（账号系统）
  2. E1-S5 paste-suroi-skeletons（§13.C.6 拷贝 F1~F5）
  3. E4 全 3 Story（二进制协议 + 量化 + Ping/Pong）
  4. E5 全 7 Story（30Hz 主循环 + grid + 地图 + ECS-lite + 碰撞 + swept 子弹 + 房间生命周期）
  5. E3 全 3 Story（登录页 / 大厅页 / 重连提示）
  6. M1 收束：战斗场景容器 + 静态坦克多人可见 + 4-tab Playwright 验收
- **工作量估算** ：约 7 个工作日（与 §8.1 甘特图 M1 占 W1 全周一致）
- **关键交付** ：浏览器 4 tab 同房间看到 4 辆静态坦克；服务端 30Hz tick 稳定；下行 < 1KB/s/玩家空闲态。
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
| **E1-S1.6 一键启动脚本** | Backend | 已完成 | `pnpm dev` 实测 **2s 内** 双端就绪（5s 上限内）；`http://localhost:5173` 200；`http://localhost:8080/health` 200 + `{ok,tickHz:30,protocol:1}` | §9.5 E1 / S1.6 | `5d6a74d` |

### M1 · 账号系统（E2）

| 任务名 | 负责 Agent | 状态 | 验收实证 / 标准 | 关联文档 | 关联 commit |
|---|---|---|---|---|---|
| E2-S2.1 SQLite 初始化 | Backend | 已完成 | `server/data/tankio.db` 生成；`.tables` 显示 `stats users`；users/stats schema 与 §4.5 一字不差；§4.5 补充 WAL+FK pragma 实现要求 | §9.5 E2 / §4.5 | `88bb3bd` |
| E2-S2.2 注册接口 | Backend | 已完成 | 6 场景实测：alice 首注册 200、重复 409、`u` 短/`p` 短各 400、空 body 400、未知路由 404；DB 校验 `users(id=1,alice,hashlen=60)` + `stats(1,0,0,0,0)` 事务双写成功；§4.6 校验链：username `[A-Za-z0-9_]{3,20}` / password [6,128] / body ≤4KB / bcrypt rounds=10 | §9.5 E2 / §4.3.1 / §4.5 / §4.6 | `8e13f6b` |
| E2-S2.3 登录接口 | Backend | 已完成 | 6 场景实测：正确密码 200+JWT、错误密码 401、不存在用户 401（信息泄露最小化，§4.6）、`u`/`p` 校验失败 400、空 body 400；JWT 解码验证 `header={alg:HS256}` + `payload={uid,username,iat,exp}` + TTL=86400s（§4.5 "token 过期时长=24h"）；sign/verify 闭环 4 场景全过（正常/篡改/垃圾/unknown）；jose@6.2.3（librarian 推荐，纯 ESM 零依赖） | §9.5 E2 / §4.3.1 / §4.5 / §4.6 | `dd56be7` |
| E2-S2.4 JWT 鉴权 | Backend | 已完成 | 4 场景验收脚本 4/4 PASS（valid → JoinedPacket bytes / forged → close 4001 / expired → close 4001 / missing → close 4001 超时 3s）；全迁 uWebSockets.js@20.51 单端口 App；首包 binary JoinPacket（type=4 + JWT string）路径；状态机 `AWAITING_AUTH → AUTHENTICATED`；`activeSessions` Map by uid + 重复登录 close 4002 REPLACED；`safeEnd` 修复 uWS async-cork close 帧丢失（issue #1108/#1063）；Node v22.13.0（nvm install + rebuild better-sqlite3/bcrypt）；5 验收门 0 退出（typecheck/build/eslint/prettier/test）；doc-reviewer 二轮 PASS（代码 7/7 + doc patch 5/5） | §9.5 E2 / §4.4.2 / §4.6 / §4.7.1 / §13.C.7.1 | `5561894`（代码） / `06720ec`（docs v1.7） |

### M1 · 骨架拷贝 + WS 通信与协议（E1-S5 + E4）

| 任务名 | 负责 Agent | 状态 | 验收实证 / 标准 | 关联文档 | 关联 commit |
|---|---|---|---|---|---|
| E1-S5 paste-suroi-skeletons | Backend | 已完成 | F1-F5 骨架（含 3 stub）+ F7-F11 vendor + 6 packet stub 全部落盘；4 个验收门 0 退出：`pnpm -r typecheck` / `pnpm -r build` / `pnpm lint` / `pnpm format:check`；F4 SHA-256=`f1fdee88fd728141`（amend-2 修订后）；F7-F11 vendor SHA 与 §13.C.6.1 来源映射表一致 | §13.C.6 + ADR-011 amend-1/2/3 | `7e79536` / `a991644` / `8266fde` / `5bbdc61` / `245a4c5` / `5a06532` / `684efc3` / `3e1409e` |
| ADR-011-amend-1 vendor 扩边界（F7-F11 + §C.6.3 development condition + §C.6.4 全项目关 noUncheckedIndexedAccess） | 主 Agent + doc-reviewer + Oracle | 已完成 | doc-reviewer 16/16 + 16/16 + 18/20→20/20 三轮 PASS；Oracle 诊断 references 冲突；server/common 双向 typecheck 0 退出 | §13.C.6.1 / §13.C.6.3 / §13.C.6.4 | `7e79536` / `a991644` / `8266fde` / `5bbdc61` |
| ADR-011-amend-2 §C.7 E1-S5 收尾补丁（F4 骨架补完 M1+M2 + 6 packet stub M3 + Game.warn M4） | 主 Agent + doc-reviewer | 已完成 | doc-reviewer 20/20 PASS；M1：F4 删 `../definitions/bullets` import + 本地 BulletDefinition；M2：`BulletCollision.intersection` 收窄为 `NonNullable<IntersectionResponse>`；M3：6 stub 含 serialize/deserialize；M4：Game.warn(msg) | §13.C.7 | `245a4c5` |
| ADR-011-amend-3 §C.8 vendor lint/format 例外（ESLint + Prettier 静默豁免 + F3 复核更正） | 主 Agent + doc-reviewer | 已完成 | doc-reviewer 20/20 PASS + 复审 17/17 PASS；`eslint.config.js` ignores + `.prettierignore` 各加 10 条 vendor 路径（含 F3）；vendor 文件 0 修改；非 vendor 自研代码仍 100% 强制 lint/format | §13.C.8 | `5a06532` / `684efc3` |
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

## 本次对话产出概要（2026-05-11 20:25 起 · 续）

### 关键决策（本轮新增 11 个）
- 决策 1：恢复中断会话 → 选 A 继续 E1-S5
- 决策 2：选 1 文件 patch + Suroi 钉版抓取完整三文件
- 决策 3：选 B 受控 vendor amend（扩 vendor 边界）
- 决策 4：选 扩展 common exports 暴露 ./utils/*
- 决策 5：选 登记 amend 后 SHA-256，附 amend 前 SHA-256 注脚
- 决策 6：选 vendor cp ./misc 与 ./random 依赖零件，保留 hitbox 完整性
- 决策 7：选 加 development condition 指向 src/
- 决策 8：选 移除 server references，仅保留 development condition
- 决策 9 → 10：先选 common 包内局部关 → doc-reviewer 18/20 驳回 → 修订为全项目关 noUncheckedIndexedAccess
- 决策 11：选 「一并修完」F2 包类 stub + F4 骨架修复 + Game.warn
- 决策 12（自决）：lint/format 冲突 → ADR-011-amend-3 vendor 静默豁免（其他 3 选项均破坏既有约束）

### 已完成（本对话 · 续）

#### W2 Day 1 · E1-S5 paste-suroi-skeletons 闭环（8 commits）

5. `7e79536` — **ADR-011-amend-1 扩展 vendor 边界至 F7-F11**
   - 把 5 个 Suroi 上游零件（vector / math / hitbox / misc / random）verbatim 入库 `common/src/utils/`
   - §13.C.2 文件清单、§13.C.6 完整骨架代码索引、§13.C.6.1 amend-1 vendor 来源映射表（SHA-256 前 16）全部登记
   - 落盘 SHA（前 16）：F7=`c618a416613418b6` F8=`65e2e07aa28933ed` F9=`945c9b4aede8062d` F10=`e27e9b75911d7978` F11=`a368702d1a9608dc`
   - 上游 verbatim SHA（前 16）：vector=`198941622a65b4f2` math=`00f802422d8b8b0e` hitbox=`e1a1367f0873e5a3` misc=`224786afbc33c2d4` random=`a368702d1a9608dc`
   - doc-reviewer 16/16 PASS

6. `a991644` — **ADR-011-amend-1 §13.C.6.3 development condition 解析策略**
   - `common/package.json` 三子路径 exports（`.`/`./utils/*`/`./packets/*`）加 `development` 条件指向 `./src/*.ts`
   - `tsconfig.base.json` 加 `customConditions: ["development"]`
   - 解决 server typecheck 通过 import 图谱解析 common/src/*.ts 时的子路径未识别问题
   - doc-reviewer 16/16 PASS

7. `8266fde` — **ADR-011-amend-1 §13.C.6.3 补充移除 server references 决策**
   - Oracle 后台诊断（`ses_1e925f51affe53YPK5tMqkCJ2U`）定位 `references` 与 package exports 子路径条件解析冲突
   - `server/tsconfig.json` 删 `references: [{ path: "../common" }]`，仅保留 development condition 解析路径
   - 文档补充 references 与 customConditions 不兼容的根因分析

8. `5bbdc61` — **ADR-011-amend-1 §13.C.6.4 vendor strict 例外（全项目关 noUncheckedIndexedAccess）**
   - `tsconfig.base.json` 删除 `noUncheckedIndexedAccess: true`
   - doc-reviewer 首版 18/20 驳回（项 1/3 FAIL：误认为子项目 tsconfig 显式开 flag 能让 server typecheck 不重检 common 源码）→ 修订为「全项目关」后 20/20 PASS
   - 保留 `strict: true` 主体（7 子 flag）+ 其他独立 strict flags；只豁免 noUncheckedIndexedAccess 一项
   - 修复后 server typecheck 错误从 31 降至 4（server 视角）/ 9（common 视角）

9. `245a4c5` — **ADR-011-amend-2 §13.C.7 E1-S5 收尾补丁**
   - M1: F4-baseBullet.ts 删 `import { type BulletDefinition } from "../definitions/bullets"`（Suroi-only path），本地定义 `BulletDefinition { range, speed, damage }` 接口
   - M2: `BulletCollision.intersection` 类型从 `IntersectionResponse` 收窄为 `NonNullable<IntersectionResponse>`（修 TS18047，L146 `if (intersection)` 过滤已保证非空）
   - M3: 创建 6 个 packet stub（gameOver/input/joined/join/kill/update）—— 对象字面量 + 静态 serialize/deserialize 空体方法，与 F2 packetStream `Packets[type]` 调用约定对齐
   - M4: server/src/game.ts 加 `warn(msg: string): void { console.warn(...) }`
   - F4 落盘 SHA-256 由 amend-2 修订后变化：`e87bc9d4f126bcf3` → `f1fdee88fd728141`，§13.C.6 索引表对应行已更新
   - doc-reviewer 20/20 PASS

10. `5a06532` — **ADR-011-amend-3 §13.C.8 vendor lint/format 例外**
    - 验收阶段触发的第三类冲突：amend-1 立项起即不兼容（ESLint `no-explicit-any` / Prettier 风格 vs Suroi vendor verbatim 约束）
    - 决策：`eslint.config.js` `ignores` + `.prettierignore` 静默豁免 9 条 vendor 路径；不改任何 vendor 代码
    - 4 个备选方案（auto-fix / 全局放宽 / 跳过验收 / 例外登记）的对照分析全部纳入文档
    - doc-reviewer 20/20 PASS

11. `684efc3` — **ADR-011-amend-3 §13.C.8 F3 复核更正：豁免清单 9→10**
    - 落地配置阶段实测 prettier 输出包含 `server/src/utils/grid.ts`（与 amend-3 初版文档自相矛盾）
    - 修正：grid.ts 同属 Suroi 派生（§13.C.6 索引 F3），适用 §13.C.6 防滑坡，加入豁免清单（9→10）
    - 「F3 grid.ts 复核更正」内嵌修订段 + 验收清单数字同步更新

12. `3e1409e` — **E1-S5 paste-suroi-skeletons 代码落地** （27 文件改动 + 4114 行新增）
    - 新增 19 文件：
      - `common/src/utils/`：baseBullet.ts（amend-2 修订）+ byteStream.ts + vector.ts + math.ts + hitbox.ts + misc.ts + random.ts（7 个；F1 F4 F7-F11）
      - `common/src/packets/`：packetStream.ts + 6 个 packet stub（gameOver/input/joined/join/kill/update）
      - `server/src/`：game.ts + objects/{gameObject,player,bullet}.ts + utils/grid.ts（5 个；F5 + 3 stub + F3）
    - 改动 8 文件：amend-2 F4 skeleton、common/package.json（amend-1 §C.6.3）、tsconfig.base.json（amend-1 §C.6.3/4）、server/tsconfig.json（amend-1 §C.6.3）、eslint.config.js + .prettierignore（amend-3 §C.8）、server/src/auth/{jwt,routes}.ts（prettier --write 常规风格修复，非 vendor）
    - **4 个验收门 0 退出** ：typecheck 3/3 包 + build 3/3 包（vite 5 modules transformed）+ lint 0 errors + format:check All matched
    - doc-reviewer 17/17 PASS（Part A §13.C.8 F3 复核 + Part B 12 项代码-文档一致性）

### Oracle / Subagent 调用记录
- `ses_1e935d199ffeu7LqZWs2VNbO1q` — Oracle 复审 F7-F11 受控 vendor amend 边界
- `ses_1e925f51affe53YPK5tMqkCJ2U` — Oracle 后台 `bg_34c0fb48` 诊断 customConditions + composite/references 冲突
- `ses_1e92801c6ffeCM4aOWRDyXYYax` — doc-reviewer §C.6.4 18/20 → 修订 20/20 PASS
- `ses_1e90ee41cffepG3IFvnFyzWmFZ` — doc-reviewer §C.7 amend-2 20/20 PASS
- `ses_1e907994fffeqdPPttQeLqg595` — doc-reviewer §C.8 amend-3 20/20 PASS
- `ses_1e903d5cfffeGbQ8xHcRvUs66I` — doc-reviewer 最终代码审 17/17 PASS（Part A + Part B）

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
- E4-S4.1 二进制编解码（基于 F1 byteStream + F2 packetStream 骨架展开）
- 或：E5-S5.1 30Hz 主循环（基于 F5 game.ts 骨架）
- 或：E3-S3.1 登录页（前端，可与 E4/E5 并行）

---

## 本次对话产出概要（2026-05-12 10:42）

### 关键决策（本轮新增 8 个）
- 决策 1：拒 ws@8 变更，保 §3.3 `uWebSockets.js@20.51`（用户拒受 librarian 推荐的 ws@8 切换）
- 决策 2：保 §4.7 "JoinRoom 首包携带 JWT" 路径，不切 sec-websocket-protocol header
- 决策 3：close 4001 适用首包 binary 验收失败；4002 适用重复登录
- 决策 4：全迁 uWebSockets.js App（HTTP + WS 同端口同一 listener）
- 决策 5：文档 / 代码 commit 分离（AGENTS.md §3）— 实际产出 3 commit：docs（`9e0e032`）+ 代码（`5561894`）+ docs v1.7 配套（`06720ec`）
- 决策 6：Node 切 v22.13.0（uWS@20.51 NODE_MODULE_VERSION ABI 与 v25 不兼容），不降 engines
- 决策 7：`safeEnd` 移除 cork — 直接 `ws.end(code, reason)` 单帧，规避 uWS async-cork close 帧丢失 bug
- 决策 8：doc-reviewer FAIL 修复走「路径 1：改代码顺文档」（非「路径 2：改文档顺代码」），减少 docs commit 次数

### 已完成（本对话）

#### M1 · E2-S2.4 JWT WS 鉴权（3 commits）

13. `9e0e032` — **E2-S2.4 JWT 鉴权（docs）**
    - §4.4.2 WS 鉴权状态机（AWAITING_AUTH → AUTHENTICATED）+ AuthState 接口 + close 码表（4001/4002）
    - §4.7 首包 binary JoinPacket（type=4）路径 + §4.7.1 JoinPacket/JoinedPacket 字段表
    - §11.4 ADR-012：JWT 携带方式 = 选项 C（首包 binary）— 排除 sec-websocket-protocol（Suroi 用法但 §4.6 误用）+ query string（日志泄露 + CORS friction）
    - §13.C.7 packet stub → real 转换计划：F1 byteStream + F2 packetStream + JoinPacket/JoinedPacket M1/M2/M3 三阶段
    - v1.6 Changelog：本次 docs 变更登记
    - doc-reviewer 20/20 PASS（commit 前）

14. `5561894` — **E2-S2.4 JWT 鉴权（代码）**
    - 新增 `server/src/ws/server.ts`：`AuthState` interface + `safeEnd` 辅助 + 状态机 + `activeSessions: Map<uid, WebSocket>` + 首包验收 + JoinedPacket 回包
    - 改 `server/src/main.ts`：HTTP server → uWS `App()` 单端口，统一挂 `/health`/`/register`/`/login`/`/ws/*`
    - 改 `server/src/auth/routes.ts`：从 Node `http.IncomingMessage` 适配到 uWS `(res, req)` + `res.onAborted` / `res.onData` / `res.cork`
    - 改 `common/src/index.ts`：export 路径加 `.js` 后缀（NodeNext / Bundler customConditions 解析协调）
    - 改 `common/src/packets/{joinPacket,joinedPacket}.ts`：stub → real（含 readonly playerId）
    - 新增 `server/scripts/verify-e2-s2.4-jwt-auth.ts`：4 场景验收（valid / forged / expired / missing）端口 18080 + in-memory DB + ws client
    - 改 `server/package.json`：`test` script wire 到验收脚本 + `verify:e2-s2.4` 别名
    - 依赖：`uWebSockets.js@20.51`（已锁 §3.3）+ Node v22.13.0（nvm install + `pnpm -r rebuild` 重编 better-sqlite3 / bcrypt）
    - **uWS async-cork bug 修复** ：librarian 后台 `bg_8a6b4125` 锁定 uWS issue #1108 / #1063 — `ws.cork(() => ws.end(...))` 在 await 后调用导致 close 帧不刷出；解：直接 `ws.end(code, reason)` 单帧
    - 常量：`AUTH_TIMEOUT_MS=3000`、`TOKEN_BYTES_LIMIT=4096`、`WS_MAX_PAYLOAD=16*1024`、`WS_IDLE_TIMEOUT_S=120`、`compression=0`
    - **4 场景验收 4/4 PASS** ：valid → JoinedPacket bytes / forged → close 4001 / expired → close 4001 / missing → close 4001 超时 3s
    - **5 验收门 0 退出** ：typecheck / build / eslint / prettier / `pnpm --filter @tank-io/server test`
    - doc-reviewer 二轮复审：第一轮 4/7 FAIL（B 超纲 sendPingsAutomatically、C 命名 WsUserData/state/authDeadline、D 数值 maxPayload 16KB + compression:0）→ 9 项修复（删 sendPingsAutomatically、加 compression:0、WS_MAX_PAYLOAD 64→16KB、WsUserData→AuthState、state→status、authDeadline timer→authDeadlineMs number + fire-and-forget setTimeout）→ 第二轮 3/3 PASS（playerId 字段判 "文档应补"，不阻断 commit）

15. `06720ec` — **E2-S2.4 JWT 鉴权（docs v1.7 配套）**
    - 文档头 line 4：v1.5 → v1.7（v1.6 = §4.4.2 状态机加 ADR-012 / v1.7 = playerId + byteStream API 名修订 + E2-S2.4 落地附记）
    - §4.4.2 line 590：`interface AuthState` 加 `readonly playerId: number` + 流转说明（rev 后由 join 流程注入）
    - §4.4.2 line 606：`res.upgrade<AuthState>(...)` 字面量补 `playerId: 0`
    - §4.7.1 line 738 + §13.C.7.1 line 1773：F2 byteStream API 名修订 `writeASCIIString` / `readASCIIString` → `writeString` / `readString`（vendor 实际签名 u16 length-prefixed UTF-8 理论 65535；业务上限 4096 由业务层校验，非 API 参数）
    - line 2049 + line 2076：版本字符串 + v1.7 Changelog（4 项 doc 变更 + 不动项声明 + E2-S2.4 代码层落地附记 4 条 + ADR 变更标注：无新 ADR / ADR-012 决策 C 不变 / F1-F11 vendor verbatim 不动）
    - doc-reviewer 5/5 PASS（A 字段同步 + B API 名一致 + C Changelog 完整 + D ADR-012 决策一致 + E §13.C 防滑坡）

### Oracle / Subagent 调用记录
- `bg_8a6b4125` — librarian — uWS async ws.end close 帧丢失根因调研（锁定 issue #1108/#1063；Solution 2 推荐：异步路径下不要 cork(end)）
- `ses_1e611a881ffez9Mo0U3r0u9C9I` / `bg_51ed05b9` — librarian — uWebSockets.js@20.51 npm 装法调研
- `bg_295a2701` — librarian — uWS WebSocketBehavior TS 签名 + Suroi Bun.serve 对照
- `ses_1e8d9c6daffedZHBNG69GjdoE2` — librarian — JWT 携带方式 A/B/C 三选项调研（ADR-012 输入）
- `ses_1e617ea7cffea3xyuEhdr1DFCI` — general (doc-reviewer) — 复用 session 完成 3 轮复审：docs v1.6 20/20 + 代码 7/7（修复后）+ docs v1.7 5/5

---

## 历史归档

- `docs/progress-history/2026-05-09-2119.md` — v1.5 Momus OKAY，立项收束
- `docs/progress-history/2026-05-11-1047.md` — W1 E1 工程脚手架 6 Story 全完成
- `docs/progress-history/2026-05-11-1250.md` — M1 "Hello Tank" 启动前快照（本次对话起点）
- `docs/progress-history/2026-05-11-1304.md` — E2-S2.1 SQLite 初始化完成
- `docs/progress-history/2026-05-11-1330.md` — E2-S2.2 注册接口完成
- `docs/progress-history/2026-05-11-2025.md` — E2-S2.3 登录接口完成（E1-S5 启动前快照）
- `docs/progress-history/2026-05-12-1042.md` — E2-S2.4 JWT 鉴权代码层闭环 + 文档 v1.7 配套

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
| 明确 master 单分支管理规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 分支管理说明明确保留两侧历史、统一 master 的范围与验收；Markdown 检查与文档审查通过；单独提交文档 | [分支管理说明](branch-management.md) | `501ef67` |
| 统一项目为 master 单分支 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 两侧原提交均为最终 master 的祖先；游戏源码不变；原型 8 个测试脚本通过；本地及远程仅 master 且 SHA 一致；文档审查、提交与归档完成 | [分支管理说明](branch-management.md) | `6400197` |
| 登记 master 单分支验收结果 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 看板和归档记录与实际分支结果一致；Markdown 检查与文档审查通过；提交并同步记录 | [本轮归档](progress-history/2026-12-01-master-only.md) | `4020579` |

- 整理前：本地 `master` 为 `3c8ff70`，`tank-brawl-prototype` 为 `db79b2c`；两侧分别有 20 个与 10 个独有提交。
- 已确认：设计文档经审查通过并独立提交 `501ef67`；原型 8 个测试脚本已通过（主 Agent 提供）。
- 最终结果：合并经审查通过并提交 `6400197d1cd23fd5e57d4861b722b7de4379ae46`，已推送 `master`；远程回读 SHA 一致，原 `3c8ff70` 与 `db79b2c` 的祖先检查通过。
- 分支清理：远程 `tank-brawl-prototype` 已删除，本地分支通过 `git branch -d` 安全删除；本地及远程分支列表均只剩 `master`。主 Agent 核验操作结束时工作区干净；本次仅追加文档验收记录。
- 合并验收证据：原型 8 个测试脚本再次全部通过，日志为 `/tmp/ai-tank-master-merge-tests.txt`；暂存区 `tank-brawl/` 与 `db79b2c` 一致，`docs/` 和 `tank-brawl/` 以外文件与 `3c8ff70` 一致（主 Agent 核验）。
- 本轮归档：[2026-12-01-master-only.md](progress-history/2026-12-01-master-only.md)。


## 2026-12-01 · 工程目录说明

当前里程碑：说明现有目录职责及两套游戏代码的关系，帮助定位当前可玩原型与既有多人项目。

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
| --- | --- | --- | --- | --- | --- |
| 说明工程目录结构 | 主 Agent、doc-reviewer、board-keeper | 待验收 | 目录说明与实际文件及工作区配置一致；区分原型源码与多人项目骨架；不修改代码；Markdown 检查与文档审查通过 | [本轮归档](progress-history/2026-12-01-project-structure.md) | 本记录提交 |

- 主 Agent 已实查目录、入口和工作区配置；`tank-brawl/` 是当前独立可玩原型，`client/`、`server/`、`common/` 是既有多人项目工作区。
- 本轮只解释目录并登记对话记录，不修改代码，不运行游戏测试。
- 上轮验收记录已提交 `4020579` 并同步，现回填任务完成状态。

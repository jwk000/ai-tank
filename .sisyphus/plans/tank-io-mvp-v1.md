# 多人在线坦克大战生存游戏 · 开发计划书

> **代号**：`tank-io`（暂定）
> **版本**：v1.2 · MVP 立项（Momus v1.0 评审反馈已并入；v1.2 补完 §2.3 玩法决策锁定）
> **目标**：4–6 周交付可玩 MVP，验证核心循环与多人同步可行性
> **团队**：制作人 + AI Agent 小队（3–5 个专业化 agent）
> **依据**：Oracle 架构评审（task `bg_c7f6d03f`）+ Librarian 同类项目调研（task `bg_8a5c03f0`，Suroi 440★ 等产线证据）

---

## ⚠️ 仓库基线声明（READ FIRST）

**本仓库为 greenfield**：截至本计划锁定时，仓库根目录仅有 `.sisyphus/`，无任何代码、`package.json` 或 `node_modules`。

下列目录在本计划中均为**待新建（GREENFIELD）**目标结构，不是现存代码的修改对象。任何"在 `<path>` 中实现 X"的任务，第一步都隐含 `mkdir -p <parent>` 与必要脚手架文件创建：

| 路径 | 状态 | 何时创建 |
|---|---|---|
| `package.json` / `pnpm-workspace.yaml` / `tsconfig.base.json` | GREENFIELD | E1-S1（W1 第 1 天） |
| `client/` | GREENFIELD | E1-S2 |
| `server/` | GREENFIELD | E1-S2 |
| `common/`（共享协议/类型，原 §11.2 写作 `packages/shared/`，**统一改名为 `common/`** 与 Suroi 一致） | GREENFIELD | E1-S2 |
| `docs/adr/` | GREENFIELD | E1-S3（与 ADR-001 同时落地） |
| `.github/workflows/` | GREENFIELD | E1-S4 |
| `tests/` | GREENFIELD | E5 首个单测引入时 |
| `Dockerfile` / `docker-compose.yml` / `Caddyfile` | GREENFIELD | E10-S1（部署阶段） |

**目录命名修订**：原 §11.2 中 `packages/shared/` 已**统一更名为 `common/`**，全计划生效（与 Suroi 参考实现保持一致，便于直接对照 §13.A 的钉版引用）。

---

## 0. 索引大纲

```
1. 项目愿景与目标
   1.1 产品定位
   1.2 MVP 成功标准
   1.3 非目标（Out of Scope）

2. MDA 玩法分析与设计调整
   2.1 美学目标（Aesthetics）
   2.2 动力学风险评估（Dynamics）
   2.3 机制调整建议（Mechanics）
   2.4 数值与节奏调参表

3. 技术选型
   3.1 技术栈总览
   3.2 选型理由与替代方案
   3.3 关键依赖版本锁定

4. 技术方案
   4.1 系统架构总图
   4.2 客户端架构（PixiJS）
   4.3 服务端架构（Node + uWS）
   4.4 网络同步方案
   4.5 数据存储与会话
   4.6 反作弊基线
   4.7 协议设计（二进制）

5. 美术风格与资源需求
   5.1 视觉基调
   5.2 程序化绘制规范
   5.3 UI/UX 规范
   5.4 资源清单（仅图标/字体）

6. 音乐与音效需求
   6.1 音效清单
   6.2 BGM 需求
   6.3 资源获取方式

7. 人员与 Agent 配置
   7.1 角色与职责
   7.2 Agent 编排模式
   7.3 协作流程

8. 制作排期与里程碑
   8.1 6 周排期甘特图
   8.2 三大里程碑
   8.3 验收标准

9. 任务拆解（WBS）
   9.1 史诗（Epic）级
   9.2 故事（Story）级
   9.3 任务（Task）级
   9.4 优先级与依赖

10. 研发工作流
    10.1 分支策略
    10.2 代码评审
    10.3 CI/CD
    10.4 缺陷流转

11. 开发规范
    11.1 代码规范（TS/Node/Pixi）
    11.2 命名与目录约定
    11.3 提交规范
    11.4 文档规范
    11.5 测试规范

12. 风险登记与应对

13. 附录
    A. 参考实现（Suroi 等）
    B. 关键决策记录（ADR）
    C. 术语表
```

---

## 1. 项目愿景与目标

### 1.1 产品定位
浏览器即开即玩的**俯视角多人坦克生存射击**。融合：
- **球球大作战**的低门槛、轻量化进入；
- **Diep.io**的几何美学与永久属性成长；
- **Surviv.io**的物资掉落与战术张力。

### 1.2 MVP 成功标准
| 维度 | 量化指标 |
|---|---|
| 核心循环 | 玩家可注册→进战→击杀→拾取→升级→死亡的完整流程，无阻断 bug |
| 在线规模 | 单房间 20–50 人稳定运行，单进程支持 ≥4 房间并发 |
| 网络性能 | RTT ≤120ms 时无明显抖动；下行带宽峰值 <50KB/s/玩家 |
| 帧率 | 客户端 60FPS（中等机器，房间满员） |
| 服务器 tick | 30Hz 模拟、12Hz 快照下行，CPU < 50%/房间 |
| 可玩性 | 5 名内测玩家完成 3 局后能描述出"决策点"——证明有策略深度 |

### 1.3 非目标（Out of Scope，4–6 周内不做）
- ❌ 多服分布式、跨服匹配
- ❌ 移动端触控、UI 适配
- ❌ 商业化/付费/皮肤系统
- ❌ 排位、赛季、社交（好友/战队/聊天频道）
- ❌ 复杂运营后台（仅留最简管理脚本）
- ❌ 3D / 伪 3D 表现
- ❌ 自定义房间、观战录像

---

## 2. MDA 玩法分析与设计调整

> 基于 Oracle 高强度评审（详见附录 B/ADR-001），原始设计存在三处**结构性风险**，必须在落实编码前调整。

### 2.1 美学目标（Aesthetics）
按 LeBlanc 八种乐趣模型，本项目主攻：
| 优先级 | 乐趣维度 | 在本作中的体现 |
|---|---|---|
| ⭐⭐⭐ | **Challenge（挑战）** | 弹药管理、走位避炮、不可移动开火的窗口取舍 |
| ⭐⭐⭐ | **Competition（竞技）** | 击杀、最后存活、等级排行 |
| ⭐⭐ | **Discovery（发现）** | 地图掩体路线、补给点学习、敌人路径预判 |
| ⭐ | **Sensation（感官）** | 几何线条的极简爆破/光晕反馈 |
| ⭐ | **Fantasy（幻想）** | 履带坦克的厚重感、机械化战争氛围 |

### 2.2 动力学风险评估（Dynamics）

| # | 风险 | 严重度 | 来源 |
|---|---|---|---|
| D1 | **滚雪球**：无复活 + 击杀经验 + 永久属性 → 头部玩家碾压 | 🔴 高 | 机制叠加 |
| D2 | **守尸/阴人**：弹药稀缺 + 开火定身 + 强掩体 → 鼓励蹲守而非游走 | 🔴 高 | 机制叠加 |
| D3 | **后期不可阻挡**：永久属性 × 临时 buff 叠乘 → TTK 崩盘 | 🟡 中 | 数值叠乘 |
| D4 | **开火惩罚过重**：定身时长不当 → 玩家"不敢开火" | 🟡 中 | 单机制 |
| D5 | **空投操纵**：玩家可故意吸光地面弹药刷新空投 → 控图恶化 | 🟢 低 | 触发逻辑 |

### 2.3 机制调整建议（已纳入设计基线）

#### 调整 #1：抑制滚雪球（应对 D1）
- 经验来源**双轨制**：击杀（60%）+ 存活时间（40%）。落后者也能升级。
  - 击杀奖励 **100 XP/人**；存活奖励 **25 XP / 10s**（即 2.5 XP/s）。
  - 一局满 10 分钟苟到底 ≈ 1500 XP（≈ 升 4 级），不击杀也有竞争力。
- 单局升级**硬上限 5 级**，每级所需经验：**200 / 350 / 550 / 800 / 1100**（累计 3000）。
- 每级**3 选 1** 升级菜单（服务端洗牌，客户端只发"我选第 N 项"）：
  | Level | 候选 A | 候选 B | 候选 C |
  |---|---|---|---|
  | L1（功能性） | 视野 +20% | 装弹 −15%（2.5s→2.13s） | 回血包效果 +30% |
  | L2（资源/机动） | 弹夹 +1（5→6） | 移速 +5% | 攻速 +5% |
  | L3（数值） | 攻击 +5% | 防御 +5% | HP +8% |
  | L4（弹道） | 射程 +10% | AOE 半径 +15% | 弹速 +10% |
  | L5（终极被动，每局只可选 1） | **穿甲**：弹丸命中第一目标后保留 50% 伤害继续飞 1 格 | **护盾再生**：HP < 30% 时获得 1.5s 护盾，每局触发 1 次 | **侦察**：小地图显示 8 格内所有敌人 |
- 同属性投资**边际递减**（适用于 L2/L3/L4 同类多次重复抽中场景）：第 1 点 +8% / 第 2 点 +5% / 第 3 点 +3%。
- 设计意图：**功能性优先于数值**，限制满级 vs 0 级差距 ≈ 1.4×（而非 3×），避免低等级玩家放弃战斗。

#### 调整 #2：开火定身轻量化（应对 D4）
- **车身定身 0.12 秒**（按下 Space 起算，弹丸出膛即解锁，约 7 帧）。
- **炮塔旋转始终允许**，定身只锁车身位移。
- **装填期间可自由移动**，且**装填不可被打断**（受击中、被推都不中断），保证"打→走→装→打"节奏闭环。
- 设计意图：给开火"重量感"但不引发挫败；装填可移动是风筝战的关键基础。

#### 调整 #3：Buff 严格分类不叠加（应对 D3）
- **MVP 共 6 种掉落物**：
  | 类别 | 类型 | 效果 | 持续 |
  |---|---|---|---|
  | 即时 | 回血包 | +40 HP | 即时 |
  | 即时 | 弹药箱 | +5 弹药（不超过当前弹夹上限） | 即时 |
  | Buff（4 槽） | 伤害 | +50% 攻击 | 6s |
  | Buff（4 槽） | 攻速 | +50% 攻速 | 8s |
  | Buff（4 槽） | 移速 | +30% 移速 | 8s |
  | Buff（4 槽） | 护盾 | **完全无敌**（不掉血） | **4s 固定** |
- **同类 buff 只能存在 1 个**，重复拾取覆盖刷新时长，**不叠加数值**。
- buff 与永久属性 **加性合并**（非乘性）：永久 +20% 攻击 + buff +50% = 总 +70%；不是 1.2×1.5=1.8×。
- **护盾全屏特效**：坦克外圈渲染**蓝色泛光环**（pulse 0.5Hz）+ 头顶 ICON 显示剩余秒数。
- **护盾拾取冷却**：拾起后 **20s/玩家** 内即使踩到护盾也不触发（地面物资仍存在，但对该玩家无效，可被他人拾取）。
- 新 buff 类型（隐身/反伤等）留给 v1.1，MVP 不做。

#### 调整 #4：空投定向投放（应对 D5）
- **触发条件**：每 20 秒检查一次地面弹药数；**连续 2 次 tick** 都低于 `玩家数 × 1.5` 才触发（防抖，阻止单人吸光操纵刷新）。
- **位置选择**（服务端权威）：
  - 必须在合法行走区（无墙/树/石）。
  - **避开过去 30s 击杀热点 ≥ 2 格**。
  - 落点权重 **偏向地图中央**：中心 3 格半径内权重 ×2，边缘 ×1。
- **每次投放 2–4 个补给箱**，彼此距离 ≥ 4 格（避免聚簇）。
- **3 秒预警**：
  - 触发瞬间向所有玩家广播 `EventBatch.airdropWarn{ positions[] }`。
  - 客户端在小地图标记落点（红色闪烁圆圈），全屏顶端文字提示"补给空投：3"→"2"→"1"。
  - 同时播放 `airdrop.ogg` 音效。
- **箱内容（MVP）**：纯弹药（每箱 +10 发）。Buff/混合留 v1.1。
- 设计意图：把空投从"被动捡"变"主动争"，制造**周期性冲突点**，对抗"边缘大佬白嫖"和"全图分散"。

#### 调整 #5：观战模式（应对挫败感）
- 死亡后**自动进入第一人称跟随观战**，**默认对象 = 击杀者**。
- 玩家可按 **A/D 自由切换** 任意存活玩家（轮换）；可点屏幕"退出"按钮立即返回大厅。
- 观战界面元素：
  - 主视角：跟随目标坦克（与玩家活着时同视野范围）
  - 顶部：被观察玩家名字 + HP/弹药/等级面板
  - 右侧：实时排行榜（前 10）
  - 底部：剩余观战秒数倒计时
- **最长观战 60 秒**自动回大厅；观战中若战局结束（最后一人或时间到），**直接进入结算页**而非回大厅。
- 设计意图：软化"早死即出局"挫败感；观战是低成本的"学习窗口"，提升留存。

### 2.5 设计决策锁定表（v1.2 定版，不再争议）

> 本表是 v1.2 版的契约。后续如需变更，必须以 v1.3 形式重提评审，不得在 Story 实施时偷偷调整。

| # | 决策点 | 锁定值 | 出处 |
|---|---|---|---|
| **DC1.1** | 升级菜单结构 | 每级 3 选 1，L1 功能性 / L2 资源机动 / L3 数值 / L4 弹道 / L5 终极被动；具体见 §2.3 调整 #1 | §2.3 |
| **DC1.2** | 存活经验档 | 每 10 秒 +25 XP（2.5 XP/s） | §2.3 |
| **DC2.1** | 开火定身时长 | **0.12 秒**，仅锁车身、不锁炮塔 | §2.3 |
| **DC2.2** | 装填中断 | **不可被打断**（受击/被推/移动皆不中断） | §2.3 |
| **DC3.1** | MVP 物资种类数 | **6 种**（回血/弹药/伤害/攻速/移速/护盾），新增留 v1.1 | §2.3 |
| **DC3.2** | 护盾机制 | **完全无敌 4 秒固定**，蓝色泛光环 + 头顶剩余秒数 | §2.3 |
| **DC4.1** | 空投预警 | **3 秒倒数预警**（音效 + 小地图标记 + 顶部文字） | §2.3 |
| **DC4.2** | 空投箱内容 | **MVP 纯弹药**（每箱 +10 发），Buff/混合留 v1.1 | §2.3 |
| **DC5.1** | 观战默认对象 | 击杀者；玩家可 A/D 自由切换任意存活玩家 | §2.3 |
| **DC5.2** | 观战时长 | 最长 **60 秒**；战局结束直接跳结算页 | §2.3 |

### 2.4 数值与节奏调参表（首版，待内测调整）

| 参数 | 初值 | 说明 |
|---|---|---|
| 房间地图大小 | 80 × 80 格（1 格 = 32 像素世界单位） | 与 Suroi grid 单位一致 |
| 单局时长目标 | 5–10 分钟 | 头部玩家不应一局超 12 分钟 |
| 坦克基础移速 | 4 格/秒 | |
| 炮塔基础旋转速度 | 180°/秒 | |
| 炮弹速度 | 20 格/秒 | |
| 炮弹最大射程 | 12 格 | |
| 爆炸 AOE 半径 | 1.5 格 | |
| 弹夹容量 | 5 发 | |
| 装弹时间 | 2.5 秒 | |
| 单发冷却 | 0.6 秒 | |
| 开火定身时长 | 0.12 秒 | 仅锁车身 |
| 基础 HP | 100 | |
| 基础攻击 | 25 | TTK ≈ 4 发，留出走位空间 |
| 经验：每击杀 | 100 | |
| 经验：每存活 10s | 25 | |
| 升级所需经验（曲线） | 200 / 350 / 550 / 800 / 1100（累计 3000） | 5 级封顶 |
| 升级菜单方式 | 每级服务端洗牌出 3 选 1 | 见 §2.3 调整 #1 表格 |
| 空投触发周期 | 20 秒 | 检查地面弹药数 |
| 空投阈值 | 地面 < 玩家数 × 1.5 发，**连续 2 次 tick 满足** | 防抖 |
| 空投预警 | 落地前 3 秒预警 | 音效+小地图+文字 |
| 空投每次投放数量 | 2–4 箱，彼此距离 ≥ 4 格 | 防聚簇 |
| 空投箱内容 | +10 发弹药/箱（MVP 纯弹药） | |
| Buff 持续时间 | 移速 8s / 攻速 8s / 伤害 6s / 护盾 4s | DC3.2 |
| Buff 数值幅度 | 移速 +30% / 攻速 +50% / 伤害 +50% / 护盾完全无敌 | |
| 同类 buff 行为 | 不叠加，覆盖刷新时长 | DC3.1 |
| Buff × 永久属性 合并方式 | 加性（非乘性） | |
| 护盾拾取冷却 | 20 秒/玩家 | DC3.2 |
| 即时回血包 | +40 HP | |
| 即时弹药箱（地面拾取） | +5 弹药 | 与空投箱区分 |
| 观战默认对象 | 击杀者 | DC5.1 |
| 观战可切换 | A/D 切换任意存活玩家 | DC5.1 |
| 观战时长上限 | 60 秒 | DC5.2 |

---

## 3. 技术选型

### 3.1 技术栈总览

| 层 | 选型 | 版本 |
|---|---|---|
| **客户端渲染** | PixiJS | v8.x |
| **客户端构建** | Vite | v5.x |
| **客户端语言** | TypeScript | v5.x |
| **服务端运行时** | Node.js | v20 LTS |
| **服务端 WS** | uWebSockets.js | v20.x |
| **共享代码** | TypeScript（monorepo via pnpm workspaces） | — |
| **协议序列化** | 自研二进制（DataView + 预定义 schema） | — |
| **持久化（MVP）** | SQLite（better-sqlite3） | 简化运维 |
| **会话/匹配** | 进程内 Map（MVP 单服） | — |
| **认证** | JWT + bcrypt | — |
| **测试** | Vitest（单测） + Playwright（端到端冒烟） | — |
| **代码规范** | ESLint + Prettier + tsc --strict | — |
| **CI** | GitHub Actions | — |
| **部署** | 单 VPS + Docker Compose + Caddy（自动 HTTPS） | — |

### 3.2 选型理由与替代方案
- **PixiJS v8 over Phaser/Canvas2D**：WebGL 性能足够，几何 Graphics API 直接画线条最贴合需求，无引擎抽象税。
- **uWebSockets.js over ws**：性能 8–10× 优势，Suroi 已验证产线可用。学习成本可控，AI agent 熟悉。
- **SQLite over Postgres+Redis（MVP 阶段）**：Oracle 明确建议——4–6 周内不应被运维基础设施分散精力。后续上线可平滑迁移。
- **自研二进制 over msgpack/protobuf**：Suroi 经验显示固定 schema 下手写最快最小。避免 schema 演进成本（MVP 协议会频繁变）。
- **monorepo（pnpm workspaces）**：客户端/服务端/共享类型一份代码库，类型定义共享，重构不漏。

### 3.3 关键依赖版本锁定（pnpm-lock 必须提交）
```
pixi.js@8.x
uWebSockets.js@20.51
typescript@5.6
better-sqlite3@11.x
vite@5.x
vitest@2.x
```

---

## 4. 技术方案

### 4.1 系统架构总图

```
┌──────────────────────────┐                ┌─────────────────────────────┐
│      Browser Client      │                │     Game Server (Node)      │
│ ┌──────────────────────┐ │                │ ┌─────────────────────────┐ │
│ │ Pixi Renderer (60FPS)│ │                │ │ Room Mgr (in-process)   │ │
│ │ Input Capture        │ │  Binary WS     │ │ ┌──────┐  ┌──────┐      │ │
│ │ Prediction +         │◄├──────uWS──────►│ │Room A│  │Room B│  ...   │ │
│ │   Reconciliation     │ │ 30Hz↑ 12Hz↓    │ │ └──┬───┘  └──────┘      │ │
│ │ Interpolation (remotes)│                │ │    │                    │ │
│ │ HUD / UI             │ │                │ │  Sim @30Hz (fixed dt)   │ │
│ └──────────────────────┘ │                │ │  - Movement / Collision │ │
└──────────────────────────┘                │ │  - Combat / AOE         │ │
                                            │ │  - Pickups / Supply     │ │
                                            │ │  - XP / Levels          │ │
                                            │ │  - Snapshot Encode      │ │
                                            │ └─────────┬───────────────┘ │
                                            │           │                 │
                                            │   ┌───────▼─────┐           │
                                            │   │  SQLite     │           │
                                            │   │  (accounts) │           │
                                            │   └─────────────┘           │
                                            └─────────────────────────────┘
```

### 4.2 客户端架构（PixiJS）

#### 4.2.1 模块划分
```
client/src/
├── main.ts                # 入口
├── net/                   # 网络层
│   ├── socket.ts          # WS 连接管理 + 重连
│   ├── codec.ts           # 二进制编解码
│   └── protocol.ts        # 消息类型定义（与服务端共享）
├── game/
│   ├── World.ts           # 场景容器
│   ├── entities/
│   │   ├── Tank.ts        # 自机/远端坦克渲染
│   │   ├── Bullet.ts
│   │   ├── Pickup.ts
│   │   └── Obstacle.ts
│   ├── prediction/
│   │   ├── InputBuffer.ts # 输入序号化
│   │   ├── Predictor.ts   # 自机预测
│   │   └── Reconciler.ts  # 服务器纠正
│   └── interp/
│       └── EntityLerp.ts  # 远端实体插值
├── render/
│   ├── tankSprite.ts      # 程序化绘制坦克
│   ├── obstacleSprite.ts
│   ├── effects.ts         # 爆炸/弹道线
│   └── hud.ts             # 血条/名字/勋章
├── input/
│   └── keyboard.ts        # WASD/方向键/空格
├── audio/
│   └── sfx.ts
└── ui/
    ├── login.ts           # 登录注册
    ├── lobby.ts           # 大厅
    ├── deathScreen.ts
    └── leaderboard.ts
```

#### 4.2.2 渲染分层（Pixi Container）
```
Stage
├── World (offset by camera)
│   ├── ObstacleLayer       (静态：墙/树/石)
│   ├── PickupLayer
│   ├── TankLayer
│   ├── BulletLayer
│   └── EffectLayer         (爆炸/弹痕)
└── HUDLayer (固定屏幕坐标)
    ├── MinimapContainer
    ├── AmmoBar
    ├── KillFeed
    └── DeathScreenModal
```

#### 4.2.3 自机预测/纠正
- 每帧将本帧输入打包，分配自增 `inputSeq`，本地立即应用→渲染→上行。
- 收到服务端快照含 `lastProcessedInputSeq`，回滚自机到该状态后**重新执行未确认的输入序列**。
- 阈值：纠正位移 < 0.5 像素则忽略（消除微抖动）。

#### 4.2.4 远端实体插值
- 缓冲 2 个最新快照，渲染时按 `renderTime = serverNow - 100ms` 在两快照间 lerp。
- 角度用 `slerp`（最短角差），避免 359°→1° 时反向旋转。

### 4.3 服务端架构（Node + uWS）

#### 4.3.1 模块划分
```
server/src/
├── main.ts                # uWS 启动 + 路由
├── auth/
│   ├── routes.ts          # POST /register /login（HTTP）
│   ├── jwt.ts
│   └── userRepo.ts        # SQLite 操作
├── net/
│   ├── wsHandler.ts       # WS open/message/close
│   ├── codec.ts           # 与客户端共享（symlink/共享包）
│   └── rateLimit.ts
├── room/
│   ├── RoomManager.ts     # 创建/加入/销毁
│   ├── Matchmaker.ts      # MVP：找还有空位的最早房间
│   └── Room.ts            # 单房间生命周期
├── sim/
│   ├── GameLoop.ts        # 30Hz fixed-step
│   ├── World.ts           # 房间内的世界状态
│   ├── grid.ts            # 32-单位 uniform spatial grid
│   ├── entities/
│   │   ├── Tank.ts
│   │   ├── Bullet.ts
│   │   ├── Pickup.ts
│   │   └── Obstacle.ts
│   ├── systems/
│   │   ├── MovementSystem.ts
│   │   ├── CollisionSystem.ts   # AABB/Circle + swept
│   │   ├── CombatSystem.ts      # 开火/AOE/伤害
│   │   ├── PickupSystem.ts
│   │   ├── SupplySystem.ts      # 20s 空投检查
│   │   ├── XpSystem.ts
│   │   └── SnapshotSystem.ts
│   └── map/
│       └── ProcGen.ts     # 程序生成墙/树/石/初始物资
├── snapshot/
│   ├── Encoder.ts         # 增量 + 量化
│   └── InterestMgr.ts     # 视野裁剪
└── antiCheat/
    └── Validator.ts       # 输入合法性
```

#### 4.3.2 房间生命周期
```
[等待] 收满 N 人或 60s 倒计时 → [战斗中] 30Hz 模拟 → [结算]（最后存活 / 时长结束） → [销毁]
```
- 单进程内 Map 管理房间，玩家入连时分配。
- 房间销毁时所有 ws 由服务端主动 close 并清理引用。

#### 4.3.3 主循环（伪代码）
```typescript
const TICK_HZ = 30;
const SNAPSHOT_HZ = 12;
const dtMs = 1000 / TICK_HZ;

setInterval(() => {
  const now = performance.now();
  for (const room of rooms.values()) {
    room.tick(dtMs);                   // 处理输入、模拟、判定
    if (now - room.lastSnap >= 1000/SNAPSHOT_HZ) {
      room.broadcastSnapshot();        // 增量 + 量化 + 兴趣裁剪
      room.lastSnap = now;
    }
  }
}, dtMs);
```

### 4.4 网络同步方案

> 决策依据：Oracle 评审 + Suroi 产线参数。

| 项 | 值 | 来源 |
|---|---|---|
| 服务端模拟 | **30 Hz 固定步长** | Oracle |
| 快照下发 | **12 Hz**（每 ~83ms 一次） | Oracle |
| 客户端输入上行 | 变化时 + 心跳 20Hz | Oracle |
| 自机预测 | 移动 + 炮塔旋转 | Oracle |
| 自机不预测 | 弹丸生成、命中、伤害 | Oracle |
| 开火本地反馈 | 立即 muzzle flash + 后坐力 + 定身（视觉） | Oracle |
| 远端坦克 | 双快照 100ms 延迟插值 | Pixi 示例 |
| 协议 | 二进制 DataView | Suroi |
| 量化 | pos 16-bit 定点 / angle 8-bit / hp 8-bit / flags 位包 | Oracle |
| 增量基线 | 客户端 ack 最后接收 tick；服务端基于此发 delta | Oracle |
| 兴趣裁剪 | 按玩家可视范围 + 1.5 倍冗余筛实体 | 推论 |

#### 4.4.1 带宽预算（每客户端下行）
- 30 个可视实体 × 15 字节增量 ≈ 450 字节
- × 12 Hz = 5.4 KB/s
- 战斗事件 + 拾取/buff 事件平均 3 KB/s
- 协议开销 / 抖动余量 5 KB/s
- **合计 ≈ 13 KB/s**，远低于 50 KB/s 上限 ✅

### 4.5 数据存储与会话
| 数据 | 位置 |
|---|---|
| 账号（uid/用户名/密码 hash/创建时间） | SQLite `users` 表 |
| 全局战绩（总击杀/总场次） | SQLite `stats` 表 |
| 当前会话 / 房间归属 | 进程内 Map（MVP 单服） |
| JWT 黑名单 | 暂不实现，token 过期时长 = 24h |

#### 表结构
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  pwd_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE stats (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  total_kills INTEGER DEFAULT 0,
  total_games INTEGER DEFAULT 0,
  total_survival_sec INTEGER DEFAULT 0,
  best_level INTEGER DEFAULT 0
);
```

### 4.6 反作弊基线（MVP 必须项）

| 检查项 | 实现位置 | 说明 |
|---|---|---|
| WS 鉴权 | wsHandler open | 仅接受携带有效 JWT 的连接 |
| 单账号唯一会话 | RoomManager | 同账号二次连入踢掉旧连接 |
| 输入频率限速 | rateLimit | 每客户端 ≤ 50 Hz 输入消息 |
| 移动速度 cap | MovementSystem | 期望速度 = clamp(基础 × 修饰, 0, maxSpeed) |
| 距离合法性 | MovementSystem | 单 tick 位移 ≤ maxSpeed×dt×1.5，否则忽略输入 |
| 穿墙拒绝 | CollisionSystem | 静态碰撞由服务端唯一裁定 |
| 开火 CD | CombatSystem | now - lastFire ≥ fireDelay 否则丢弃 |
| 弹夹检查 | CombatSystem | ammo > 0 才生成弹丸 |
| 死亡后无操作 | 各 System | isDead 玩家所有输入直接丢弃 |
| 拾取必须重叠 | PickupSystem | 服务端判定圆形重叠才发 buff |
| 升级派点 | XpSystem | 仅服务端计算，客户端只发"我要升哪条" |
| 输入字段范围 | Validator | 角度 [-π,π]、轴 [-1,1]、超出立即拒绝 |

### 4.7 协议设计（二进制）

#### 消息类型
| 方向 | ID | 名称 | 说明 |
|---|---|---|---|
| C→S | 0x01 | JoinRoom | 携带 JWT |
| C→S | 0x02 | InputState | 序号 + WASD + 炮塔角 + 开火位 |
| C→S | 0x03 | RequestUpgrade | 升级哪个属性 |
| C→S | 0xFE | Ping | timestamp |
| S→C | 0x81 | RoomSnapshot | tick + delta entities |
| S→C | 0x82 | EventBatch | 击杀/爆炸/拾取/buff/空投 |
| S→C | 0x83 | YouDied | 凶手 / 排名 / 经验结算 |
| S→C | 0x84 | RoomEnd | 排名 |
| S→C | 0xFF | Pong | echo |

#### 实体增量字段位（示例：Tank）
```
[id u16] [flags u8: pos|angle|hp|ammo|level|state|... ]
  if pos:    [x u16 fixed] [y u16 fixed]
  if angle:  [bodyAngle u8] [turretAngle u8]
  if hp:     [hp u8]
  ...
```

---

## 5. 美术风格与资源需求

### 5.1 视觉基调
- **极简几何线条**：参考 Geometry Wars / Diep.io，深色背景 + 亮色描边 + 稀疏发光。
- 主色板（首版）：
  - 背景 `#0E1116`
  - 网格 `#1B2230`
  - 中立掩体 `#5A6473`
  - 自机 `#4FC3F7`
  - 敌机 `#FF5252`
  - 队友/中立 `#FFC107`（暂不启用，预留）
  - 弹药/伤害 buff `#FFA726` / `#E53935`
  - 回血/护盾 `#66BB6A` / `#26C6DA`

### 5.2 程序化绘制规范
全部使用 `Pixi.Graphics` 即时绘制，统一 1.5–2px 描边宽度。
- **坦克**：履带（两条带方向短线的长方形）+ 车身（带切角矩形）+ 炮塔（圆）+ 炮管（矩形+渐变线）。整车作为一个 Container。
- **掩体**：墙=矩形描边、树=六角形+内三角、石=不规则多边形（4–6 边）。
- **物资**：圆形外环 + 内部图标线条（药品=十字、护盾=六角星、攻速=闪电、伤害=锥形、移速=三箭头、弹药箱=矩形+条纹）。
- **特效**：弹道=渐隐线段、爆炸=同心圆环 + 粒子点（5–8 个，0.4s 衰减）。

### 5.3 UI/UX 规范
- 字体：系统字体栈 `'Inter','Helvetica Neue',sans-serif`（不引入字体文件）。
- 头顶 HUD：HP 条 32×4px、名字 12px、等级方块、勋章使用 Unicode 几何符号（▲ ◆ ★）。
- 主 HUD：左下小地图（120×120px），右下弹药/装弹圆环，左上时间/存活人数，右上击杀播报。

### 5.4 资源清单（极简）
| 资源 | 来源 | 数量 |
|---|---|---|
| 图标 | 自绘 SVG（仅 UI 按钮：设置/退出/全屏） | 5 |
| 字体 | 系统字体 | 0 |
| 贴图 | 无 | 0 |

✅ **零美术外包成本**

---

## 6. 音乐与音效需求

### 6.1 音效清单（共 ~17 条）

| 类别 | 文件 | 描述 | 频次 |
|---|---|---|---|
| 战斗 | shoot.ogg | 主炮发射 | 高频 |
| 战斗 | reload_start.ogg | 装填开始 | 中 |
| 战斗 | reload_done.ogg | 装填完成 | 中 |
| 战斗 | explosion.ogg | 弹丸爆炸 | 高频 |
| 战斗 | hit.ogg | 命中坦克 | 中 |
| 战斗 | armor_break.ogg | 护盾击破 | 低 |
| 移动 | engine_loop.ogg | 引擎循环（移动时播放） | 持续 |
| 移动 | track_creak.ogg | 履带（不必要可省） | — |
| 拾取 | pickup_heal.ogg | | 低 |
| 拾取 | pickup_buff.ogg | | 低 |
| 拾取 | pickup_ammo.ogg | | 低 |
| 拾取 | pickup_shield.ogg | | 低 |
| 系统 | level_up.ogg | 升级 | 低 |
| 系统 | killed.ogg | 击杀提示音 | 中 |
| 系统 | death.ogg | 自身死亡 | 一次性 |
| 系统 | airdrop.ogg | 空投提示 | 低 |
| 系统 | match_end.ogg | 战局结束 | 一次性 |

### 6.2 BGM 需求
- 1 首大厅 BGM（轻氛围电子，60–90s 循环）
- 1 首战斗 BGM（紧张感节拍，90–120s 循环）

### 6.3 资源获取方式
1. **音效**：Freesound.org（CC0/CC-BY）+ OpenGameArt → 二次剪辑统一响度 -16 LUFS。
2. **BGM**：Suno/Udio AI 生成，提示词 + 商用许可订阅档（约 $10/月，1 次性使用）。
3. 全部转 `.ogg`（96 kbps，体积优先）。

✅ **预算上限：$30**

---

## 7. 人员与 Agent 配置

### 7.1 角色与职责

| 角色 | 类型 | 主要职责 |
|---|---|---|
| **制作人（你）** | 人 | 需求把关、节奏控制、Agent 编排、内测/验收、关键设计决策 |
| **Agent-Frontend** | task(`visual-engineering`) + skills:`frontend-ui-ux` | Pixi 渲染、HUD/UI、登录大厅、客户端预测/插值 |
| **Agent-Backend** | task(`unspecified-high`) | uWS 服务端、房间、模拟系统、协议、SQLite |
| **Agent-Network** | task(`ultrabrain`)（同步方案/二进制协议时启用） | 协议设计、增量编码、量化、抗作弊 |
| **Agent-Gameplay** | task(`unspecified-high`) | 战斗/拾取/XP/空投系统、数值调参 |
| **Agent-QA** | task(`quick`) + Playwright skill | 端到端冒烟、内测脚本、bug 复现 |
| **Oracle**（按需） | subagent_type:`oracle` | 架构评审、复杂 bug 诊断 |
| **Librarian**（按需） | subagent_type:`librarian` | 外部库/参考实现调研 |

### 7.2 Agent 编排模式
- **默认：分而治之**——每个 epic 派给最匹配的 agent 类型；并行可同时下发，串行依赖明确。
- **保留 session_id**：复杂 epic（如"战斗系统"）连续多轮迭代时，必须复用 session 节省上下文。
- **关键节点 Oracle 复审**：里程碑前必走一次 Oracle code review。

### 7.3 协作流程
```
制作人提出 Epic
  → Metis 预审（识别隐藏需求/歧义） [复杂时]
  → Prometheus 出方案 → 写入 .sisyphus/plans/*.md
  → Momus 评审计划
  → 拆 Story 并行/串行下发对应 Agent
  → Agent 实现 + lsp_diagnostics + 自测
  → 制作人验收（或 Oracle 代为代码评审）
  → 合入 main
```

---

## 8. 制作排期与里程碑

### 8.1 6 周排期（甘特图）

```
Week:        1        2        3        4        5        6
─────────────────────────────────────────────────────────────
M1 骨架     ████████░
  - repo / 工具链 ███
  - 登录/大厅      ██
  - WS 连通        ███
  - 单坦克渲染          █

M2 单房战斗         ░██████████████░
  - 服务端主循环     ████
  - 移动/碰撞/同步      ████
  - 开火/弹丸/命中           ████
  - 远端插值 + 自机预测       ███

M3 完整循环                    ░█████████████░
  - 拾取 + 物资                 ████
  - XP / 升级                       ███
  - 空投系统                          ███
  - 死亡/结算/排行                       ███

M4 抛光与发布                            ░██████████░
  - 反作弊基线                            ████
  - 音效接入                              ██
  - 内测 & 调参                              ████
  - 部署 + 公测                                  ███
```

### 8.2 三大里程碑

#### M1 — 第 1 周末："Hello Tank"
- 浏览器打开 → 注册/登录 → 进入大厅 → 加入空房间 → 看到自己一辆静止坦克。
- WS 连通，二进制协议跑通最小消息。
- **验收**：4 名内部成员同房间能看到彼此 4 辆坦克模型。

#### M2 — 第 3 周末："First Blood"
- 完整移动 + 炮塔 + 开火 + 命中 + 死亡。
- 自机预测/插值跑通。
- 30Hz/12Hz 节奏稳定。
- **验收**：20 人房 5 分钟内出现 ≥10 次互相击杀，无明显抖动/穿墙/穿过敌人。

#### M3 — 第 5 周末："Full Loop"
- 物资掉落 + 拾取 buff + XP + 升级 + 空投 + 战局结算 + 排行榜。
- 数值首版调通，可玩 10 分钟一局。
- **验收**：3 局连续测试，每局都自然结束，无致命 bug。

#### M4 — 第 6 周末："Public Beta"
- 反作弊基线全开 + 音效接入 + 部署上线 + 邀请 ≥10 名外部玩家测试。
- **验收**：单服 ≥4 房间并发不崩；外部玩家 50% 完成 3 局以上。

### 8.3 验收标准（量化）

| 维度 | 指标 | 测量方式 |
|---|---|---|
| 功能完整 | 注册/登录/大厅/房间/战斗/拾取/升级/空投/死亡/结算 全跑通 | E2E 脚本 |
| 性能（客户端） | 50 人房 60FPS（i5 中端机） | Pixi devtools |
| 性能（服务端） | 单进程 4 房同时运行，CPU < 80% / 内存 < 1GB | Node --inspect |
| 网络 | 下行 < 50KB/s/玩家峰值 | 服务端字节计数 |
| 抗作弊 | §4.6 表中 12 项检查全部启用并被单测覆盖 | 测试报告 |
| 稳定性 | 单服连续 4h 模拟战不崩 | 压力测试脚本 |
| 玩法 | 内测玩家 NPS ≥ 20 | 5 题问卷 |

---

## 9. 任务拆解（WBS）

### 9.1 Epic（史诗）级（10 个）

| # | Epic | 责任 Agent | 周 |
|---|---|---|---|
| E1 | 工程脚手架与工具链 | Backend + Frontend | W1 |
| E2 | 账号系统与认证 | Backend | W1 |
| E3 | 客户端骨架（大厅/登录 UI） | Frontend | W1 |
| E4 | WS 通信与协议 | Network + Backend | W1–W2 |
| E5 | 服务端模拟核心（loop/grid/碰撞） | Backend | W2 |
| E6 | 移动同步（预测+插值+纠正） | Network + Frontend | W2–W3 |
| E7 | 战斗系统（开火/弹丸/AOE/伤害/死亡） | Gameplay | W3 |
| E8 | 物资/拾取/buff/XP/升级/空投/结算 | Gameplay | W4 |
| E9 | 反作弊基线 | Backend | W5 |
| E10 | 抛光（音效/调参/部署/内测） | 全员 | W5–W6 |

### 9.2 Story（故事）级 — 节选示例

#### E5 服务端模拟核心（拆 7 个 Story）
- S5.1 固定步长 30Hz 主循环 + tick 计时
- S5.2 32 单位 uniform spatial grid（增/删/查）
- S5.3 静态地图程序生成（墙/树/石/初始物资）
- S5.4 实体基类与 ECS-lite 设计
- S5.5 圆形 vs AABB 碰撞库
- S5.6 swept circle 弹丸碰撞（防穿透）
- S5.7 房间生命周期（等待/战斗/结算/销毁）

#### E7 战斗系统（拆 8 个 Story）
- S7.1 输入消费 + 角度变化
- S7.2 开火校验（CD/弹夹/存活）+ 定身 0.12s 应用
- S7.3 弹丸生成（出膛偏移/朝向/速度）
- S7.4 弹丸 swept 碰撞 + AOE 圆形扫描
- S7.5 伤害结算（攻击 - 防御 / buff 加性）
- S7.6 死亡处理（掉落物资 / 凶手获得 XP / 进入观战）
- S7.7 装填倒计时 + 客户端环形进度
- S7.8 客户端开火立即反馈（muzzle flash / 后坐力 / 假定身）

### 9.3 Task（任务）级 — 节选示例

#### S7.4 弹丸 swept 碰撞 + AOE 圆形扫描（5 个 Task）
- T7.4.1 实现 segment-vs-AABB 求最早交点（含单测）
- T7.4.2 实现 segment-vs-circle 求最早交点（含单测）
- T7.4.3 弹丸 step：用 grid 取邻近实体 → 求最早交点 → 触发爆炸
- T7.4.4 AOE：以爆点为中心半径查 grid → 对每个目标按距离衰减伤害
- T7.4.5 生成 EventBatch.explosion（位置 + 半径 + 影响列表）

### 9.4 优先级与依赖
```
P0 阻塞类：E1 → E2 → E3 → E4 → E5
P1 关键路径：E6 → E7 → E8
P2 可并行：E9（与 E8 后期并行）
P3 收尾：E10
```

### 9.5 QA 场景（可执行验证步骤）

> **执行原则**：每个 Story 的"完成"必须能 reproduce 下表中的"步骤→预期"。验证不通过即视为未完成。
> **标准工具**：单测 = `pnpm test` (Vitest) · 端到端 = `pnpm test:e2e` (Playwright) · 手测 = 浏览器多 tab · 服务端日志 = `pnpm dev:server` 控制台。

#### E1 工程脚手架与工具链
| Story | 验证步骤 | 预期 |
|---|---|---|
| S1.1 monorepo 初始化 | `cd <repo> && pnpm install && pnpm -r typecheck` | 0 错误退出码；`tsc --noEmit` 全 workspace 通过 |
| S1.2 client/server/common 三包骨架 | 三个目录各有 `package.json` 与最小入口；`pnpm -r build` | 三包均产出 dist 或 vite 构建成功 |
| S1.3 ESLint + Prettier | `pnpm lint` 在故意写入 `as any` 的文件上 | 失败并指向该行 |
| S1.4 GitHub Actions CI | 提交带 `as any` 的 PR | CI 失败；移除后再提交 → 通过 |

#### E2 账号系统与认证
| Story | 验证步骤 | 预期 |
|---|---|---|
| S2.1 SQLite 初始化 | 启动 server 一次后 `ls server/data/` | 出现 `tankio.db`，含 `users` `stats` 表 |
| S2.2 注册接口 | `curl -XPOST /register -d '{"u":"alice","p":"x"}'` 重复两次 | 第 1 次 200，第 2 次 409（用户名重复） |
| S2.3 登录接口 | `POST /login` 正确 + 错误密码各一次 | 正确 200 返回 JWT；错误 401 |
| S2.4 JWT 鉴权 | 携带过期/伪造 token 连接 WS | 服务端 close 4001，连接拒绝 |

#### E3 客户端骨架（大厅/登录 UI）
| Story | 验证步骤 | 预期 |
|---|---|---|
| S3.1 登录页 | Playwright：访问首页 → 点"注册" → 填写 → 提交 | 跳转大厅页，localStorage 含 token |
| S3.2 大厅页 | 点"加入战斗" | 进入战斗场景容器，背景 `#0E1116` 已渲染 |
| S3.3 重连提示 | 战斗中 `kill -STOP` server | 5s 内出现"连接断开"模态 + 自动重试按钮 |

#### E4 WS 通信与协议
| Story | 验证步骤 | 预期 |
|---|---|---|
| S4.1 二进制编解码（common） | Vitest：`encode(joinPacket)` → `decode` 往返 | 字段全等；fuzz 1000 次无断言失败 |
| S4.2 量化函数 | Vitest：`quantizePos(world.x)` → `dequantizePos` | 误差 < 0.5 像素 |
| S4.3 Ping/Pong | 客户端发 Ping，服务端回 Pong | RTT 显示在 HUD 调试栏 |

#### E5 服务端模拟核心
| Story | 验证步骤 | 预期 |
|---|---|---|
| S5.1 30Hz 主循环 | 服务端跑 60s 后查 tick 数 | 1800 ± 30 |
| S5.2 grid CRUD | Vitest：插入 100 实体，查询 32 单位邻域 | 返回数与暴力解一致；查询 < 1ms |
| S5.3 程序生成地图 | 启动房间，dump 静态实体列表 | 数量稳定（同 seed 同布局）；无重叠 |
| S5.4 ECS-lite | Vitest：实体增删 1000 次 | 无内存泄漏（heap snapshot 对比） |
| S5.5 圆-AABB 碰撞 | Vitest 12 个边界用例（角/边/内含/正切） | 全过 |
| S5.6 swept 子弹 | 弹丸速度 100 格/s，墙厚 1 格 | 不穿透（100/100 次命中） |
| S5.7 房间生命周期 | 满员触发开战；最后一人触发结算；空房 30s 销毁 | 各阶段日志按序出现 |

#### E6 移动同步（预测/插值/纠正）
| Story | 验证步骤 | 预期 |
|---|---|---|
| S6.1 自机预测 | 模拟 100ms 延迟，按住 W 移动 1s | 屏幕上无可见卡顿；手感等同本地单机 |
| S6.2 服务端纠正 | Chrome devtools 模拟 200ms RTT，撞墙 | 纠正幅度 < 8px，无可见瞬移 |
| S6.3 远端插值 | 2 个 tab 同房，A 移动 | B 看到 A 平滑移动，无抖动；丢一帧不卡顿 |
| S6.4 角度 slerp | A 炮塔从 350°→10° | B 看到正向旋转 20°，不反向 |

#### E7 战斗系统
| Story | 验证步骤 | 预期 |
|---|---|---|
| S7.1 输入消费 | A 按住方向键 1s，服务端日志 | 角度变化连续，无丢失 |
| S7.2 开火校验+定身（DC2.1/DC2.2） | (a) A 装弹中按 Space → 不生成弹丸；(b) A 开火瞬间按 W → 0.12s 内位置不动，0.12s 后开始移动；(c) 装填中被命中 → 装填进度不重置 | 三条全过 |
| S7.3 弹丸生成 | A 朝 0° 开火 | 弹丸 x 增长，y 不变；初始位置在炮管末端 |
| S7.4 swept + AOE | A 朝 B 开火击中 | B HP 减少；爆点 1.5 格内的 C 也受伤 |
| S7.5 伤害结算 | A 攻击 25，B 防御 5，永久 +20%，buff +50% | 伤害 = (25+25*0.7)-5 = 37.5 → 取整 37 |
| S7.6 死亡处理 | A 击杀 B | B 进入观战；A 经验 +100；B 位置生成 1-2 个掉落 |
| S7.7 装填进度 | 客户端开火后 | 弹药圆环 0→100% over 2.5s |
| S7.8 开火立即反馈 | 200ms RTT 下按 Space | 100ms 内屏幕已闪光 + 后坐力（视觉假定身） |

#### E8 物资/拾取/XP/空投/结算
| Story | 验证步骤 | 预期 |
|---|---|---|
| S8.1 拾取重叠 | 坦克走过物资 | 服务端检测到重叠才发 buff；半步距外不触发 |
| S8.2 buff 同类不叠（DC3.1） | 连吃 2 个伤害 buff | 只有 1 个生效，时长刷新；攻击加成不叠加（仍 +50%） |
| S8.2b 护盾全无敌 + 冷却（DC3.2） | (a) 拾取护盾后 4s 内被命中；(b) 4s 内再次踩护盾；(c) 拾取后 19s 踩护盾；(d) 拾取后 21s 踩护盾 | (a) 0 伤害；(b) 不消耗地面物资；(c) 不触发；(d) 触发并刷新 4s |
| S8.3 XP 双轨制（DC1.2） | 不击杀但存活 60s | 经验增长 = 6 × 25 = 150 |
| S8.3b XP 击杀奖励 | A 击杀 B | A 立即获得 +100 XP |
| S8.4 5 级封顶（DC1.1） | 经验充足时尝试升 6 级 | 服务端拒绝；客户端"升级"按钮在满级后置灰 |
| S8.4b 升级 3 选 1 菜单 | 触发升级 | 弹出 3 候选；服务端日志显示候选由服务端生成（同 seed 同结果） |
| S8.4c L5 终极被动单选 | L5 已选过任一被动后再触发升级（理论不可能但防守式测试） | 服务端拒绝重复 |
| S8.5 空投触发防抖（DC4.1） | (a) 单 tick 低于阈值；(b) 连续 2 tick 低于阈值 | (a) 不触发；(b) 触发 |
| S8.5b 空投预警 3 秒（DC4.1） | 触发瞬间 | 客户端立即收 `airdropWarn`，小地图标红，倒计时 3→2→1，第 3 秒末才落地 |
| S8.6 空投定向（DC4.1） | (a) 在击杀热点 1 格内；(b) 测试 100 次落点分布 | (a) 实际落点距离 ≥ 2 格；(b) 中心 3 格内权重 ≈ 2× 边缘 |
| S8.6b 空投多箱不聚簇 | 一次空投 | 落 2–4 箱，两两距离 ≥ 4 格 |
| S8.6c 空投箱内容（DC4.2） | 拾取空投箱 | +10 弹药；不携带 buff |
| S8.7 战局结算 | 最后存活者 / 10 分钟时长到 | RoomEnd 事件下发；排行榜显示 Top 10 |
| S8.8 死亡观战默认击杀者（DC5.1） | A 被 B 击杀 | A 自动进入跟随 B 视角；UI 显示 B 的名字/HP/弹药/等级 |
| S8.8b 观战切换 | A 死亡观战中按 D | 切换到下一个存活玩家；按 A 反向切换 |
| S8.8c 观战 60 秒上限（DC5.2） | A 死亡观战 60s 不操作 | 第 60s 自动回大厅 |
| S8.8d 观战中战局结束（DC5.2） | A 观战 30s 时战局结束 | 直接跳战局结算页，不返回大厅 |

#### E9 反作弊基线
| Story | 验证步骤 | 预期 |
|---|---|---|
| S9.1 速度 cap | 改客户端发送 vx=99 | 服务端 clamp 到 maxSpeed；日志告警 |
| S9.2 距离合法性 | 客户端瞬移 100 格 | 服务端忽略此输入，位置不变 |
| S9.3 开火 CD | 客户端连发 100 次 Space | 服务端只接受 N=fireDelay 间隔的 |
| S9.4 弹夹检查 | ammo=0 时开火 | 服务端无弹丸生成 |
| S9.5 升级派点 | 客户端伪造"升 100 级" | 服务端拒绝，回弹 `RequestUpgrade.error` |
| S9.6 单账号唯一 | 同账号开两 tab | 第 2 个挤掉第 1 个，第 1 个收到 `KICKED` 关闭 |

#### E10 抛光与发布
| Story | 验证步骤 | 预期 |
|---|---|---|
| S10.1 音效接入 | 开火/命中/拾取/升级 | 各播对应音效；总响度 -16 LUFS ±2 |
| S10.2 数值调参 | 内测 3 局 | NPS ≥ 20；无人在前 30s 死亡占比 > 60% |
| S10.3 部署 | `docker compose up -d` | Caddy 自动签 HTTPS；游戏在 https 可访问 |
| S10.4 4h 稳定性 | 模拟脚本 4 个房间打 4 小时 | 进程不退出；内存增长 < 200MB；无未捕获异常 |
| S10.5 公开内测 | 邀请 ≥10 人 | ≥5 人完成 3 局；问卷 NPS ≥ 20 |

---

## 10. 研发工作流

### 10.1 分支策略（GitHub Flow，简化）
- `main`：可部署。任何时刻可上线。
- `feat/<epic>-<story>`：每个 Story 一个分支，PR 合入 main。
- `fix/<bug-id>`：bug 修复。
- 不开 develop / release 分支（MVP 阶段过重）。

### 10.2 代码评审
- 每 PR 至少 1 次 Oracle code review（关键 epic）或制作人人审。
- PR 模板必须填：变更说明 / 测试方式 / 风险点。
- 强制 CI 通过：`tsc --noEmit` + ESLint + 单测全绿。

### 10.3 CI/CD
- GitHub Actions：
  - PR 触发：lint + tsc + vitest。
  - main 合入：构建 Docker 镜像 + 推 GHCR。
- 部署：单 VPS，`docker compose up -d` 拉新版镜像。
- 滚动更新（MVP 简化）：直接停服重启，公告 30s。

### 10.4 缺陷流转
- GitHub Issues 单源真相。
- 严重度：P0（阻塞/崩溃）/ P1（核心功能）/ P2（次要）/ P3（打磨）。
- P0 立即处理；P1 当周修；P2/P3 进 backlog。

---

## 11. 开发规范

### 11.1 代码规范
- TypeScript `strict: true` + `noUncheckedIndexedAccess: true`。
- ESLint：`@typescript-eslint/recommended` + 自定义禁用 `as any` / `@ts-ignore`。
- Prettier 默认；制表符=2 空格；行宽 100。
- 不用 default export（多人协作不友好），统一 named export。

### 11.2 命名与目录约定
- 文件：`kebab-case.ts`；类型/类：`PascalCase`；变量/函数：`camelCase`；常量：`UPPER_SNAKE`。
- 模块边界：`net/` `sim/` `render/` 等明确层级，不允许交叉依赖（用 `eslint-plugin-import` 强制）。
- 共享代码放 `common/`（与 Suroi 参考实现一致），含协议常量、消息类型、量化函数。

### 11.3 提交规范（Conventional Commits）
```
feat(sim): add swept circle collision for bullets
fix(net): correct snapshot baseline ack handling
chore(ci): bump pnpm to 9.x
```
- 标题 ≤ 72 字符；body 描述"为什么"。
- 不允许 `wip` `update` 等模糊 commit。

### 11.4 文档规范
- 每个模块根目录放 `README.md`（≤ 1 页，说明职责/对外 API）。
- 关键决策写 ADR（`docs/adr/NNNN-title.md`），格式：背景/选项/决策/后果。
- API 注释用 TSDoc，但仅写"为什么"和"非显然约束"，不复述代码。

### 11.5 测试规范
- 工具：Vitest（单测）+ Playwright（E2E 冒烟）。
- 单测覆盖率门槛：核心 sim/net 模块 ≥70%；UI 不强制。
- 必测项：
  - 碰撞（segment-AABB / segment-circle / circle-circle）
  - 量化与反量化往返一致
  - 增量快照编解码
  - 反作弊各项校验单元
- E2E：注册→登录→入房→移动→开火→击杀→死亡 全链路 1 条主路径。

---

## 12. 风险登记与应对

| # | 风险 | 概率 | 影响 | 缓解 |
|---|---|---|---|---|
| R1 | **核心循环不平衡**（滚雪球/挫败感） | 高 | 高 | §2.3 已结构化调整；M3 后立即内测 ≥3 轮调参 |
| R2 | **开火手感不达预期** | 中 | 高 | M2 即聚焦"开火帧"打磨；保留 ghost-shell 备选方案 |
| R3 | **网络抖动/纠正可见** | 中 | 中 | 量化阈值 + 平滑差值；建立 RTT/纠正幅度仪表盘 |
| R4 | **后端 scope 蔓延**（Postgres/Redis） | 中 | 中 | 锁死 SQLite + 进程内 Map；ADR 写明 |
| R5 | **碰撞穿模/卡角** | 中 | 中 | swept 必做；M2 建立碰撞测试地图自动跑 |
| R6 | **反作弊基线漏项** | 低 | 高 | §4.6 12 项作 checklist 单测；M4 验收门槛 |
| R7 | **AI agent 产出风格不统一** | 中 | 低 | 强制 ESLint + Prettier + ADR；高频小 PR |
| R8 | **内测无人参与** | 中 | 中 | 提前邀请 10+ 名朋友/同事；M3 末发 invite |
| R9 | **VPS 单点** | 低 | 中 | MVP 接受；自动备份 SQLite 每日一次 |
| R10 | **WebSocket 浏览器兼容** | 低 | 低 | 仅支持 Chrome/Edge/Firefox 现代版；登录页明确提示 |

---

## 13. 附录

### A. 参考实现（钉版引用 · 可直接打开核验）

> **Suroi 钉死 commit**：`afe53e6e7044953112dcfeb8d7b78c0b7f074829`（2026-05-01 主干）
> 所有 Suroi 引用均使用此 commit 的永久链接，避免后续主干变动导致计划失效。

| 用途 | 文件路径 | 永久链接 |
|---|---|---|
| Tick rate / 主循环（fixed-step idealDt） | `server/src/game.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/server/src/game.ts |
| 全局常量（含 tps） | `common/src/constants.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/constants.ts |
| 32 单位 uniform spatial grid | `server/src/utils/grid.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/server/src/utils/grid.ts |
| 二进制读写流 `SuroiByteStream` | `common/src/utils/suroiByteStream.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/utils/suroiByteStream.ts |
| Packet 流式分帧 `PacketStream` | `common/src/packets/packetStream.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/packets/packetStream.ts |
| 输入包结构（参考我们的 InputState） | `common/src/packets/inputPacket.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/packets/inputPacket.ts |
| 状态更新包（参考 RoomSnapshot 增量） | `common/src/packets/updatePacket.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/packets/updatePacket.ts |
| 击杀/死亡事件 | `common/src/packets/killPacket.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/packets/killPacket.ts |
| 拾取事件 | `common/src/packets/pickupPacket.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/packets/pickupPacket.ts |
| 子弹基类（segment-vs-world swept） | `common/src/utils/baseBullet.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/utils/baseBullet.ts |
| Hitbox（圆/矩形/多边形定义） | `common/src/utils/hitbox.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/utils/hitbox.ts |
| 数学/向量工具 | `common/src/utils/math.ts`、`vector.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/common/src/utils/math.ts |
| 客户端入口/帧循环 | `client/src/scripts/game.ts` | https://github.com/HasangerGames/suroi/blob/afe53e6e7044953112dcfeb8d7b78c0b7f074829/client/src/scripts/game.ts |

**其他参考**（非钉版，仅作概念依据）：
- **Gabriel Gambetta**《Fast-Paced Multiplayer》系列（预测/插值/纠正三件套）：https://www.gabrielgambetta.com/client-server-game-architecture.html
- **Glenn Fiedler**《Networked Physics》（fixed-step + 状态同步）：https://gafferongames.com/post/networked_physics_in_virtual_reality/
- **Valve Source Multiplayer Networking**：https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking
- **PixiJS 多人插值示例**（tonis2/pixi-multiplayer-example）：https://github.com/tonis2/pixi-multiplayer-example

**使用约定**：当任务要求"参考 Suroi 的 X"时，开发者应**先打开本节对应永久链接读完该文件**再编码；不得只凭 Suroi 项目名想象其实现。如该 commit 内容不符合预期，立即回报制作人换钉版本。

### B. 关键决策记录（ADR 索引）
- ADR-001：MDA 风险驱动的设计调整总纲（§2.3 / §2.5 落地）
- ADR-002：30Hz 模拟 / 12Hz 快照（§4.4）
- ADR-003：服务端权威 + 自机移动/炮塔预测，弹丸非预测（§4.4）
- ADR-004：MVP 用 SQLite 而非 Postgres+Redis（§3.2，Oracle 建议）
- ADR-005：开火定身仅锁车身位移，炮塔可旋转，时长 0.12s（DC2.1 / DC2.2）
- ADR-006：Buff 同类型不叠加 + 加性（非乘性）合并永久属性（DC3.1 / DC3.2）
- ADR-007：自研二进制协议而非 msgpack（§3.2）
- ADR-008：滚雪球抑制 — 双轨 XP + 5 级硬上限 + 3 选 1 升级菜单（DC1.1 / DC1.2）
- ADR-009：空投定向化 — 防抖触发 + 3 秒预警 + 偏中央加权 + 多箱分散（DC4.1 / DC4.2）
- ADR-010：死亡观战 60 秒 — 默认击杀者 + A/D 切换（DC5.1 / DC5.2）

### C. 术语表
| 术语 | 定义 |
|---|---|
| **Tick** | 服务端模拟的最小时间单位，1/30 秒 |
| **Snapshot** | 服务端定期下发的实体状态快照 |
| **Reconciliation** | 客户端用服务端权威状态回滚并重放未确认输入的过程 |
| **Interpolation** | 远端实体在两个快照间平滑过渡 |
| **AOI / Interest Mgmt** | 仅向客户端发送其视野相关实体 |
| **Fire-root** | 开火瞬间锁定移动的设计机制 |
| **AOE** | Area of Effect，范围伤害 |
| **MDA** | Mechanics-Dynamics-Aesthetics 游戏分析框架 |

---

**文档版本**：v1.0 · 立项初稿
**下一步**：Momus 评审 → 根据反馈定稿 → W1 开工

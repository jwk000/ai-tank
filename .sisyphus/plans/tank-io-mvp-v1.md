# 多人在线坦克大战生存游戏 · 开发计划书

> **代号**：`tank-io`（暂定）
> **版本**：v1.7 · MVP 立项（v1.0 Momus 反馈已并入；v1.2 锁定 §2.3 玩法决策；v1.3 并入 Suroi 派生骨架 §13.C + 地图/UI 蓝图 §13.D + DC6.1–DC6.6 + ADR-011；v1.4 修复 v1.3 阻塞 — 5 个 Suroi 骨架落盘含 SHA-256；v1.5 修复 Momus v1.4 双阻塞 — 增加 3 个 stub（player/bullet/gameObject）+ Playwright bootstrap 骨架 F6.1/F6.2 + §9 E1-S1.5/S1.6 Story + §13.C.6 cp 时序约束；v1.6 Node v22 LTS 升级 + pnpm/Playwright 版本锁定；v1.7 E2-S2.4 JWT 鉴权代码落地配套 — §4.7.1 byteStream API 名校正 + §4.4.2 AuthState 补 playerId）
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
| **DC6.1** | 草丛隐身 | 进入草丛**完全隐身**（隐藏车体+名牌+HP 条+装填环），自身可见；**开火 1.5s 内强制暴露**，1.5s 后若仍在草丛重新隐身。判定：射手中心点是否在 grass tile 内。 | §13.D（C 任务） |
| **DC6.2** | MVP 地形要素 | 仅 **草地（可通行）+ 草丛（可通行+隐身）+ 石头（不可通行+阻挡子弹）+ 树木（不可通行+阻挡子弹）+ 围墙（边界，不可破坏）**。**不含水域 / 河流 / 桥**，留 v1.1。 | §13.D |
| **DC6.3** | 出生点策略 | **8 个固定出生点**（四角 + 四边中点），距中央争夺区 ≥ 25 格；进房间时按"距现存玩家最远"贪心选点；若 8 点全被占（>8 人房）则在边缘随机点 ± 4 格抖动重试，最多 50 次。 | §13.D |
| **DC6.4** | 升级菜单触发 | 升级时**冻结自身输入**（移动/射击键失效），3 选 1 卡片浮层；**世界继续运行**（其他玩家可击杀升级中的玩家）；**5 秒未选自动随机选 1 张**；其他玩家头顶显示 "升级中..." 文字 1.5 倍 alpha 闪烁。 | §13.D |
| **DC6.5** | 终极技能 UI | 5 级解锁的终极卡片用**金色边框 + 粒子光效**与普通卡视觉区分；终极卡仅在 5 级唯一一次出现，不入洗牌池。 | §13.D |
| **DC6.6** | HUD 头顶显示 | **自机**：HP 条 + 等级数字 + **装填进度环**；**他人**：HP 条 + 等级数字（**不显示装填环**，避免被读条预判）；**击杀者**：被击杀玩家 2s 内头顶临时红色高亮边框。 | §13.D |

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
| **服务端运行时** | Node.js | v22 LTS |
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
node@22.x (LTS)            # 运行时；package.json engines.node = ">=22"
pnpm@11.x                  # 包管理器；packageManager 字段固定 minor（v1.6 同步本地 npm i -g 实测版本）
pixi.js@8.x
uWebSockets.js@20.51
typescript@5.6
better-sqlite3@11.x
vite@5.x
vitest@2.x
@playwright/test@1.x
```

> **Node 版本说明（v1.6 修订）**：原 v1.5 锁 Node v20 LTS；2026 年起 Node v22 已成为现行 active LTS（v20 进入 maintenance），统一升级为 v22 LTS。CI（GitHub Actions setup-node）与本地 engines 字段同步。**本地开发机若已是 v22+ 可直接使用；CI 严格按 v22 LTS 执行。**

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

#### 4.4.2 WS 底座装配（uWebSockets.js@20.51 单端口模式）

> 落实 §3.1 / §3.3 "服务端 WS = uWebSockets.js@20.51" 选型；定义 main.ts 入口 / HTTP 路由 / WS 路由的装配方式与生命周期。对应 E2-S2.4 / E4 / E5-S5.7 三 Story 的代码底座。

**装配模式**：单端口 uWS App 同时服务 HTTP + WS

```
                    ┌────────────────────────────────┐
                    │  uWS.App() 监听 :8080          │
                    │                                │
client (browser)    │   ├─ GET  /health    (HTTP)   │
─── HTTP/WS ──────▶ │   ├─ POST /register  (HTTP)   │
                    │   ├─ POST /login     (HTTP)   │
                    │   └─ WS   /ws        (binary) │
                    └────────────────────────────────┘
                                  │
                                  ▼
                            Game (30Hz tick)
```

**为什么单端口**：
- uWS 是独立 Node addon（非 Node http server 包装），不能与 `http.createServer` 共存同端口。
- 双端口（HTTP :8080 + WS :8081）会引入两个 base URL，前端 / Caddy / Docker compose 都要双配置，运维成本不值得。
- uWS 的 `.get()` / `.post()` 路由 API 足以覆盖 §4.5 现有 3 个 HTTP 端点（/health /register /login），迁移成本 < 2h。

**入口文件结构（server/src/main.ts）**：

```typescript
import uWS from "uWebSockets.js";
import { TICK_HZ, PROTOCOL_VERSION } from "@tank-io/common";
import { getDb, getActiveDbPath } from "./db/index.js";
import { handleLoginUws, handleRegisterUws } from "./auth/routes.js";
import { attachWebSocketRoutes } from "./ws/server.js";

const HTTP_PORT = Number(process.env.PORT ?? 8080);

getDb();

const app = uWS.App();

// HTTP 路由（迁移自原 node:http 实现）
app.get("/health", (res) => {
    res.cork(() => {
        res.writeStatus("200 OK")
           .writeHeader("Content-Type", "application/json")
           .end(JSON.stringify({ ok: true, tickHz: TICK_HZ, protocol: PROTOCOL_VERSION }));
    });
});
app.post("/register", handleRegisterUws);
app.post("/login", handleLoginUws);

// WS 路由（E2-S2.4 落地）
attachWebSocketRoutes(app);

app.listen(HTTP_PORT, (token) => {
    if (!token) throw new Error(`[tank-io/server] failed to listen on :${HTTP_PORT}`);
    console.log(`[tank-io/server] listening on http://localhost:${HTTP_PORT} (tickHz=${TICK_HZ})`);
});
```

**WS 路由结构（server/src/ws/server.ts）**：

```typescript
import type { TemplatedApp } from "uWebSockets.js";

interface AuthState {
    readonly status: "AWAITING_AUTH" | "AUTHED";
    readonly uid: number;       // 0 until AUTHED
    readonly username: string;  // "" until AUTHED
    readonly playerId: number;  // 0 until AUTHED；AUTHED 后由 nextPlayerId++ 分配，承载 §4.7.1 JoinedPacket.playerId
    readonly authDeadlineMs: number; // open + 3000ms; 超时 close 4001
}

export function attachWebSocketRoutes(app: TemplatedApp): void {
    app.ws<AuthState>("/ws", {
        idleTimeout: 120,
        maxPayloadLength: 16 * 1024,
        compression: 0, // uWS.DISABLED；二进制协议不压缩
        upgrade: (res, req, context) => {
            // 不在 upgrade 阶段验 JWT（§4.7 行 573：JWT 走首包）
            // 仅完成 ws handshake，设置初始 UserData
            const secKey = req.getHeader("sec-websocket-key");
            const secProto = req.getHeader("sec-websocket-protocol");
            const secExt = req.getHeader("sec-websocket-extensions");
            res.cork(() => {
                res.upgrade<AuthState>(
                    { status: "AWAITING_AUTH", uid: 0, username: "", playerId: 0, authDeadlineMs: Date.now() + 3000 },
                    secKey, secProto, secExt, context
                );
            });
        },
        open: (ws) => {
            // 启动 3s 鉴权超时（未在 3s 内收到 0x01 JoinPacket 则 close 4001）
            // 实现细节见 E2-S2.4 代码
        },
        message: (ws, message, isBinary) => {
            // 首包必须 binary + type=0x01 (JoinPacket)，否则 close 4001
            // 验收 JWT → ws.getUserData() 升级为 AUTHED
            // 详见 E2-S2.4 代码
        },
        close: (ws, code, _message) => {
            // 清理 §4.5 进程内 Map 中的会话条目
        },
    });
}
```

**鉴权时序**（与 §4.6 表格 "WS 鉴权" 行协同 — 实际鉴权落点是 **message handler 的首个 binary frame**，open 仅设置 3s 超时定时器；§4.6 该行已由本节延伸细化）：

```
client                                  server (uWS)
  │── HTTP Upgrade ──▶│                  upgrade handler: setUserData(AWAITING_AUTH, deadline=now+3s)
  │◀──── 101 ─────────│                  open handler: schedule deadline check (setTimeout 3s)
  │── binary first ──▶│                  message handler:
  │  (PacketStream:    │                    if !isBinary → ws.end(4001, "AUTH_FAILED")
  │   u8 type=4,JWT)   │                    PacketStream.deserialize() → { type=Join=4, token }
  │                    │                    if type ≠ Join → ws.end(4001, "AUTH_FAILED")
  │                    │                    if !token | len>4096 → ws.end(4001, "AUTH_FAILED")
  │                    │                    await verifyToken(token) → { uid, username } | null
  │                    │                    if null → ws.end(4001, "AUTH_FAILED")
  │                    │                    if 已有同 uid 活跃 ws → 老 ws.end(4002, "REPLACED")
  │                    │                    setUserData(AUTHED, uid, username); clear deadline
  │◀── binary Joined ──│                    send JoinedPacket { type=3, playerId, tick=0 }
```

**关键约束**：
- **3s 鉴权超时**：未在握手后 3s 内收到合法 JoinPacket（type=4）→ close 4001。防止未鉴权连接占用资源 / DoS。
- **首包之外的任何消息在 AWAITING_AUTH 状态被拒**：close 4001 "AUTH_FAILED"。即使 ping/pong 也不放过。
- **`res.upgrade` 阶段不验 JWT**：保 §4.7 协议层的"JWT 走首包"语义；upgrade 阶段任何拒绝都改用 close 4001 在 open 后立即触发（保持 §9.5 E2-S2.4 验收"close 4001"语义不变）。
- **`ws.getUserData()` 模式**：避免在 ws 外部维护 Map 引用，uWS 推荐用法（见 librarian 报告 task `ses_1e8d9c6daffedZHBNG69GjdoE2`）。
- **`res.cork()`**：所有 cork 调用均包裹 res.write / res.upgrade，单次 syscall 批量写出。uWS 强约束。
- **`req` 栈分配**：upgrade handler 内必须同步把 req 信息（`getHeader` 三件）拷出，await 之后 req 已失效。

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

**Pragma 默认值（实现要求）**：
- `journal_mode = WAL`：提升并发读写吞吐，单服多房并发 SQL 写入必备。
- `foreign_keys = ON`：保证 `stats.user_id → users.id` 引用一致性；SQLite 默认关闭外键约束，必须显式开启。
- 建表使用 `IF NOT EXISTS`：开发期重启幂等；生产期 schema 升级走独立 migration（MVP 后置）。

### 4.6 反作弊基线（MVP 必须项）

| 检查项 | 实现位置 | 说明 |
|---|---|---|
| WS 鉴权 | wsHandler message (首包 Join=4) | JWT 走 §4.7 / §4.7.1 JoinPacket 首包传递（§4.4.2 时序图 + §4.7.1 字段契约）。AWAITING_AUTH → AUTHED；任一失败 `ws.end(4001, "AUTH_FAILED")`；3s 鉴权超时同 close 4001。E2-S2.4 落地。 |
| 单账号唯一会话 | RoomManager | 同账号二次连入：老连接 `ws.end(4002, "REPLACED")`，新连接接管。E5-S5.7 落地。 |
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

> **现状（v1.5+）**：原表为 v1.3 立项草案；E1-S5 落盘后实际 PacketType 由 `common/src/packets/packetStream.ts` F2 骨架（Suroi verbatim）钉死为下表。原草案 ID（0x01/0x02/...）已废止，统一采用 F2 enum：

| 方向 | PacketType | enum 值 | 落地 Story | 状态 | 说明 |
|---|---|---|---|---|---|
| S→C | `GameOver` | 1 | E8 | stub | 战局结束（排名 / 经验结算） |
| C→S | `Input` | 2 | E4-S4.1 / E6 | stub | 每帧输入（序号 + WASD + 炮塔角 + 开火位） |
| S→C | `Joined` | 3 | **E2-S2.4** / E5-S5.7 | E2-S2.4 仅最小契约 | 服务端鉴权通过 + 房间数据下发（playerId / tick） |
| C→S | `Join` | 4 | **E2-S2.4** | E2-S2.4 真实化 | **JoinPacket，唯一字段 token: string（JWT）** |
| S→C | `Kill` | 5 | E7 | stub | 击杀事件 |
| S→C | `Update` | 6 | E5-S5.7 / E6 | stub | 12Hz 快照（增量实体） |

> **后续 PacketType 扩展规则**：添加新包必须 (a) 在 F2 packetStream.ts `PacketType` enum 追加 + Packets 数组追加同序条目 + 触发 ADR-011-amend-N（§13.C.6 防滑坡：F2 vendor 改动须 amend） (b) 在本表追加行 (c) 在 §4.7.1 新增对应字段契约。

> **保留草案的 Ping/Pong 等设计**：草案中的 Ping/Pong / RoomSnapshot / EventBatch 等暂未落盘 PacketType，由 E4-S4.3（Ping/Pong）/ E5（RoomSnapshot 映射 Update）/ E7（EventBatch 映射 Kill+GameOver）各 Story 在对应 amend 中追加 enum 条目时同步登记。

#### 实体增量字段位（示例：Tank）
```
[id u16] [flags u8: pos|angle|hp|ammo|level|state|... ]
  if pos:    [x u16 fixed] [y u16 fixed]
  if angle:  [bodyAngle u8] [turretAngle u8]
  if hp:     [hp u8]
  ...
```

#### 4.7.1 包契约（首批：JoinPacket / JoinedPacket）

> 落实 §4.7 "Join = enum 4 / Joined = enum 3"，对应 E2-S2.4 + §13.C.7 amend-2 M3 stub 升级路径。
> 本节为 §13.C.4 "包类型契约"的首批正式落盘（amend-2 行 1499/1528 等历史引用均锚定本节）。后续 InputPacket / UpdatePacket / KillPacket / GameOverPacket 由 E4 / E5 / E7 / E8 各 Story 在本节追加。

**JoinPacket（C→S `PacketType.Join` = enum 4）** — 客户端 WS upgrade 完成后发出的**第一个**二进制包；唯一目的：携带 JWT 完成鉴权

| 字段 | 类型 | 编码（byteStream） | 说明 |
|---|---|---|---|
| `type` | `PacketType.Join` (= 4) | F2 packetStream 包头 u8 中传输 | — |
| `token` | `string` | `writeString(token)` / `readString()`（F2 byteStream API：u16 length-prefixed UTF-8；最大 65535 字节，业务上 ≤ 4096） | jose HS256 JWT；上限 4096 字节足以容纳 typ/alg + payload + sig（实测 ~250 字节）。读取后业务层校验 `length > 4096 → close 4001`（F2 API 本身不带长度上限参数） |

> **编码量化**：
> - JWT 上限 4096 字节延续 §4.6 BODY_BYTES_LIMIT=4KB，与 /register /login 一致。
> - JoinPacket 不含房间 ID / 昵称 / 皮肤 — MVP 单房间默认匹配（§4.5 行 526 进程内 Map）。
> - 不含 protocolVersion — 通过 /health 200 响应 `{tickHz, protocol}` 在登录前协商。

**JoinedPacket（S→C `PacketType.Joined` = enum 3）** — 服务端 JWT 验收通过后下发的握手确认

| 字段 | 类型 | 编码 | 说明 |
|---|---|---|---|
| `type` | `PacketType.Joined` (= 3) | 包头 | — |
| `playerId` | `u16` | `writeUint16` | 服务端分配的玩家实体 ID（用于客户端识别自机） |
| `tick` | `u32` | `writeUint32` | 当前服务端 tick（客户端用于对齐 §4.4 增量基线） |

**E2-S2.4 范围内的 close 4001 触发条件**（任一即触发，reason 统一为 `"AUTH_FAILED"` 不区分细分原因）：
- WS open 后 3 秒内未收到任何 binary frame（鉴权超时，§4.4.2 装配约束）
- 首包不是 binary frame（含 text frame / 控制 frame）
- 首包二进制头 `type` 字段 ≠ `PacketType.Join` (= 4)
- `token` 字段缺失 / 长度 0 / 长度 > 4096
- `verifyToken(token)` 返回 `null`（伪造签名 / 过期 / 用户已删 / 解析失败 — jose 报错统一吃掉）

**close 4002 "REPLACED"**（单账号唯一会话，§4.6）：
- 当 JWT 验收通过、但 §4.5 进程内 Map 已有同 uid 活跃 ws → **老 ws** 收 close 4002 "REPLACED"；新 ws 接管并下发 JoinedPacket。E2-S2.4 仅需登记 Map / 触发 close 4002；房间状态迁移由 E5-S5.7 落地。

> **E2-S2.4 范围边界**：E2-S2.4 仅做 JoinPacket 真实化 + JWT 鉴权闭环 + 单账号唯一会话。JoinedPacket **仅最小契约下发**（playerId 由会话计数器递增分配；tick 取 0 占位）；真实 tick / 房间实体列表由 E5-S5.7 / E6 各 Story 在对应代码 Story 中接管。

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

#### E1 工程脚手架与工具链（拆 6 个 Story）
- S1.1 monorepo（pnpm workspaces）+ `tsconfig.base.json` 初始化
- S1.2 client / server / common 三包骨架（各自 `package.json` + 最小入口）
- S1.3 ESLint + Prettier（含禁止 `as any` / `@ts-ignore` 规则）
- S1.4 GitHub Actions CI（lint + typecheck + 单测 + e2e）
- **S1.5 Playwright 工具链 bootstrap**（`playwright.config.ts` + `tests/e2e/` + `webServer` 双端 + 冒烟脚本骨架 + `pnpm test:e2e` script，对应 §13.C.6 F6 拷贝命令；E3-S3.1 / E6-S6.3 / E8-S8.8 等 QA 场景的前置依赖）
- S1.6 `pnpm dev` / `dev:client` / `dev:server` 一键启动脚本（被 Playwright `webServer` 调用）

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
| **S1.5 Playwright bootstrap** | (a) 按 §13.C.6 F6 命令拷贝两文件；(b) `pnpm exec playwright install chromium`；(c) `pnpm test:e2e` | (a)(b) 0 退出；(c) 启动 `webServer`（client:5173 + server:8080），`smoke: client home page renders` 与 `smoke: server health endpoint reachable` 通过；`smoke: two-tab join same room` 标记 skip（依赖 E3/E6 实现） |
| S1.6 一键启动脚本 | `pnpm dev` 在干净 checkout 上 | 5s 内 client + server 双端就绪；`http://localhost:5173` 与 `http://localhost:8080/health` 各 200 |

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
- ADR-011：Suroi 派生代码骨架 — byteStream / packetStream / grid / baseBullet / game.ts 5 文件，commit `afe53e6e7044953112dcfeb8d7b78c0b7f074829` 钉版（详见 §13.C）
  - **amend-1**（2026-05-11，E1-S5 paste-suroi-skeletons 执行期）：扩展 vendor 边界，新增 F7-F11 五个 `common/src/utils/` 依赖文件（vector / math / hitbox / misc / random）。F7/F8/F9/F10 含受控删改（A/B/C 三类切上游耦合），F11 verbatim。详见 §13.C.6.1 来源映射表。
    - **amend-1 配套配置变更（解析策略）**：为使 server typecheck 不依赖 common 先 build，采用 `customConditions: ["development"]` + `exports.<path>.development → src/*.ts` 模式让 dev/typecheck 直接吃源码；同时移除 server/tsconfig.json 的 `references` 字段避免 project reference 与 exports 解析冲突。详见 §13.C.6.3。
    - **amend-1 配套配置变更（strict 例外）**：vendor F7-F11 在 `noUncheckedIndexedAccess: true` 下出 24 个 strict undefined 错误；§13.C.6.1 禁改 vendor 内容；TS `compilerOptions` 是 per-project 不能 per-import 豁免。决策：从 `tsconfig.base.json` 删除 `noUncheckedIndexedAccess: true`，全项目放弃该单项 strict flag。保留 `strict: true` 主体（7 个子 flag）+ 其他独立 flag。详见 §13.C.6.4。
- ADR-012：WS 鉴权采用 **首包 JWT 模式**（E2-S2.4，§4.7.1 + §4.4.2）
  - **背景**：E2-S2.4 立项期，librarian 调研（session `ses_1e8d9c6daffedZHBNG69GjdoE2`）给出 uWS JWT 鉴权三选项 — (A) HTTP upgrade 阶段 query string `?token=` (B) `sec-websocket-protocol` header `Bearer <jwt>` (C) WS upgrade 完成后首个 binary frame 携带 JWT。
  - **选项与权衡**：
    - **A query string**：日志/referer/历史泄露，被 librarian 强烈反对。
    - **B subprotocol header**：upgrade 阶段验证，未鉴权连接 0 资源占用；与 OAuth 2.0 RFC 6750 一致；但 close code 仅在 HTTP 401 而非 WS 4001（与 §9.5 E2-S2.4 钉死的 "close 4001" 语义不符）；且 §4.7 行 573 v1.3 立项即写明"JoinRoom 携带 JWT"。
    - **C 首包 JWT（已选）**：与 §4.7 设计完全一致；close 4001 语义自洽；JoinPacket 字段契约 (§4.7.1) 已自然纳入 §13.C.4 包契约体系；未鉴权连接占用最多 3s（鉴权超时 close 4001）。代价：需要登录后 1 个 RTT 的鉴权交互（vs B 的 0 RTT），但 §4.5 JWT TTL=24h 下登录态稳定，此代价可忽略。
  - **决策**：选 C。
  - **后果**：
    - JoinPacket 升级为真实实现（§13.C.7.1 M3 stub 升级路线图首批）
    - 新增 §4.4.2 "WS 底座装配" 章节定义 uWS App 单端口模式 + 鉴权时序图
    - §4.6 "WS 鉴权" 行从单字段变为完整时序（实现位置 = wsHandler message 首包 0x01）
    - §4.7 PacketType 表格按 F2 packetStream enum 钉死（Join=4 / Joined=3，废弃 v1.3 草案的 0x01 编号）
    - 未在 3s 内提交合法 JoinPacket → close 4001 "AUTH_FAILED"
  - **关联代码**：
    - `server/src/ws/server.ts`（E2-S2.4 新增）
    - `server/src/main.ts`（uWS App 重写，节省 `node:http`）
    - `server/src/auth/routes.ts`（适配 uWS HttpResponse 签名）
    - `common/src/packets/joinPacket.ts`（stub → real）
    - `common/src/packets/joinedPacket.ts`（stub → 最小 real）

### C. Suroi 派生代码骨架（W2 直接粘贴）

> **来源**：Librarian 深读 task `bg_847dcc34`（session `ses_1f3314f45ffet23sOBzUkKuGLN`），commit 钉死 `afe53e6e7044953112dcfeb8d7b78c0b7f074829`。
> **使用约定**：本节 5 个文件骨架已剥离 Suroi 特有依赖（图层、近战反射、毒气、perks、空投/插件系统），可直接复制到 tank-io 项目对应路径。任何二次借用 Suroi 的额外代码，**必须在本节追加条目并更新 ADR-011**。
> **粘贴顺序**：File 1 → File 2 → File 3 → File 4 → File 5（依赖图见末尾）。

#### C.1 五文件依赖图

```
File 1: common/src/utils/byteStream.ts          （网络编解码原语）
            ↓
File 2: common/src/packets/packetStream.ts      （多包多路复用）
            ↓
File 5: server/src/game.ts                      （房间主循环）
   ↑ ←── File 3: server/src/utils/grid.ts       （空间网格碰撞）
   ↑ ←── File 4: common/src/utils/baseBullet.ts （子弹扫掠模拟）
```

**E1 脚手架最小集（W2 Day 1-2）**：File 1 + File 3 + File 5（先打通收发包 + 网格 + 房间循环）；File 2、File 4 在 Day 3-4 补齐。

#### C.2 文件清单与改动摘要

| # | tank-io 路径 | Suroi 来源 | LOC | 主要改动 |
|---|---|---|---|---|
| **F1** | `common/src/utils/byteStream.ts` | `common/src/utils/suroiByteStream.ts` | ~200 | 重命名 `SuroiByteStream` → `TankIOByteStream`；保留 `writeFloat`/`writePosition`/`writeRotation`/`writeObjectID` 等核心；移除 Suroi 专属字段（layer 编码、perk 位） |
| **F2** | `common/src/packets/packetStream.ts` | 同名（56 行） | ~60 | 包类型从 11 种砍到 6 种（`GameOver`/`Input`/`Joined`/`Join`/`Kill`/`Update`），移除 `DataSplit` 参数 |
| **F3** | `server/src/utils/grid.ts` | 同名（169 行） | ~150 | 单元尺寸保留 32×32；移除图层过滤、spawnHitbox；`ObjectPool<ObjectMapping>` → `Set<GameObject>` |
| **F4** | `common/src/utils/baseBullet.ts` | 同名（496 行） | ~200 | 移除近战反射、`reflectionCount`、`modifiers`、图层；保留扫掠 `intersectsLine(oldPos,newPos)` + 最近优先排序；序列化字段从 13+ 减到 5–7 个 |
| **F5** | `server/src/game.ts` | 同名（1358 行核心 ~400） | ~300 | 模拟频率 40Hz → 30Hz；移除毒气/空投/爆炸/perks/插件；保留三遍玩家更新（move → serialize → cleanup）+ 漂移修正 setTimeout 循环 |
| **F7** | `common/src/utils/vector.ts` | 同名（234 行） | 234→241 | **amend-1 type A**：内联 `type Orientation = 0\|1\|2\|3`，删 `../typings` import；算法本体逐字保留 |
| **F8** | `common/src/utils/math.ts` | 同名（1108 行） | 1108→888 | **amend-1 type A+B**：内联 Orientation；删 `calculateDoorHitboxes` (上游 L808-871) + `resolveStairInteraction` (上游 L873-1037)；删 `../definitions/obstacles` 与 `./hitbox` (RectangleHitbox) 两个失活 import |
| **F9** | `common/src/utils/hitbox.ts` | 同名（800 行） | 800→808 | **amend-1 type A**：内联 Orientation；保留 BaseHitbox 类型契约/clone 机制完整 |
| **F10** | `common/src/utils/misc.ts` | 同名（656 行） | 656→644 | **amend-1 type C**：删 `import type { ObjectDefinition }` 及其耦合的 SDeepPartial/SMutable/SDeepMutable 三个类型工具；其余 verbatim |
| **F11** | `common/src/utils/random.ts` | 同名（113 行） | 113→113 | **amend-1 type D**：verbatim cp（零删改，落盘 SHA 等于上游 SHA） |

#### C.3 关键设计契约（不可改）

1. **三遍玩家更新顺序**（来自 `Game.tick()`）：
   - **第一遍**：所有 `livingPlayer.update()` —— 输入 → 移动 → 动作（开火/拾取）
   - **第二遍**：`serializePartial`/`serializeFull` 序列化脏对象；所有 `connectedPlayer.secondUpdate()` —— 计算 AOI、生成快照
   - **第三遍**：所有 `connectedPlayer.postPacket()` —— 发送、清理脏标记
   - **不可合并三遍**：合并会导致玩家 A 看到的 B 是"半更新"状态（位置已新但伤害未应用）。

2. **子弹扫掠碰撞**（来自 `BaseBullet.updateAndGetCollisions`）：
   - 必须保存 `_oldPosition`，使用 `hitbox.intersectsLine(oldPos, newPos)` 而非 `hitbox.intersectsPoint(newPos)`；
   - 碰撞数组按 `distanceSquared(intersection.point, initialPosition)` 升序排序后再消费；
   - 同帧多目标命中时，先处理最近的（用于穿透/反弹/伤害衰减的正确性）。

3. **漂移修正循环**（来自 `Game.tick` 末尾）：
   ```ts
   const tickTime = Date.now() - now;
   setTimeout(this.tick.bind(this), this.idealDt - tickTime);
   ```
   不要用 `setInterval(tick, 33)`——会累积漂移。

4. **包多路复用**（来自 `PacketStream`）：一条 WS 消息可包含多个包，按"读到流尾返回 undefined"循环消费。
   ```ts
   while (true) { const p = ps.deserialize(); if (!p) break; handle(p); }
   ```

5. **Grid 多单元对象**：32×32 单元，坦克（32×32）跨 ≤ 4 单元；`updateObject` 必须先 `_removeFromGrid` 再插入新单元，并维护 `_objectsCells: Map<id, Vector[]>` 用于 O(1) 移除。

#### C.4 包类型契约（File 2 配套，与 §4.2 协议小节对齐）

| 包 ID | 类型 | 方向 | 大小估算 | 触发 |
|---|---|---|---|---|
| 1 | `GameOver` | S→C | ~16 B | 战局结束 |
| 2 | `Input` | C→S | ~6 B | 客户端每帧（40Hz 上行）|
| 3 | `Joined` | S→C | ~32 B | 服务端确认进入房间 |
| 4 | `Join` | C→S | ~32 B | 客户端请求进入房间 |
| 5 | `Kill` | S→C | ~12 B | 击杀事件 |
| 6 | `Update` | S→C | 50–800 B（增量） | 12Hz 快照下行 |

**v1.1+ 扩展**：`Pickup`（7）、`Spectate`（8）、`Map`（9）—— 不在 MVP，但包 ID 保留位置。

#### C.5 W2 实现路线（5 天）

| 天 | 任务 | 验收 |
|---|---|---|
| **Day 1** | 粘贴 F1（byteStream）+ F2（packetStream），定义 6 种 Packet 骨架（仅类型、字段，不实现序列化） | tsc 通过；Packet 互转单测（仅 type 字节） |
| **Day 2** | 粘贴 F3（grid）+ F4（baseBullet）；实现 `Hitbox.intersectsLine` | grid 增删查单测；子弹扫掠穿不过墙单测（Suroi tunneling 反例） |
| **Day 3** | 粘贴 F5（game）；实现 `Player`（基础属性 + `update()`）+ `Bullet`（继承 BaseBullet） | 1 房间 + 1 玩家 + 1 子弹，30Hz 跑 60 秒不炸 |
| **Day 4** | 接入 uWebSockets.js，实现 `onMessage` → `Join`/`Input`，`broadcastPacket` → `Update` | 2 客户端连接；玩家 A 移动，玩家 B 屏幕看到 A 平滑插值 |
| **Day 5** | 集成测试：50 假人房间（headless client 脚本）+ 1000 颗子弹压测 | mspt < 16ms（30Hz 预算 33ms 的 50%）；下行带宽 < 50KB/s/玩家 |

#### C.6 完整骨架代码索引（本仓库已落盘，可直接读取）

> 10 个骨架/stub/配置文件已写入仓库目录 `.sisyphus/plans/skeletons/`，开发者无需任何外部 session/网络依赖即可获取。W2 Day 1 任务 `E1-S5: paste-suroi-skeletons` 的执行步骤为：(1) 创建目标目录 (2) 用 `cp` 拷贝对应骨架文件到目标路径 (3) 调整 import 路径，**严禁手抄、严禁记忆复述**。W1 Day 5 任务 `E1-S1.5: playwright-bootstrap` 拷贝 F6 系列两文件到仓库根。

| # | 仓库内骨架文件 | 目标粘贴路径 | LOC | SHA-256（前 16 位）| 性质 |
|---|---|---|---|---|---|
| **F1** | `.sisyphus/plans/skeletons/F1-byteStream.ts` | `common/src/utils/byteStream.ts` | ~410 | `eb36a8cfaa3d6e20` | Suroi 派生 |
| **F2** | `.sisyphus/plans/skeletons/F2-packetStream.ts` | `common/src/packets/packetStream.ts` | ~120 | `8eaa89b319427215` | Suroi 派生 |
| **F3** | `.sisyphus/plans/skeletons/F3-grid.ts` | `server/src/utils/grid.ts` | ~185 | `7184db104efe1985` | Suroi 派生 |
| **F4** | `.sisyphus/plans/skeletons/F4-baseBullet.ts` | `common/src/utils/baseBullet.ts` | ~172 | `f1fdee88fd728141` | Suroi 派生（ADR-011-amend-2 已修订；amend 前 `e87bc9d4f126bcf3`） |
| **F5-stub-gameObject** | `.sisyphus/plans/skeletons/F5-stub-gameObject.ts` | `server/src/objects/gameObject.ts` | ~35 | `f09647801cd34216` | tank-io stub |
| **F5-stub-player** | `.sisyphus/plans/skeletons/F5-stub-player.ts` | `server/src/objects/player.ts` | ~30 | `8344c30585034b3f` | tank-io stub |
| **F5-stub-bullet** | `.sisyphus/plans/skeletons/F5-stub-bullet.ts` | `server/src/objects/bullet.ts` | ~30 | `4e45d126a2db4a18` | tank-io stub |
| **F5** | `.sisyphus/plans/skeletons/F5-game.ts` | `server/src/game.ts` | ~250 | `3ef6d0b18c165bcc` | Suroi 派生（依赖三 stub）|
| **F6-playwright.config** | `.sisyphus/plans/skeletons/F6-playwright.config.ts` | `playwright.config.ts` | ~50 | `2fb2f98480cdbf10` | tank-io 配置 |
| **F6-smoke.spec** | `.sisyphus/plans/skeletons/F6-smoke.spec.ts` | `tests/e2e/smoke.spec.ts` | ~75 | `fb2f0bcaaeab07a8` | tank-io E2E 骨架 |
| **F7** | `.sisyphus/plans/skeletons/F7-vector.ts` | `common/src/utils/vector.ts` | 241 | `c618a416613418b6` | Suroi 派生 (amend-1 A) |
| **F8** | `.sisyphus/plans/skeletons/F8-math.ts` | `common/src/utils/math.ts` | 888 | `65e2e07aa28933ed` | Suroi 派生 (amend-1 A+B) |
| **F9** | `.sisyphus/plans/skeletons/F9-hitbox.ts` | `common/src/utils/hitbox.ts` | 808 | `945c9b4aede8062d` | Suroi 派生 (amend-1 A) |
| **F10** | `.sisyphus/plans/skeletons/F10-misc.ts` | `common/src/utils/misc.ts` | 644 | `e27e9b75911d7978` | Suroi 派生 (amend-1 C) |
| **F11** | `.sisyphus/plans/skeletons/F11-random.ts` | `common/src/utils/random.ts` | 113 | `a368702d1a9608dc` | Suroi 派生 (amend-1 D verbatim) |

> **完整 SHA-256 校验**：`shasum -a 256 .sisyphus/plans/skeletons/*.ts` 的输出应能与本表前 16 位匹配；任何不匹配 = 文件被外部修改，立即 `git diff` 排查。F7-F10 表中登记的是 **amend 后落盘 SHA-256**；上游原始 SHA-256 见 §13.C.6.1 来源映射表（doc-reviewer 据其追溯 amend 差异）。

#### C.6.1 ADR-011-amend-1 vendor 来源映射表

> **背景**：E1-S5 paste-suroi-skeletons 执行期发现已粘贴的 F1-F5 骨架引用了上游 `common/src/utils/{vector,math,hitbox}` 等未在 §13.C.6 列出的依赖文件，导致 server typecheck 失败（6 个 TS2307 模块缺失）。经 Oracle 复审（task `bg_28fedc35`），采用"受控 vendor amend"方案，将工作面从 3 扩到 5：F9/F10 保持接近 verbatim 引入，F7/F8 做局部受控删改以切上游 `../typings` 与 `../definitions/obstacles` 耦合。本表为 doc-reviewer 与未来 vendor diff 审计提供逐文件追溯锚点。
>
> **amend 类型语义**：
> - **A**：内联 Orientation 字面量类型 → 切 `../typings` 依赖
> - **B**：删除 Suroi 障碍物专用函数 → 切 `../definitions/obstacles` 依赖
> - **C**：删除 Suroi 物件定义专用类型工具 → 切 `./objectDefinitions` 依赖
> - **D**：无 amend，verbatim cp（落盘 SHA-256 ≡ 上游 SHA-256）

| 文件 | 上游 path | 上游 commit | 上游 SHA-256 | 落盘 SHA-256 | amend 类型 | 保留区段 | 删除区段（上游行号）| 删除原因 | 切断的依赖 | 受影响本地文件 | 验收方式 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F7 vector.ts | `common/src/utils/vector.ts` | `afe53e6e` | `198941622a65b4f25d8ef8a5765aced8bd856f592e235341a5eea1eee4b2f20d` | `c618a416613418b6c5ab92d519432fcc8cb0fcd6a34c3a3a2446416e6f581401` | A | L2-L234 整体保留（`Vector` 接口 / `Vec` 函数对象，含 `add`/`scale`/`rotate`/`addAdjust` 等全 20 个方法） | L1 (`import { type Orientation } from "../typings"`) | `../typings` 是 Suroi 全局类型聚合包，含我们不需要的 Layer/PlayerActions/等枚举 | `../typings` | F1-F5（透过 `Vec`/`Vector` 间接）| `pnpm -F server typecheck` 0 退出；grep 确认 0 处 `from "\.\./typings"` |
| F8 math.ts | `common/src/utils/math.ts` | `afe53e6e` | `00f802422d8b8b0eeaf53dc80a1a55ac7573c23e354533f1d466d477f151b44a` | `65e2e07aa28933ed1a6d04bf589b28c1fddf538184fd80c242c0291d373fc7df` | A+B | L4 (`import { Vec, type Vector } from "./vector"`)；L6-L807（`π`/`τ`/`PI`/`HALF_PI`/`TAU` 常量 + `Angle`/`Numeric`/`Geometry`/`Statistics`/`Collision` 五大对象 + `CollisionRecord`/`CollisionResponse`/`IntersectionResponse` 三类型）；L1038-L1108（`NameGenerator`/`generatePolynomialEasingTriplet`/`EaseFunctions` 缓动函数族）| L1 (`import { type ObstacleDefinition }`)；L2 (`import { type Orientation }`)；L3 (`import { RectangleHitbox } from "./hitbox"`)；L808-L871 (`calculateDoorHitboxes` 函数体 64 行)；L873-L1037 (`resolveStairInteraction` 函数体含 JSDoc 共 165 行) | (1) `calculateDoorHitboxes` 服务于 Suroi 门类障碍物开合判定，tank-io 无门；(2) `resolveStairInteraction` 服务于 Suroi 楼梯图层切换，tank-io 单层无楼梯；(3) 删函数后 `RectangleHitbox`/`ObstacleDefinition` 两个 import 自动失活 | `../typings`、`../definitions/obstacles`、`./hitbox` (math→hitbox 反向边，消除循环引用) | F1-F5（透过 `Numeric`/`τ`/`Geometry`/`Statistics`/`Collision`/`IntersectionResponse` 间接） | `pnpm -F server typecheck` 0 退出；grep 确认 0 处代码体引用 `calculateDoorHitboxes`/`resolveStairInteraction`/`ObstacleDefinition`/`RectangleHitbox`（header 注释中 3 处提及为允许元数据）|
| F9 hitbox.ts | `common/src/utils/hitbox.ts` | `afe53e6e` | `e1a1367f0873e5a317b148c2c30272302eb39e474d9c1ea7b3e64ad938dae599` | `945c9b4aede8062df6f3311cabad439a4c228c1e5258d5b98f35f9555e2526c1` | A | L2-L800 整体保留（`HitboxType` enum / `Hitbox` 联合类型 / `BaseHitbox`/`CircleHitbox`/`RectangleHitbox`/`GroupHitbox`/`PolygonHitbox` 全 5 类含 `clone`/`[cloneSymbol]`/`[cloneDeepSymbol]`/`randomPoint`/碰撞方法）| L1 (`import { type Orientation } from "../typings"`) | 仅切 `../typings` 横向耦合；不动 hitbox 类型契约（用户决策：放弃"删 randomPoint + ./misc/./random" 大手术，改为 vendor cp F10/F11 保 hitbox 接近 verbatim）| `../typings` | F1-F5（仅透过 `Hitbox` 联合类型间接，目前未使用具体类）| `pnpm -F server typecheck` 0 退出；grep 确认 0 处 `from "\.\./typings"` |
| F10 misc.ts | `common/src/utils/misc.ts` | `afe53e6e` | `224786afbc33c2d4add8a68d140483bb73dd2000bee366a5628ec58873bdd8ca` | `e27e9b75911d7978fd74cd4e53f1fd0747caaf1dd2f1f013110b1f1a29da33ef` | C | L2-L40, L47-L68, L88-L656（全部类型工具：DeepPartial/DeepRequired/DeepReadonly/Mutable/DeepMutable/Fn/Constructor/AbstractConstructor/WithPartial/GetEnumMemberName/ReadonlyRecord/Result/PrimitiveKey 等；工具函数：isObject/isArray/handleResult/mergeDeep/cloneDeep/freezeDeep/splitArray/groupArray/removeFrom；工具类：Stack/Queue/Timeout/ExtendedMap；clone Symbol：cloneDeepSymbol/cloneSymbol；Cloneable/DeepCloneable 接口）| L1 (`import type { ObjectDefinition } from "./objectDefinitions"`)；L41-L45 (`SDeepPartial`)；L69-L76 (`SMutable` 含 JSDoc)；L78-L85 (`SDeepMutable` 含 JSDoc) | SDeepPartial/SMutable/SDeepMutable 三个 S- 前缀类型工具的唯一作用是对 `ObjectDefinition` 后代做 short-circuit 不递归；tank-io 无 ObjectDefinition 体系，三类型属于 dead code；删除后 `./objectDefinitions` import 自动失活 | `./objectDefinitions` | F9 hitbox.ts（透过 `cloneDeepSymbol`/`cloneSymbol`/`Mutable`/`Cloneable`/`DeepCloneable` 间接） | `pnpm -F server typecheck` 0 退出；grep 确认 0 处 `ObjectDefinition`/`SDeepPartial`/`SMutable`/`SDeepMutable` 引用 |
| F11 random.ts | `common/src/utils/random.ts` | `afe53e6e` | `a368702d1a9608dcbced862cb31f2be1e18086593810cdf6a6c1a83a0dbc4caf` | `a368702d1a9608dcbced862cb31f2be1e18086593810cdf6a6c1a83a0dbc4caf` | D | 全文 L1-L113（verbatim）| 无 | 上游无任何 Suroi-only 耦合：仅引用 `./math` 的 `Numeric` 和 `./vector` 的 `Vector` 类型（这两个我们已经在 F7/F8 落盘）| 无 | F9 hitbox.ts（透过 `pickRandomInArray`/`randomFloat`/`randomPointInsideCircle` 间接）| `shasum -a 256` 落盘 SHA ≡ 上游 SHA；`pnpm -F server typecheck` 0 退出 |

> **总 amend 行数**：F7 -1 行 + F8 -3 imports -229 函数体 = -232 行 + F9 -1 行 + F10 -1 import -22 类型行 = -23 行 + F11 0 行 → 上游合计 -257 行（净删，不计 header 注释加行）。
>
> **保守原则**：本 amend-1 仅切断"已验证的、严格 Suroi-only 的"上游耦合，不做任何"看起来有用的"重构/优化/重命名。Oracle 评估结论：F10 misc.ts 保留 656→644 行（含 Stack/Queue/Timeout/ExtendedMap 等 hitbox 用不上的工具）是有意的 dead code 保留，以换取 vendor 一致性与未来追溯简化；若后续真有维护痛点，再单独立项 ADR-011-amend-2。
>
> **不允许的 amend 类型**（防滑坡）：
> - ❌ 改算法、改循环结构、改数值常量
> - ❌ "顺手"整理 import 顺序、格式化、重命名
> - ❌ 抽取/拼装上游片段（必须以"删除"为唯一手术工具，禁止"重组"）
> - ❌ 在 amend 中引入新依赖（包括 npm 包）
> - ❌ 修改 JSDoc / 注释正文（仅允许删除随函数体一起删的 JSDoc）

#### C.6.2 F7-F11 仓库落盘命令（在 §13.C E1-S5 任务执行命令末尾追加）

```bash
# === Day 3 后置：依赖文件（amend-1）===

# F7：vector.ts (amend-1 type A)
cp .sisyphus/plans/skeletons/F7-vector.ts common/src/utils/vector.ts

# F8：math.ts (amend-1 type A+B)
cp .sisyphus/plans/skeletons/F8-math.ts common/src/utils/math.ts

# F9：hitbox.ts (amend-1 type A)
cp .sisyphus/plans/skeletons/F9-hitbox.ts common/src/utils/hitbox.ts

# F10：misc.ts (amend-1 type C)
cp .sisyphus/plans/skeletons/F10-misc.ts common/src/utils/misc.ts

# F11：random.ts (amend-1 type D verbatim)
cp .sisyphus/plans/skeletons/F11-random.ts common/src/utils/random.ts

# 配置：在 common/package.json 的 exports 字段追加 ./utils/* + ./packets/* 子路径暴露
#   "./utils/*": {
#     "development": "./src/utils/*.ts",   // dev/typecheck/test 直接吃源码
#     "types":       "./dist/utils/*.d.ts",
#     "import":      "./dist/utils/*.js"
#   },
#   "./packets/*": { 同上结构 }
# 配套 tsconfig.base.json: "customConditions": ["development"]
# （骨架 F1-F5 仍可继续使用 `@tank-io/common/utils/{vector,math,hitbox,...}` 风格 import）
# 详见 §13.C.6.3 monorepo 解析策略决策

# 验收
pnpm -F @tank-io/server typecheck   # 必须 0 退出
shasum -a 256 .sisyphus/plans/skeletons/F7-vector.ts \
              .sisyphus/plans/skeletons/F8-math.ts \
              .sisyphus/plans/skeletons/F9-hitbox.ts \
              .sisyphus/plans/skeletons/F10-misc.ts \
              .sisyphus/plans/skeletons/F11-random.ts   # 与 §13.C.6 前 16 位匹配
```

#### C.6.3 ADR-011-amend-1 monorepo 包解析策略（development condition）

> **背景**：E1-S5 paste-suroi-skeletons 执行期，F7-F11 五个 vendor 文件落盘后，server typecheck 出现 7 个 TS2307 模块解析错误（`Cannot find module '@tank-io/common/utils/{vector,math,hitbox,misc,random}'`）。根因：`common/package.json` 的 `exports` 字段最初指向 `./dist/utils/*.{d.ts,js}`，但 `dist/` 尚未构建，且 monorepo dev/typecheck 链路不应依赖"先 build common 再 typecheck server"的串行约束。
>
> **决策**：采用 TypeScript 官方推荐的 **`customConditions` + development condition** 模式（参 [TS Handbook · Modules · package.json exports](https://www.typescriptlang.org/docs/handbook/modules/reference.html#packagejson-exports)），让 dev/typecheck/test 链路直接吃源码，prod build 走 `dist/`。
>
> **配置变更**：
>
> **(1) `common/package.json` 的 `exports` 字段** —— 在每个子路径条件块的 `types`/`import` 之前追加 `"development": "./src/<...>"` 条件：
>
> ```jsonc
> {
>   "exports": {
>     ".": {
>       "development": "./src/index.ts",
>       "types":       "./dist/index.d.ts",
>       "import":      "./dist/index.js"
>     },
>     "./utils/*": {
>       "development": "./src/utils/*.ts",
>       "types":       "./dist/utils/*.d.ts",
>       "import":      "./dist/utils/*.js"
>     },
>     "./packets/*": {
>       "development": "./src/packets/*.ts",
>       "types":       "./dist/packets/*.d.ts",
>       "import":      "./dist/packets/*.js"
>     }
>   }
> }
> ```
>
> **(2) `tsconfig.base.json` 的 `compilerOptions`** —— 追加：
>
> ```jsonc
> {
>   "compilerOptions": {
>     "customConditions": ["development"]
>   }
> }
> ```
>
> **(3) `server/tsconfig.json`** —— **移除 `references: [{ path: "../common" }]`**（Oracle 诊断结论，详见下方"诊断依据"段）：
>
> ```jsonc
> // 变更前
> {
>   "extends": "../tsconfig.base.json",
>   "compilerOptions": { ..., "composite": true },
>   "references": [{ "path": "../common" }],   // ← 删除此行
>   "include": ["src/**/*"]
> }
> // 变更后
> {
>   "extends": "../tsconfig.base.json",
>   "compilerOptions": { ..., "composite": true },
>   "include": ["src/**/*"]
> }
> ```
>
> **诊断依据（Oracle `bg_34c0fb48`，session `ses_1e925f51affe53YPK5tMqkCJ2U`）**：
> - 现象：加完 customConditions 后，`@tank-io/common`（根入口）能解析，但 `@tank-io/common/utils/*` 子路径全报 TS2307。
> - 根因：`references: [{ path: "../common" }]` 让 TS 把 common 当作"被引用工程"消费，**project reference 解析路径优先于 package.json exports 子路径条件解析**——子路径 exports 不会被 customConditions 触发，TS 退而求 `common/dist/utils/*.d.ts`，但 dist 不存在 → TS2307。
> - 解法：去掉 server 对 common 的 `references` 条目，让 server 完全按 workspace 包 + exports + customConditions 解析 common 的所有子路径。
> - 副作用：丢失 `tsc -b` 对 server↔common 的跨包增量构建拓扑能力。MVP 阶段用 `pnpm -r typecheck` / `pnpm -r build` 替代足够（每次全量 typecheck/build 三个包，无明显性能损失）。若未来 build 时长成为瓶颈，再单独立项 ADR-011-amend-N 引入"双 tsconfig"方案（`tsconfig.json` 开发用 / `tsconfig.build.json` 构建用 + references）。
>
> **语义**：
> - `customConditions: ["development"]` 让 TS 在解析 monorepo 包时，**优先匹配** `exports` 中的 `"development"` 条件分支 → 直接读源码 `.ts`，**无需** common 先 build。
> - 生产环境（Node runtime / bundler 不带 development condition）会**跳过** `"development"` 分支，落到 `types`/`import` 走 `dist/`，行为不变。
> - `customConditions` 仅影响 TS 类型检查与依赖此 tsconfig 的工具链；运行时由 Node/bundler 各自决定 condition 优先级。
>
> **影响范围**：
> - **受影响包**：所有 server-side 包（server）、未来的 client 包，以及任何 `extends "../tsconfig.base.json"` 的子项目。
> - **不受影响**：common 包自身（它的内部 import 用相对路径，不走 exports）。
> - **prod 发布**（若未来 common 发布到私服）：`npm publish` 后消费者拿不到 `src/`（受 `files: ["dist"]` 约束），自动 fallback 到 `types`/`import` 走 `dist/`，与本配置无冲突。
>
> **失效条件 / 后续 amend 触发器**：
> - 若未来引入非 TS 工具链（如 esbuild bundler 不识别 customConditions）→ 需追加 `ADR-011-amend-N` 切换为"先 build common 再消费"策略。
> - 若 TS 升级到 6.x 且 customConditions 语义变化 → 需复核本节配置。
>
> **验收**（doc-reviewer 关注点）：
> - [ ] `common/package.json` exports 三个子路径（`.`, `./utils/*`, `./packets/*`）均含 `"development"` 条件分支，且顺序为 `development` → `types` → `import`（顺序敏感，`development` 必须在前）。
> - [ ] `tsconfig.base.json` 含 `"customConditions": ["development"]`。
> - [ ] `server/tsconfig.json` **不含** `references` 字段（已移除对 common 的 project reference）。
> - [ ] `pnpm -F @tank-io/server typecheck` 0 退出，且 7 个 `@tank-io/common/utils/*` TS2307 错误消失。
> - [ ] `pnpm -F @tank-io/common typecheck` 0 退出（common 自身仍能独立类型检查）。

#### C.6.4 ADR-011-amend-1 common 包 strict 例外（noUncheckedIndexedAccess）

> **背景**：§13.C.6.3 落地后，server typecheck 不再报 TS2307，但因 customConditions 直接读 common 源码，TS 在 `noUncheckedIndexedAccess: true`（tsconfig.base.json）下对 F7-F11 五个 vendor 文件触发 **24 个 strict undefined 错误**（hitbox 8 / misc 5 / math 5 / random 3 / baseBullet 3）。
> - **本质矛盾**：Suroi 上游不开 `noUncheckedIndexedAccess`，其代码在 `arr[i]` / `map.get(k)` 等场景下默认认为非 undefined；tank-io 项目开启此 flag 后，vendor 源码全面"违反"strict 约束。
> - **§13.C.6.1 防滑坡约束**：明令 ❌ 改算法 / ❌ 顺手优化 / ❌ 重组拼装 / ❌ 修改 JSDoc，意味着不可在 vendor 文件内加 `!` 非空断言、`?? defaultValue` 兜底、或重构循环来"安抚"strict 检查。
>
> **TS 行为约束（关键诊断）**：
> - TypeScript 的 `compilerOptions` 是 **per-project** 而非 **per-file**：当 server 跑 typecheck 时，它用 **server 自己的 compilerOptions** 检查整个编译图谱（含通过 customConditions 解析到的 `common/src/*.ts`）。
> - **共同子表达式**：`moduleResolution: "Bundler"` + `customConditions: ["development"]` 让 server 直接吃 common 源码 ≠ TS 会用 common 的 tsconfig 检查那些源码。所有 strict flag 检查都是 server 视角执行的。
> - **三种破解路径**：
>   1. 让 server 看不到 common 源码（撤回 customConditions，回到 dist + .d.ts + skipLibCheck）。
>   2. 在 vendor 文件内打 escape hatch（`!` / `// @ts-nocheck`），违反 §13.C.6.1 verbatim 原则。
>   3. 全项目关 `noUncheckedIndexedAccess`，让 vendor 与业务代码同等豁免该单项 flag。
>
> **决策（用户拍板，2026-05-11）**：**采用第 3 条路径——从 `tsconfig.base.json` 删除 `"noUncheckedIndexedAccess": true`，全项目放弃该单项 strict 检查**。理由：
> - **路径 1 副作用**：撤回 customConditions 意味着每次改 common 必须先 build；MVP 阶段开发体验损失大。
> - **路径 2 副作用**：破坏 §13.C.6.1 verbatim 原则，引入 vendor 文件审计噪音，且未来 git rebase 上游时冲突点增多。
> - **路径 3 副作用**：业务代码（server / 未来 client）失去 `noUncheckedIndexedAccess` 单项安全网；但项目仍保留 `strict: true` 主体（含 `strictNullChecks` / `strictFunctionTypes` / `strictBindCallApply` / `strictPropertyInitialization` / `noImplicitAny` / `noImplicitThis` / `alwaysStrict` 七项），以及 `noImplicitOverride` / `noFallthroughCasesInSwitch` 等额外 flag。代价可量化、可控。
>
> **配置变更（最终方案）**：
>
> **`tsconfig.base.json`** —— 移除 `noUncheckedIndexedAccess: true`：
>
> ```diff
>  {
>    "compilerOptions": {
>      "strict": true,
> -    "noUncheckedIndexedAccess": true,
>      "noImplicitOverride": true,
>      "noFallthroughCasesInSwitch": true,
>      ...
>    }
>  }
> ```
>
> `common/tsconfig.json`、`server/tsconfig.json` 等子项目 tsconfig **不动**（无需新增字段；从 base 继承）。
>
> **影响范围 / 副作用**：
> - **common typecheck**：vendor 24 个错误消失。
> - **server typecheck**：vendor 24 个错误消失；server 业务代码若依赖 `noUncheckedIndexedAccess` 捕获索引越界，这部分安全网消失（当前 grid.ts 中 4 处 strict undefined 错误正属此类，将一并消失——但这些是 vendor-style 代码，由 Suroi 派生且模式相同，可接受）。
> - **未来 client/web 包**：同样默认豁免该 flag；与 server 一致。
> - **prod 发布**：不影响（仅 type-check 链路相关）。
>
> **可量化的 strict 安全网损失**：
> - **失去**：`arr[i]` / `Map.get()` / 索引访问返回 `T | undefined` 的细粒度检查（约影响代码风格习惯，不影响运行时安全——JS 引擎仍按实际值执行）。
> - **保留**：`strictNullChecks` 仍捕获显式声明为可选的字段 / 函数返回值；业务代码的所有 nullable 类型边界仍受约束。
>
> **失效条件 / 后续 amend 触发器**：
> - 若团队在 W3+ 后认为 `noUncheckedIndexedAccess` 不可缺，需追加 ADR-011-amend-N 走"路径 1 撤回 customConditions"或"路径 4（未来 TS 引入文件级 strict 开关时启用 pragma）"。
> - 若 TS 升级到能在 per-import 维度豁免单项 flag → 重新评估本节决策。
>
> **验收**（doc-reviewer 关注点）：
> - [ ] `tsconfig.base.json` **不含** `noUncheckedIndexedAccess` 字段（依赖 TS 默认值 `false`）。
> - [ ] `common/tsconfig.json` 不显式设置 `noUncheckedIndexedAccess`（继承 base 默认 false）。
> - [ ] `server/tsconfig.json` 不显式设置 `noUncheckedIndexedAccess`（继承 base 默认 false）。
> - [ ] `pnpm -F @tank-io/common typecheck` 0 退出。
> - [ ] `pnpm -F @tank-io/server typecheck` 中 vendor 文件相关的 strict undefined 错误（hitbox 8 / misc 5 / math 5 / random 3 / baseBullet 3 = 24 个）全部消失。
> - [ ] grid.ts 中 4 个 `noUncheckedIndexedAccess` 错误也一并消失（已纳入豁免范围）。
> - [ ] grid.ts:58 `Game.warn`、game.ts:117 `Bullet.dead`、game.ts:159 `winner undefined` 等**非** `noUncheckedIndexedAccess` 类别错误**保留**（仍需在后续修复）。

**E1-S1.5 任务执行命令（W1 Day 5，Playwright 工具链 bootstrap）**：
```bash
# 前置：E1-S1.1 monorepo + E1-S1.2 三包骨架已完成
mkdir -p tests/e2e

# F6.1：playwright.config.ts（仓库根）
cp .sisyphus/plans/skeletons/F6-playwright.config.ts playwright.config.ts

# F6.2：最小冒烟脚本骨架
cp .sisyphus/plans/skeletons/F6-smoke.spec.ts tests/e2e/smoke.spec.ts

# 安装依赖 + 浏览器 binary
pnpm add -D -w @playwright/test
pnpm exec playwright install chromium

# 在仓库根 package.json 增加 script：
#   "test:e2e": "playwright test"
#   "test:e2e:ui": "playwright test --ui"
```

**E1-S5 任务执行命令（W2 Day 1–3 起逐文件执行，严格按依赖顺序）**：
```bash
# 前置：E1-S1.1 monorepo + E1-S1.2 三包骨架已完成
mkdir -p common/src/utils common/src/packets server/src/utils server/src/objects

# === Day 1：通信底座（F1 + F2） ===

# F1：byteStream（Day 1 上午）
cp .sisyphus/plans/skeletons/F1-byteStream.ts common/src/utils/byteStream.ts

# F2：packetStream（Day 1 下午，依赖 F1）
cp .sisyphus/plans/skeletons/F2-packetStream.ts common/src/packets/packetStream.ts

# === Day 2：空间与弹丸（F3 + F4） ===

# F3：grid（Day 2 上午）
cp .sisyphus/plans/skeletons/F3-grid.ts server/src/utils/grid.ts

# F4：baseBullet（Day 2 下午）
cp .sisyphus/plans/skeletons/F4-baseBullet.ts common/src/utils/baseBullet.ts

# === Day 3：Game 主循环（先 stub 后 F5，顺序不可调换） ===

# F5-stub-gameObject：GameObject 接口 stub（Day 3 上午第 1 步）
# 必须先于 F5-game.ts 落地，否则 F5 import 报错
cp .sisyphus/plans/skeletons/F5-stub-gameObject.ts server/src/objects/gameObject.ts

# F5-stub-player：Player 接口 stub（Day 3 上午第 2 步）
cp .sisyphus/plans/skeletons/F5-stub-player.ts server/src/objects/player.ts

# F5-stub-bullet：Bullet 接口 stub（Day 3 上午第 3 步，依赖 F4 BaseBullet）
cp .sisyphus/plans/skeletons/F5-stub-bullet.ts server/src/objects/bullet.ts

# F5：game 主循环（Day 3 下午，依赖 F3+F4 + 三个 stub）
cp .sisyphus/plans/skeletons/F5-game.ts server/src/game.ts

# 校验：tsc --noEmit 应通过（stub 提供最小接口，真实实现由 E5/E7 各 Story 替换）
pnpm -F @tank-io/server typecheck
```

> **三个 stub 的替换路线图**：
> - `gameObject.ts` stub → 真实实现见 **E5-S5.4 ECS-lite 实体基类**
> - `player.ts` stub → 真实实现见 **E2-S2.4 + E7-S7.1～S7.8** 多 Story 累计完成
> - `bullet.ts` stub → 真实实现见 **E7-S7.3 弹丸生成 + S7.4 swept 碰撞**
> - 替换时**不可改 stub 的接口契约**（id/type/position/dead/damageable 等字段以及 update/secondUpdate/postPacket 三遍方法名）；如需扩展，追加 ADR-011-amend-N 条目。

**粘贴后的强制修正清单**（每个文件粘贴完都要做）：
1. 调整 import 路径（如 `@common/utils/hitbox` 改为项目实际 alias）
2. 确认 `tsc --noEmit` 通过（允许 import 报错——尚未实现的依赖文件，但语法/类型必须通过）
3. 在文件开头添加 `// Source: .sisyphus/plans/skeletons/F<N>-*.ts` 引用回链
4. 不允许在粘贴阶段做任何"顺手优化"——任何修改必须开新任务（追加 ADR-011-amend-N 条目）

**ADR-011 钉版约束**：以上 5 个骨架代码是"立项时的 Suroi 派生快照"。若 Suroi 后续主干变化、或我们因实现需要修订骨架，必须：
- 在本节追加修订记录（例：`F4 v2 - 2026-05-15 引入 hitbox 缓存`）
- 在 §13.B ADR-011 下追加 amend 条目
- 不得静默覆盖原文件（保留 git 历史可追溯）

### C.7 ADR-011-amend-2：E1-S5 收尾补丁（骨架修复 + 包类 stub + Game.warn）

> **背景**：§13.C.6.3 + §13.C.6.4 落地后（commits `a991644` / `8266fde` / `5bbdc61`），server typecheck 错误从 31 降到 4（server 视角）/ 9（common 视角）。剩余错误经诊断属于**三类预存在缺口**，与 §13.C.6.1 amend-1 vendor 来源映射无关：
>
> 1. **F2 packetStream 骨架的下游依赖未提供**：F2 在 `import` 段引用 6 个 packet 类（`./gameOverPacket`、`./inputPacket`、`./joinedPacket`、`./joinPacket`、`./killPacket`、`./updatePacket`），但 §13.C.6 完整骨架代码索引中**未列出**这 6 个文件，§13.C.6.2 cp 命令中也未涉及。这是 F2 骨架在 W2 立项时的**已知缺口**，被早期 TS2307 模块解析错误（`@tank-io/common/utils/*` 7 个错误）的级联报错所**屏蔽**。
>
> 2. **F4 baseBullet 骨架的两个 Suroi 残留**：
>    - 第 10 行 `import { type BulletDefinition } from "../definitions/bullets"` 引用 Suroi 项目特有路径，tank-io 无此模块。
>    - 第 158-159 行 `a.intersection.point` / `b.intersection.point` 在 `BulletCollision.intersection: IntersectionResponse`（= `{point, normal} | null`）类型下，TS `strictNullChecks` 无法穿透 `if (intersection)` 过滤推断出元素非空。
>    - 同样被早期 TS2307 级联屏蔽，本质是 F4 骨架在 W2 立项时的**漏改**。
>
> 3. **server/src/game.ts 缺 `warn()` 方法**：F3 grid.ts 第 58 行调用 `this.game.warn(...)`，但 F5 game.ts 骨架未提供该方法（Suroi 上游 `Game` 类有 logger 体系，tank-io 简化时遗漏对应签名）。
>
> **决策**：将上述三类问题统一纳入 ADR-011-amend-2 范畴，最小化修复并完整登记。amend-2 与 amend-1 的关键差异：
> - **amend-1** = 扩 vendor 边界（F7-F11 +5 文件入库）+ 配套配置（§C.6.3 / §C.6.4）
> - **amend-2** = 修复**已入库的 F2/F4/F5 骨架自身**的预存在缺口；不扩 vendor 边界、不动 F7-F11、不动 §C.6.1 来源映射表。
>
> **修复清单**：
>
> | # | 文件 | 问题 | 修复方式 | 类型 |
> |---|---|---|---|---|
> | M1 | `.sisyphus/plans/skeletons/F4-baseBullet.ts` + `common/src/utils/baseBullet.ts` | L10 `import { type BulletDefinition } from "../definitions/bullets"` 模块不存在 | 删除该 import；在文件内**本地定义** `BulletDefinition` 接口（最小契约：`range: number; speed: number; damage: number`）；保留所有引用点的字段访问 | 骨架补完（非 vendor amend） |
> | M2 | `.sisyphus/plans/skeletons/F4-baseBullet.ts` + `common/src/utils/baseBullet.ts` | L31 `BulletCollision.intersection: IntersectionResponse` 含 null 分支，L158-159 排序回调访问 `.point` 报 TS18047 | 收窄 `BulletCollision.intersection` 字段类型为 `NonNullable<IntersectionResponse>`（即 `{point, normal}` 无 null）；L146 `if (intersection)` 过滤后插入的元素本就非空，此收窄符合实际数据流 | 骨架补完 |
> | M3 | `common/src/packets/{gameOverPacket,inputPacket,joinedPacket,joinPacket,killPacket,updatePacket}.ts` (6 个新文件) | F2 packetStream 引用但缺失 | 创建 6 个**最小占位 stub** 类，每个含静态 `serialize(stream, data)` / `deserialize(stream)` 两个空体方法 + `type: PacketType.XXX` 字段；真实包字段在 E2-S2.4 / E7-S7.X 各 Story 中按 §13.C.4 包契约填充 | tank-io 自研 stub |
> | M4 | `server/src/game.ts` | grid.ts 调用 `this.game.warn(msg)` 但 Game 类无此方法 | 在 Game 类中添加 `warn(msg: string): void { console.warn(\`[Game ${this.id}] ${msg}\`); }`（替代 Suroi logger 的最小占位） | 骨架补完 |
>
> **不允许的 amend-2 内容**（防滑坡）：
> - ❌ 改 F7-F11 vendor 文件（这些是 amend-1 vendor 来源，仍受 §13.C.6.1 verbatim 约束）
> - ❌ 改 F1-F3 骨架（无报错就不动；本次 amend-2 仅修 F4 / 创建 packet stubs / 改 F5-game）
> - ❌ 引入新依赖（npm 包）
> - ❌ 在 packet stub 中提前实现完整序列化逻辑（保持 stub 性质，真实实现见后续 Story）
>
> **修复后 SHA-256 重算**：
> - F4-baseBullet.ts 落盘 SHA-256 会变化（原 `e87bc9d4f126bcf3` → 新值），需要更新 §13.C.6 「完整骨架代码索引」对应行的 SHA-256 列。其他文件 SHA-256 不变。
> - 新增的 6 个 packet stub 不进 §13.C.6 索引（它们是 tank-io 自研、非 Suroi 派生）；登记到 §13.C.7 的新增"M3 packet stub 清单"。
>
> **M3 packet stub 清单**（6 个新建文件）：
>
> | 文件 | PacketType ID | 方向 | 用途 |
> |---|---|---|---|
> | `common/src/packets/gameOverPacket.ts` | 1 | S→C | 战局结束 |
> | `common/src/packets/inputPacket.ts` | 2 | C→S | 客户端每帧输入 |
> | `common/src/packets/joinedPacket.ts` | 3 | S→C | 服务端确认进入房间 |
> | `common/src/packets/joinPacket.ts` | 4 | C→S | 客户端请求进入房间 |
> | `common/src/packets/killPacket.ts` | 5 | S→C | 击杀事件 |
> | `common/src/packets/updatePacket.ts` | 6 | S→C | 12Hz 快照下行 |
>
> **stub 统一模板**（每个文件遵循）：
>
> ```ts
> // File: common/src/packets/<name>Packet.ts (STUB)
> // 用途：F2 packetStream 引用的最小占位 stub，将由 E2-S2.4 / E7-S7.X 替换为真实实现
> // 替换时机：见 §13.C.4 包类型契约
>
> import { type TankIOByteStream } from "../utils/byteStream";
> import { PacketType } from "./packetStream";
>
> export interface XxxPacketData {
>     readonly type: PacketType.Xxx;
>     // 真实字段见 §13.C.4 + 各 Story
> }
>
> export const XxxPacket = {
>     serialize(_stream: TankIOByteStream, _data: XxxPacketData): void {
>         // STUB: 真实实现见 ... Story
>     },
>     deserialize(_stream: TankIOByteStream): XxxPacketData {
>         // STUB: 真实实现见 ... Story
>         return { type: PacketType.Xxx };
>     }
> };
> ```
>
> > **注**：F2 packetStream 的 `Packets` 注册表使用 `Packets[type].serialize(stream, data)` 调用约定，所以 stub 用对象字面量 + 静态方法（不需要 class 语法）即可满足。
>
> **失效条件 / 后续 amend 触发器**：
> - 若 §13.C.4 包契约后续扩展（如新增 Pickup / Spectate / Map 包）→ 在 amend-2 已建立的"自研 stub"框架下追加同样模式的 stub，无需新立 amend-N。
> - 若 BulletDefinition 接口需求扩展（如增加 trail/sound 字段）→ 在 F4 本地定义中追加字段，仍属 amend-2 范畴，不需新立 amend-N。
> - 若发现还有更多 F1-F5 骨架预存在缺口 → 立 ADR-011-amend-3，独立 patch。
>
> **验收**（doc-reviewer 关注点）：
> - [ ] F4-baseBullet.ts 骨架与 common/src/utils/baseBullet.ts 落盘版本 SHA-256 一致。
> - [ ] §13.C.6 索引表中 F4 行的 SHA-256 已更新为新值。
> - [ ] common/src/packets/ 下含 7 个文件（packetStream + 6 个 packet stub）。
> - [ ] 6 个 packet stub 文件均含 `serialize` / `deserialize` 两个方法且方法体为 stub。
> - [ ] server/src/game.ts 含 `warn(msg: string): void` 方法实现。
> - [ ] `pnpm -F @tank-io/common typecheck` 0 退出。
> - [ ] `pnpm -F @tank-io/server typecheck` 0 退出。
> - [ ] §13.C.7 amend-2 修复清单 M1-M4 + M3 stub 清单完整且与代码实现一致。
> - [ ] amend-2 不引入对 §13.C.6.1 vendor 来源映射表的任何修改。

#### C.7.1 M3 stub 升级路线图（E2-S2.4 首批：JoinPacket / JoinedPacket）

> **背景**：行 1551-1554 amend-2 失效条件之一 — "若 §13.C.4 包契约后续扩展 → 在 amend-2 已建立的'自研 stub'框架下追加同样模式的 stub，无需新立 amend-N"。E2-S2.4 是这条规则的首次触发：将 §13.C.7 M3 stub 清单中 **JoinPacket / JoinedPacket** 升级为真实实现。本节为后续 stub→real 升级的范式。

**升级范围**（E2-S2.4 内）：

| stub 文件 | 升级方向 | 字段契约来源 |
|---|---|---|
| `common/src/packets/joinPacket.ts` | 真实实现 `{ type, token: string }` + serialize/deserialize | §4.7.1 JoinPacket |
| `common/src/packets/joinedPacket.ts` | 真实实现 `{ type, playerId: u16, tick: u32 }` + serialize/deserialize | §4.7.1 JoinedPacket |

**升级方式约束**：
- 替换 stub 内的 `serialize` / `deserialize` 函数体（保持对象字面量结构，不引入 class）
- 替换 `XxxPacketData` 接口字段（保留 `readonly type: PacketType.Xxx` 不动）
- 调用 byteStream API（F2 vendor 实际签名：`writeString` / `readString` / `writeUint16` / `readUint16` / `writeUint32` / `readUint32`）
- 不动 F2 packetStream.ts 的 enum / Packets 数组
- 不动其他 4 个 stub（GameOver / Input / Kill / Update）— 仍 stub 状态

**M3 stub 清单状态更新**（行 1681-1686 表格状态字段变化）：

| 文件 | PacketType ID | 方向 | 升级 Story | 状态 |
|---|---|---|---|---|
| `common/src/packets/gameOverPacket.ts` | 1 | S→C | E8 | stub |
| `common/src/packets/inputPacket.ts` | 2 | C→S | E4-S4.1 / E6 | stub |
| `common/src/packets/joinedPacket.ts` | 3 | S→C | **E2-S2.4** | **real（仅 playerId/tick 最小契约）** |
| `common/src/packets/joinPacket.ts` | 4 | C→S | **E2-S2.4** | **real（token）** |
| `common/src/packets/killPacket.ts` | 5 | S→C | E7 | stub |
| `common/src/packets/updatePacket.ts` | 6 | S→C | E5-S5.7 / E6 | stub |

**不在 §13.C.7.1 范围**（防滑坡）：
- ❌ 升级其他 4 个 stub（GameOver / Input / Kill / Update）— 仍由 E4/E5/E7/E8 各 Story 触发
- ❌ 改动 F2 packetStream.ts enum / Packets 数组
- ❌ 在 JoinPacket 内塞额外字段（playerName / skinId / etc.）— 见 §4.7.1 "JoinPacket 不含..."

**验收**（doc-reviewer 关注点）：
- [ ] joinPacket.ts 不再是 stub（serialize/deserialize 内有实际 byteStream 调用）
- [ ] joinedPacket.ts 不再是 stub（serialize/deserialize 内有实际 byteStream 调用）
- [ ] F2 packetStream.ts 文件 SHA-256 未变（vendor verbatim）
- [ ] 其他 4 个 stub 文件 SHA-256 未变
- [ ] §4.7 PacketType 表格 + §4.7.1 字段契约 + 本节 stub 状态表三处一致

### C.8 ADR-011-amend-3：vendor lint/format 例外（ESLint + Prettier 静默豁免）

> **背景**：§13.C.7 amend-2 代码落地后，`pnpm -r typecheck` + `pnpm -r build` 全部 0 退出，但 `pnpm lint` 与 `pnpm format:check` 报错 25 + 12 条，分布如下：
>
> | 来源类别 | 文件清单 | ESLint 错误 | Prettier 不通过 | 关联 ADR |
> |---|---|---|---|---|
> | F1 vendor (byteStream) | `common/src/utils/byteStream.ts` | 3 | ✗ | §13.C.6 |
> | F2 skeleton (packetStream) | `common/src/packets/packetStream.ts` | 2 (any) | ✗ | §13.C.6 |
> | F4 vendor (baseBullet) | `common/src/utils/baseBullet.ts` | 2 | ✗ | §13.C.6 + amend-2 |
> | F5 skeleton (game.ts) | `server/src/game.ts` | 7 | ✗ | §13.C.6 + amend-2 |
> | F7 vendor (vector) | `common/src/utils/vector.ts` | 0 | ✗ | §13.C.6.1 amend-1 |
> | F8 vendor (math) | `common/src/utils/math.ts` | 0 | ✗ | §13.C.6.1 amend-1 |
> | F9 vendor (hitbox) | `common/src/utils/hitbox.ts` | 1 (@ts-expect-error) | ✗ | §13.C.6.1 amend-1 |
> | F10 vendor (misc) | `common/src/utils/misc.ts` | 9 (any + 表达式) | ✗ | §13.C.6.1 amend-1 |
> | F11 vendor (random) | `common/src/utils/random.ts` | 1 | ✗ | §13.C.6.1 amend-1 |
>
> 上述报错绝大多数是 **Suroi 上游既有风格**（多用 `any` 协助序列化泛型；保留 `@ts-expect-error` 在 hitbox 不可避免的位置）。修复任一条都将违反以下三条已立项约束：
>
> 1. **§13.C.6 防滑坡**："不允许在粘贴阶段做任何'顺手优化'"
> 2. **§13.C.6.1 amend-1 防滑坡**："❌ '顺手'整理 import 顺序、格式化、重命名"
> 3. **§13.C.7 amend-2 防滑坡**："❌ 改 F7-F11 vendor 文件"
>
> 同时 AGENTS.md §5 要求 `pnpm lint` + `pnpm format:check` 0 退出作为任务完成判定。**两条约束自 amend-1 立项起即冲突**，因报错被早期 TS2307 雪崩屏蔽未及时显现，amend-3 是补登记。
>
> **决策**：在 `eslint.config.js` 的 `ignores` 段与 `.prettierignore` 文件中显式登记 vendor 路径白名单，作为静默豁免；不修改任何 vendor / skeleton 代码内容。
>
> **amend-3 与 amend-1/amend-2 的关键差异**：
>
> | Amend | 范畴 | 输出 |
> |---|---|---|
> | amend-1 | 扩 vendor 边界（F7-F11 入库） | §C.6.1 来源映射 + §C.6.3/4 配置 |
> | amend-2 | 修复已入库骨架自身缺口（F4 + 6 stub + Game.warn） | §C.7 修复清单 |
> | **amend-3** | **质量门豁免**（不改代码、改 lint/format 配置） | **§C.8 豁免清单 + 配置 patch** |
>
> **豁免清单**（ESLint `ignores` 数组 + `.prettierignore` 同步增补）：
>
> ```
> common/src/utils/baseBullet.ts      (F4   Suroi 派生，ADR-011 §13.C.6)
> common/src/utils/byteStream.ts      (F1   Suroi 派生，ADR-011 §13.C.6)
> common/src/utils/hitbox.ts          (F9   Suroi vendor，amend-1 §13.C.6.1)
> common/src/utils/math.ts            (F8   Suroi vendor，amend-1 §13.C.6.1)
> common/src/utils/misc.ts            (F10  Suroi vendor，amend-1 §13.C.6.1)
> common/src/utils/random.ts          (F11  Suroi vendor，amend-1 §13.C.6.1)
> common/src/utils/vector.ts          (F7   Suroi vendor，amend-1 §13.C.6.1)
> common/src/packets/packetStream.ts  (F2   Suroi 派生，ADR-011 §13.C.6)
> server/src/utils/grid.ts            (F3   Suroi 派生，ADR-011 §13.C.6)
> server/src/game.ts                  (F5   Suroi 派生，ADR-011 §13.C.6)
> ```
>
> **不在豁免清单的 Suroi 派生文件**：
> - `server/src/objects/{gameObject,player,bullet}.ts`（F5-stub-*）—— tank-io 自研 stub，非 Suroi 派生，**不豁免**；其代码自始至终遵守项目 lint/format 规范。
>
> **F3 grid.ts 复核更正（amend-3 内嵌修订）**：初版 §13.C.8 误判 F3 `prettier check 通过`；实测 prettier --check 输出包含 `server/src/utils/grid.ts`（与 F1/F4/F7-F11 同列）。F3 同属 Suroi 派生（§13.C.6 索引行登记），适用 §13.C.6 防滑坡。**修正：F3 加入豁免清单，豁免文件数 9 → 10。** ESLint ignores 与 .prettierignore 同步追加 `server/src/utils/grid.ts`。复核于 §13.C.8 落地代码 patch 阶段发现并即时修正。
>
> **不在豁免清单但 prettier 不通过的非-vendor 文件**：
> - `server/src/auth/jwt.ts` + `server/src/auth/routes.ts` —— 历史代码（非 vendor、非本次 E1-S5 改动），prettier 风格问题。**应在 E1-S5 commit 中一并 `prettier --write` 修复**（不属 amend-3 范畴，属常规风格修复）。
>
> **配置变更点**：
>
> 1. `/Users/happyelements/ai-games/ai-tank/eslint.config.js` 第 7-17 行的 `ignores` 数组追加 10 条 vendor 路径（含 F3 复核更正）。
> 2. `/Users/happyelements/ai-games/ai-tank/.prettierignore` 追加同样 10 条 vendor 路径 + 节标题注释。
>
> **不允许的 amend-3 内容**（防滑坡）：
> - ❌ 删除 vendor 文件中的 `any` / `@ts-expect-error`（这是 Suroi 上游既有，verbatim 必须保留）
> - ❌ `eslint --fix` 或 `prettier --write` 应用到 vendor 文件
> - ❌ 把豁免扩大到非-vendor 项目自研代码（auth/grid/objects/utils/client 等）
> - ❌ 把 ESLint `no-explicit-any` 改为 `warn` / `off` 全局（应该用 ignores 局部豁免，保持非 vendor 代码严格）
> - ❌ 引入新依赖
>
> **质量影响评估**：
> - 豁免 vendor 后，**项目自研代码的 ESLint + Prettier 仍 100% 强制**（auth/grid/objects/utils 等 tank-io 自研路径 unchanged）。
> - 豁免文件仍受 TypeScript strict 检查（typecheck 仍 0 退出，amend-1 §13.C.6.4 已确保）。
> - 若 Suroi 主干 future 同步引入新 vendor 文件，**需在本节豁免清单追加路径**（amend-3 框架不变，不需立 amend-N）。
> - 若 vendor 文件因 amend 必要而需要修改（如 amend-2 修 F4 那样），仍走 ADR-011-amend-N 流程；amend-3 只豁免静态检查，不豁免文档登记义务。
>
> **失效条件 / 后续 amend 触发器**：
> - 若 Suroi 上游接受我们的 PR 修复其 `any` 用法 → 同步上游 + 从 amend-3 豁免清单移除对应文件 + 重跑 lint 验收。
> - 若决定走「fork Suroi + 全面 lint 化」路线（重大架构变更）→ 立 ADR-011-amend-N 撤销 amend-3。
> - 若 ESLint / Prettier 规则集本身变化（如升级 eslint v9、改 rule set）→ 重新评估豁免范围。
>
> **验收**（doc-reviewer 关注点）：
> - [ ] `eslint.config.js` `ignores` 数组含 10 条 vendor 路径（精确匹配文件，非 glob 扩大；F3 复核更正后纳入）。
> - [ ] `.prettierignore` 追加同样 10 条 vendor 路径。
> - [ ] vendor 文件本身**未被修改**（git diff 仅显示 eslint.config.js 与 .prettierignore 的增补）。
> - [ ] `pnpm lint` 0 退出。
> - [ ] `pnpm format:check` 0 退出。
> - [ ] 非 vendor 文件（grid.ts、auth/*、objects/*、客户端等）仍参与 lint + format 检查（豁免不扩大）。
> - [ ] amend-3 §13.C.8 节登记完整且与配置 patch 一致。
> - [ ] amend-3 不修改 §13.C.6.1 vendor 来源映射表，不修改 §13.C.7 amend-2 清单。

### D. 地图蓝图与 UI 草图（C 任务交付物）

> 锁定决策见 §2.5 表 DC6.1–DC6.6；本节是其视觉/空间表达。

#### D.1 房间地图布局（80×80 格 ASCII 蓝图）

地图采用**对称的中央争夺区 + 8 个出生点 + 8 个掩体簇**布局，1 格 = 32px，整图 80×80 格 = 2560×2560 px。

```
        N
   ┌───────────────────────────────────────┐
   │  S1  ····  ████  ····  G  ····  S2    │   ← 顶边（北）
   │  ··  ◊◊◊·  ····  ····  ··  ████  ··   │
   │  ··  ····  ····  ████  ··  ····  ··   │
   │  ··  ◊◊◊·  ████  ····  ··  ◊◊◊◊  ··   │
   │  S8  ····  ····  ····  ··  ····  S3   │   ← 西/东中点
W  │  ··  ····  ##############  ····  ··   │  E
   │  ··  ████  ##  ◊  K  ◊  ##  ████  ··  │   ← 中央 12×12 争夺区
   │  ··  ····  ##  ◊  ●  ◊  ##  ····  ··  │     K=空投落点·●=雕像
   │  ··  ◊◊◊◊  ##  ◊◊◊◊◊◊◊  ##  ◊◊◊·  ··  │     ##=石墙·◊=草丛
   │  ··  ····  ##############  ····  ··   │
   │  S7  ····  ····  ··  ····  ····  S4   │
   │  ··  ◊◊◊·  ····  ··  ████  ◊◊◊◊  ··   │
   │  ··  ····  ████  ··  ····  ····  ··   │
   │  ··  ████  ····  ··  ····  ████  ··   │
   │  S6  ····  ····  G  ····  ····  S5    │   ← 底边（南）
   └───────────────────────────────────────┘
        S
图例：
  S1–S8 = 8 个固定出生点（DC6.3）            ████ = 树木簇（不可通行+阻挡子弹）
  ◊◊◊◊  = 草丛（可通行+隐身 DC6.1）          ##   = 石墙（不可通行+阻挡子弹）
  G     = 边缘宝箱点（弹药刷新候选）          ●    = 中央雕像（高价值视觉锚）
  K     = 空投默认落点（偏中央 DC4.2）        ··   = 草地（可通行）
  外框 ─│┌┐└┘ = 围墙（不可破坏，地图边界）
```

**关键空间属性**：
- **出生点距中央距离**：S1–S8 距 K 点欧氏距离均 ≥ 25 格，避免开局秒遇敌（DC6.3）。
- **掩体簇分布**：8 个掩体簇（4 树木 + 4 草丛 + 4 混合）均匀环绕中央，提供绕后/侧翼路径。
- **中央争夺区**：12×12 格的石墙环（4 个开口朝四方），内含中央雕像和空投落点；进入争夺区暴露在 ≥4 个方向的火力下（高风险高回报，对应 §2.1 美学目标 #2"空投紧张"）。
- **草丛带**：8 处草丛簇分布在出生点与争夺区之间的过渡带，鼓励"潜行 → 偷袭"玩法（DC6.1）。
- **不含水域**（DC6.2）：MVP 简化，所有可通行区域 = 草地；草丛可通行但隐身。

**坐标系**（与 Suroi 一致）：原点 (0,0) 在左上角，x 向右，y 向下；θ=0 指向上方（-y），θ=π/2 指向右方（+x）。

#### D.2 升级菜单 UI 草图（DC6.4 / DC6.5）

升级时弹出 3 选 1 浮层；自机输入冻结但世界继续运行；5 秒未选自动随机选 1 张。

```
普通等级（L1–L4）的 3 选 1 弹窗：
┌──────────────────────────────────────────────────┐
│                                                  │
│           ⚙ LEVEL UP ⚙   (Lv 1 → Lv 2)           │
│                                                  │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  │
│  │            │  │            │  │            │  │
│  │   🔧       │  │   ⚡       │  │   🎯       │  │
│  │            │  │            │  │            │  │
│  │  快速装填  │  │  锐眼瞄准  │  │  穿甲弹头  │  │
│  │            │  │            │  │            │  │
│  │ 装填时间   │  │  炮塔旋转  │  │  子弹伤害  │  │
│  │   -20%     │  │  速度 +30% │  │   +25%     │  │
│  │            │  │            │  │            │  │
│  │  [按 1]    │  │   [按 2]   │  │   [按 3]   │  │
│  └────────────┘  └────────────┘  └────────────┘  │
│                                                  │
│              ⏱ 自动选择倒计时: 4s                │
│                                                  │
└──────────────────────────────────────────────────┘
       ↑                ↑                ↑
      普通卡          普通卡           普通卡
   （灰白边框）    （灰白边框）     （灰白边框）

终极等级（L5）的金色卡片：
┌──────────────────────────────────────────────────┐
│                                                  │
│       ★ ULTIMATE UNLOCK ★   (Lv 4 → Lv 5)        │
│                                                  │
│  ┌╔══════════╗┐  ┌╔══════════╗┐  ┌╔══════════╗┐  │
│  ║            ║  ║            ║  ║            ║  │
│  ║   ✦✦✦      ║  ║   ✦✦✦      ║  ║   ✦✦✦      ║  │
│  ║            ║  ║            ║  ║            ║  │
│  ║  雷霆双管  ║  ║  钢铁壁垒  ║  ║  幻影突击  ║  │
│  ║            ║  ║            ║  ║            ║  │
│  ║  弹夹翻倍  ║  ║  常驻 30%  ║  ║  开火不再  ║  │
│  ║  装填减半  ║  ║  伤害减免  ║  ║  定身车体  ║  │
│  ║            ║  ║            ║  ║            ║  │
│  ║  [按 1]    ║  ║  [按 2]    ║  ║  [按 3]    ║  │
│  ╚════════════╝  ╚════════════╝  ╚════════════╝  │
│   ↑ 金色边框 + 粒子光效（粒子从边框向外飘出）    │
│                                                  │
│              ⏱ 自动选择倒计时: 4s                │
│                                                  │
└──────────────────────────────────────────────────┘
```

**视觉规范**：
- **普通卡**：边框 #808080（中灰），背景 rgba(20,20,30,0.85)，icon 单色描边图形（避免位图美术资源 §5）
- **终极卡**：边框 #FFD700（金）+ 4 像素发光，背景 rgba(40,30,10,0.9)，**粒子光效**（PixiJS Graphics 画 8–12 个金色光点从边框向外径向漂出，1.5s 循环，与 §5 纯代码绘制约束一致）
- **倒计时**：底部第二行白色文字，剩余 ≤ 1s 时变红色脉冲
- **冻结提示**（其他玩家视角）：升级中玩家头顶替换 HP 条为文字 "升级中..." 1.5 倍 alpha 闪烁（每 0.5s 闪一次），持续到选择完成或 5s 自动选

#### D.3 HUD 头顶显示规范（DC6.6）

```
自机视角自身头顶（上方对应炮塔朝向）：
        ▲ (炮塔朝向)
       ┌──────┐
       │ Lv 3 │       ← 等级数字（白色 12pt）
       └──────┘
       ███░░░          ← HP 条（80×6 px，绿→黄→红渐变）
       ◐               ← 装填进度环（圆环填充，自机独占 DC6.6）

自机视角他人头顶：
       ┌──────┐
       │ Lv 4 │       ← 等级数字
       └──────┘
       █████░          ← HP 条
       （无装填环 — 不暴露读条信息）

被击杀玩家头顶（持续 2s）：
       ┌──────┐
       │░Lv 3░│       ← 红色高亮边框（脉冲）
       └──────┘
       （HP 条已隐藏 — 玩家已死）
```

**渲染层级**（Pixi container 自下而上）：
1. 地面层：草地、草丛、空投落点指示
2. 物体层：石墙、树木、围墙
3. 实体层：坦克车体、坦克炮塔
4. 弹道层：子弹、爆炸特效
5. HUD 层：HP 条、等级、装填环、名牌、击杀红框、升级"升级中..."文字
6. 顶层 UI：升级菜单浮层、击杀提示、小地图、计分板

#### D.4 待 v1.1 扩展项（明确不在 MVP）

- 水域 / 河流 / 桥 → DC6.2 标记
- 可破坏掩体（树/石被子弹打几次后摧毁）
- 动态光照 / 昼夜循环
- 装备槽 / 多种坦克车型选择
- 队伍模式（Duo / Squad）

### E. 术语表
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

**文档版本**：v1.7 · MVP 立项稿（v1.6 + E2-S2.4 JWT 鉴权代码落地配套 — §4.7.1 byteStream API 名校正 + §4.4.2 AuthState 补 playerId）
**下一步**：W1 Day 1 开工 — E1-S1.1 monorepo 初始化（pnpm workspaces，Node v22 LTS）

---

## v1.5 Changelog（针对 Momus v1.4 REJECT）

| Momus REJECT 项 | v1.5 修复动作 | 落地证据 |
|---|---|---|
| **#1** F5-game.ts import `./objects/{player,bullet,gameObject}` 但 E1-S5 无 stub 落地步骤 | (a) 新增 3 个 stub 骨架文件落盘；(b) §13.C.6 cp 命令清单插入"Day 3 上午先 cp 三 stub，再 cp F5"严格时序；(c) §13.C.6 SHA-256 表追加 3 行；(d) 标注三 stub 的"真实实现替换路线图"（指向 E5-S5.4 / E2-S2.4+E7-S7.x / E7-S7.3+S7.4） | `.sisyphus/plans/skeletons/F5-stub-{gameObject,player,bullet}.ts` (SHA-256: `f09647801cd34216` / `8344c30585034b3f` / `4e45d126a2db4a18`) |
| **#2** E3/E6/E8 QA 场景（S3.1/S6.3/S8.8）依赖 Playwright，但 E1 工具链未含其配置 | (a) 新增 `F6-playwright.config.ts`（含 `webServer` 双端启动）+ `F6-smoke.spec.ts`（含 2 个可立即跑的冒烟用例 + 1 个 skip 的双 tab 模板）；(b) §9 E1 增加 **E1-S1.5 playwright-bootstrap** Story；(c) §9 E1 增加 **E1-S1.6 一键启动脚本** Story（`webServer` 依赖）；(d) §9.5 QA 表追加 S1.5 / S1.6 验证步骤；(e) §13.C.6 增加 W1 Day 5 cp 命令 + `pnpm add -D -w @playwright/test` + `pnpm exec playwright install chromium` | `.sisyphus/plans/skeletons/F6-playwright.config.ts` (SHA-256: `2fb2f98480cdbf10`) · `.sisyphus/plans/skeletons/F6-smoke.spec.ts` (SHA-256: `fb2f0bcaaeab07a8`) |

**v1.5 不动项**（保持 v1.4 已通过决策）：§2.5 16 条 DC、§13.B 11 条 ADR、Suroi commit `afe53e6e7044953112dcfeb8d7b78c0b7f074829` 钉版、5 个 Suroi 派生骨架（F1–F5）原文不动。

---

## v1.6 Changelog（W1 开工前的版本对齐）

| 变更项 | v1.6 修订动作 | 落地位置 |
|---|---|---|
| **运行时升级**：Node v20 LTS → **v22 LTS** | 2026 年 v22 已是 active LTS（v20 进入 maintenance）；CI 与本地 engines 同步升级 | §3.1 表 "服务端运行时" 行 + §3.3 版本锁定块（追加 `node@22.x`） |
| **包管理器显式锁定**：`pnpm@11.x` | 立项时 §3.1 仅说 "pnpm workspaces"，未锁主版本；W1 实现需 `packageManager` 字段固定 minor（CI 由 corepack/setup-node 一致激活）；2026-05 实测 `npm i -g pnpm@latest` = 11.0.9 | §3.3 版本锁定块（追加 `pnpm@11.x`） |
| **Playwright 显式锁定**：`@playwright/test@1.x` | F6 已落 Playwright 配置，但 §3.3 未列；与 §13.C.6 安装命令对齐 | §3.3 版本锁定块（追加 `@playwright/test@1.x`） |
| **下一步指引** | "v1.6 下一步" 改为 W1 Day 1 实操；移除 Momus v1.5 复审待办（v1.5 已 OKAY） | §13 末尾 |

**v1.6 不动项**（保持 v1.5 决策）：§2.5 DC、§13.B 11 ADR（含 ADR-002 30Hz/12Hz、ADR-007 二进制协议、ADR-011 Suroi 派生）、§13.C.6 cp 时序、F1–F6 全部 10 个骨架文件原文不动（仅版本字符串升级，骨架代码本身无 Node API 变更需求）。

**ADR 变更标注**：本次 v1.6 不涉及 ADR-002 ~ ADR-011 任何决策反转；仅是 §3.3 依赖锁定的版本对齐，按 §11.4 文档规范，单点修订无需新增 ADR 条目，但需在本 Changelog 留痕。

---

## v1.7 Changelog（E2-S2.4 JWT 鉴权代码落地配套）

| 变更项 | v1.7 修订动作 | 落地位置 |
|---|---|---|
| **§4.7.1 byteStream API 名修订** | 原稿 `writeASCIIString` / `readASCIIString` 与 vendor 实际签名不符；F2 packetStream byteStream 实际签名为 `writeString` / `readString`（u16 length-prefixed UTF-8，理论 65535 字节，业务上限 4096 字节由读取后业务校验） | §4.7.1 JoinPacket 字段表行 + §13.C.7.1 升级方式约束行 |
| **§4.4.2 AuthState 接口补 `playerId` 字段** | 原稿 AuthState 4 字段（status/uid/username/authDeadlineMs），代码层需在 AUTHED 时持有 `playerId` 以构造 §4.7.1 JoinedPacket.playerId；时序图 line 642 已隐含使用，接口定义补齐 | §4.4.2 `interface AuthState` + `res.upgrade<AuthState>(...)` 示例字面量 |

**v1.7 不动项**（保持 v1.6 决策）：§2.5 DC、§13.B 11 ADR（含 ADR-012 决策 C 不变）、§13.C.6 cp 时序、F1-F11 全部 vendor 文件原文不动、§9.5 E2-S2.4 验收标准 4 场景不变。

**E2-S2.4 代码层落地附记**（非文档变更，仅本 Changelog 留痕）：

- **Node 版本**：代码层验收脚本（`server/scripts/verify-e2-s2.4-jwt-auth.ts`）需在 Node v22 LTS 下执行；uWebSockets.js@20.51 预编译 binary 仅支持 Node 18/20/22/23，与项目 §3.3 锁定的 Node v22 区间一致；Node v25（NODE_MODULE_VERSION 141）无 binary。
- **async-cork 异常修复**：代码 `server/src/ws/server.ts` 的 `safeEnd` 在 message 异步回调（`await verifyToken` 之后）调用 `ws.cork(() => ws.end(code, reason))` 会导致 close 帧未正确刷出（client readyState=CLOSING 永挂；对应 uWS upstream issue #1108 / #1063）。解法：异步路径下直接 `ws.end(code, reason)` 不要 cork（message handler 已被 uWS 自动 cork；end 单帧写入不需要二次 cork）。该修复仅在代码内通过 docs-first 锚定注释保留 4 行（security-critical 必要注释）。
- **5 验收门全 0 退出**：typecheck / build / eslint / prettier / `pnpm --filter @tank-io/server test`（4 场景：valid / forged / expired / missing 全部 PASS）。
- **新增 npm script**：`server/package.json` 的 `test` 替换为 `tsx scripts/verify-e2-s2.4-jwt-auth.ts`；同时暴露 `verify:e2-s2.4` 别名。

**ADR 变更标注**：本次 v1.7 不涉及 ADR-002 ~ ADR-012 任何决策反转；仅是 §4.4.2 接口字段补齐 + §4.7.1 API 名校正，按 §11.4 文档规范，单点修订无需新增 ADR 条目，但需在本 Changelog 留痕。

# 坦克大乱斗项目进度看板

> 由 `board-keeper` 维护。当前快照：2026-12-05。独立操作与三段装填新版已快进推送 `master` 至 `71367cf`，对应 Pages 发布成功，ECS 已切换同版前后端并通过公网协议与双网页联机验收；Android `1.0.3` / versionCode `4` 已公开发布，README 与二维码已更新且独立解码通过。发布验收已完成，双站全部 6 项 JS / CSS / 音频及公开 APK / SHA 清单均与本地产物逐字节一致，最终文档总审通过，记录随本提交完成；末次文档推送触发的 Pages 工作流将另行跟进，不预报成功。无新增玩法提示词，未做 Android 真机 / AVD 原生运行。

## 当前里程碑

独立操作与三段装填新版发布：`master` 已快进并推送 `71367cf646d53518ed81d39657bbd1744912c411`，[Pages 运行 47495917060](https://github.com/jwk000/ai-tank/actions/runs/47495917060) 成功。ECS 已在空闲时原子切换至 `/opt/ai-tank/releases/20261205-controls-reload-c44c324`，服务 active、health online，旧目录 `/opt/ai-tank/releases/20261204-combat-dash-545823f` 保留回滚。公网脚本验证 ECS / Pages 双 Origin、独立移动瞄准、50 米射程、三发独立 3 秒冷却、第四发拒绝、恢复、冲刺和房间清理成功；CUA 两网页共同开局通过、error / warn 为空，844×390 横屏核对冲刺单按钮与三段环，本发布阶段未重新验证 640 尺寸。Android [1.0.3 正式 Release](https://github.com/jwk000/ai-tank/releases/tag/android-v1.0.3) 已公开，target `71367cf`，APK 1,539,093 字节、SHA256 `168841c28a70e26d52919e438bbdf6da78ffac6f1c878cb38ea942806882f3e3`，已上传 `SHA256SUMS`；README / 二维码已更新且独立解码通过。Pages / ECS 各全部 6 项 JS / CSS / 音频资源与本地逐字节一致，公开 APK 和 SHA 清单回下载与本地产物逐字节一致；最终复核 ECS current 不变、ai-tank / nginx 均 active、health online、2567 无已建立测试连接。1.0.3 为 Latest，1.0.0 / 1.0.1 / 1.0.2 全部保留。发布验收已完成，`doc-reviewer` 已独立核对发布证据与入口，最终看板和归档总审通过，随本提交完成；末次文档推送触发的 Pages 工作流由主 Agent 跟进，不提前声明成功。未做 Android 原生运行，无新增玩法提示词；设计 `a4c55d7`、构建代码 `c44c324`。见 [发布方案](controls-reload-release.md) 与 [发布归档](progress-history/2026-12-05-controls-reload-release.md)。

独立移动瞄准与三段装填：WASD 移动、方向键独立瞄准可同时操作；手机左半屏移动、右半屏瞄准，去掉开火按钮，右摇杆圆外松手发射一发、圆内松手取消，保留冲刺按钮。普通炮弹射程 50 米，初始 3 发、每个弹位独立 3 秒冷却，个人 HUD 与脚下装填环显示三段进度；手机冲刺按钮显示冷却进度与秒数，坦克冲刺圈已移除。设计 `8e5d245`、P56 补充 `4905493`、AI 限距设计 `677da51` 均已审查并独立提交。此前 AI 旧 60 米间距问题已按最大间距不超过射程 85%、最小间距不超过最大间距 80% 修复；当前全量 128/128、严格构建、5 份 Markdown 与差异检查通过，独立 45 项专项、末次测试补丁及最终代码审查通过。真实 Chrome 在 844×390 与 640×360 目视通过触控无开火按钮、冲刺按钮 10 秒及遮罩、三段内环且无冲刺外圈，error / warn 日志为空；真实 UI 自动检查包含并行按键与三段数字断言。12 个种子的完整对局均在 39～78 秒结束，缩圈拥挤场景保留原严格阈值并通过。代码已独立提交 `1df3019`，实现任务已完成，最终看板与归档经审查后独立提交 `6ec42e1`；P54～P56 三条原文与来源完整；未做真机多指实测、APK 打包、推送或部署。见 [本轮设计](controls-reload.md)、[设计阶段归档](progress-history/2026-12-05-controls-reload-design.md) 与 [实现验收归档](progress-history/2026-12-05-controls-reload-validation.md)。

Android 最终 `1.0.2` 发布：[正式 Release](https://github.com/jwk000/ai-tank/releases/tag/android-v1.0.2) 非草稿、非预发布，tag / 源码为 `15e82f1`。APK 大小 1,538,491 字节，SHA256 `d555a3dbedeb6df968d3fe72e8a8ddd9797ecac73c9dc5814ef4cfdc53fbba94`；公开回下载 APK 及 SHA 清单与本地 `cmp` 完全一致，GitHub digest 相符。最终 native 构建、lint、签名、与旧版证书一致、7 个 assets、versionCode 3、横屏与非 debug 检查通过；Chrome 模拟 APK 来源的离线单机、公网 WSS 建房补 AI / 开火 / 退出复验通过。120 项测试与三尺寸浮动控制、紧凑对称按钮、状态面板三角切换均通过。README 和本地 PNG 已切换 `1.0.2`，独立二维码解码一致，发布文档审查通过；总发布任务已完成，待本记录落盘后由主 Agent 普通快进本地 `master` 并推送，保留开发分支、不删除其他分支，不预报 Pages 成功。详见 [发布归档最终追加](progress-history/2026-12-04-android-release.md#最终-102-正式发布)。

状态面板方向三角形：用户 P53 要求面板右上角用朝屏幕边缘的小三角形，收起后改朝屏幕内，不再显示文字按钮。原文与消息 ID 已核对；设计为展开朝右、收起朝左，视觉约 12×12、点击区 24×24 CSS 像素，倒计时右侧预留空间，保留原滑动和状态逻辑。设计已提交 `fe5a29e`，实现通过 120 项测试、构建、三尺寸与普通网页的图标 / 点击区 / 方向 / 位置 / 数字间距和原交互回归，截图目视及最终代码审查通过，已提交 `15e82f1`；`1.0.2` 最终原生构建与 lint 已通过，versionCode 3 版本已正式发布，见上方最终记录。见 [面板设计](battle-hud.md#屏幕边缘收起与查看) 与 [三角按钮设计归档](progress-history/2026-12-04-android-triangle-design.md)。

紧凑对称右下按钮：用户 P52 要求“扇形布局紧凑一些，靠近右下角对称摆放”，来源 S15 已核对。设计将按钮区缩为 144×100 CSS 像素，三个圆统一 56 CSS 像素，准星上方居中、冲刺和开火下方左右对称，距右侧 / 底部各 12 CSS 像素或安全区较大值；版本递增为 `1.0.2` / versionCode `3`，保留已发布两版。设计已提交 `42619d3`；实现通过 120 项测试、构建、三尺寸等径 / 对称 / 边距等精确布局断言及截图目视与代码审查，独立提交 `fe6038b`，实现已完成；总发布任务已完成，README 与二维码已切换正式 `1.0.2`，随最终记录落盘推送生效。见 [Android 方案](android-apk.md) 与 [设计归档](progress-history/2026-12-04-android-symmetric-controls-design.md)。

Android `1.0.1` 阶段发布：[1.0.1 Release](https://github.com/jwk000/ai-tank/releases/tag/android-v1.0.1) 已正式发布，非草稿、非预发布，tag `de983ed` 包含源码 `3d2ea8f`。APK 为 1,538,417 字节，SHA256 `00d2174434da204ab6b71839948877094fe86496869b833a8690d969ac61fbb6`；公开下载 APK 与 SHA 清单均与本地产物 `cmp` 一致，GitHub digest 相符。最终原生构建、lint、签名、manifest / assets，以及 Chrome 模拟本地来源的离线加载与公网 WSS 复验通过；120 项测试、三尺寸触控及收起交互检查通过。README 已更新 `1.0.1` 链接和本地 PNG，二维码独立解码一致，并修正旧分支与测试脚本数描述。P52 / P53 后续需求现已随 `1.0.2` 完成，README / 二维码已切换；`1.0.1` 保留为阶段发布，不替代上方最终交付结论。详见 [阶段发布归档](progress-history/2026-12-04-android-release.md)。

浮动摇杆与扇形按钮：用户新增 P51（来源 S15），要求非 UI 战场任意位置按下显示双圆摇杆，白色半透明内圆在黑色半透明外圆内滑动，右侧改圆形图标扇形按钮。设计已审查并独立提交 `39be4c1`。初版实现通过 120/120 测试、构建及三尺寸浮动摇杆、图标和既有状态栏浏览器检查，主 Agent 与审查 Agent 已目视 640 / 844 截图；审查发现 220 毫秒收起动画中仍可见 HUD 需继续过滤摇杆触点，已修复并新增断言，末次 120/120 测试、构建及三尺寸浏览器复验全部通过，最终代码审查通过，已独立提交 `3d2ea8f`；实现已完成。`1.0.1` 原生构建与 lint 及最终产物检查已通过，新版正式发布，结果见上方最终发布记录。此阶段提示词为 P48～P51 共四条，后续追加 P52。该阶段交付 `1.0.1` / versionCode `2`，沿用签名密钥，保留已发布 `1.0.0`。见 [触控设计](android-apk.md#横屏触控) 与 [设计归档](progress-history/2026-12-04-android-floating-controls-design.md)。

Android `1.0.0` 发布：[GitHub Release](https://github.com/jwk000/ai-tank/releases/tag/android-v1.0.0) 已正式发布且非草稿，tag 对应 `1d3267c`。APK 为 1,537,954 字节，SHA256 为 `3baf5587609dc6cb578d8da4b99a9243d5297d8ec2094e3c8e6ba53dc80cc81a`；主 Agent 公开下载 APK 与 SHA 清单，均与本地产物 `cmp` 一致。此为较早发布版本，当前 README 和二维码已切换至最终发布的 `1.0.2`，旧版下载继续保留。

战场状态面板收起：用户追加 P50（来源 S15），要求隐藏按钮将面板收回屏幕边缘，保留“查看”按钮并可从边缘滑出。主 Agent 已通过 `read_thread` 核对消息原文及 ID 并追加记录。设计新增约 220 毫秒滑动、44×44 按钮、当前会话状态保留、Q / 暂停等面板联动、键盘激活不误开火与 reduced-motion 支持，网页及 Android 均生效；设计已审查并独立提交 `e3a4e72`，实现已通过 119/119 测试、TypeScript / Vite 构建、三种 Android 尺寸与普通网页的隐藏 / 查看、ARIA、边界及按钮尺寸、Q 恢复、会话状态、连续切换、Space 不透传和 reduced-motion 检查；主 Agent 目视收起截图确认无重叠或溢出，代码审查通过并独立提交 `8f41951`；实现已完成，最终发布状态见上方 `1.0.2` 记录。见 [面板设计](battle-hud.md#屏幕边缘收起与查看) 和 [设计归档](progress-history/2026-12-04-android-hud-collapse-design.md)。

Android 与主线合并：在独立工作区将 Android 紧凑面板设计提交 `f9b41f0` 与本地 `master` 的 `90bb0b0` 合并，共同基线 `023bacd`。保留主线战场信息面板、分支整理和微信发布咨询记录，保留 Android 设计、实现及触控需求。首次合并在 640×360 验证发现 HUD 与触控重叠，已中止合并并先独立提交紧凑方案 `f9b41f0`，现恢复合并并按设计调整低高度 CSS；119 项测试、构建及三个横屏尺寸的至少 4 CSS 像素间距和六名排行完整显示断言均通过，`doc-reviewer` 目视新截图及最终代码文档审查通过；合并任务已完成并提交 `05ef578`，提交已包含在已发布的 Android tag 历史中；默认分支快进推送随最终发布记录完成。见 [本轮合并归档](progress-history/2026-12-04-android-merge.md)。

Android APK：用户要求打包并上传 GitHub Release，在 README 提供下载链接和二维码；追加确认触控操作及手机横屏。当前在独立工作区 `/Users/happyelements/ai-games/ai-tank-android`、分支 `codex/android-apk`、已发布基线 `023bacd` 上推进，避免纳入原目录并行任务的未提交修改。设计覆盖离线资源、现有公网联机、横屏多指触控、签名 release APK 和公开下载 / 二维码校验；方案已通过 `doc-reviewer` 审查及文档校验，独立提交 `702f8ff`。实现已通过 119/119 测试、TypeScript / Vite 构建、签名 release 构建、签名和 manifest / assets 校验，以及三个横屏尺寸的真实 Chrome 触控验收；Android lint 为 0 errors / 5 warnings。新版返回手势与 API 23 导航兼容已修复，最终原生 lint、构建与签名复验通过，代码独立提交 `f947bd0`；实现已完成，最终 `1.0.2` 发布和下载校验已完成，README 随本记录提交推送生效。当前无连接设备或配置好的 AVD，未做 Android 真机 / 模拟器运行验收，详见 [实现验收归档](progress-history/2026-12-04-android-validation.md)。新增玩法提示词 P48、P49，来源 S15，主 Agent 已通过 `read_thread` 核对原文、问题上下文、聊天和消息 ID；本次合并保留主线的 P47 / S14，并与 P48 / P49 / S15 一并维护。见 [Android 方案](android-apk.md) 与 [设计归档](progress-history/2026-12-04-android-design.md)。

微信小游戏发布咨询：已确认当前 TypeScript / Vite 网页客户端依赖 DOM 界面、键盘输入及浏览器音频，Canvas 2D 战斗核心可作为适配复用基础；现有联机采用公网 IP 的 WSS 地址并严格校验 Origin，微信官方网络文档要求使用 WSS 和已备案域名，不接受公网 IP 或 localhost，现有入口需要适配。建议先完成小游戏平台层、触控及界面设计，再做真机验证与账号材料审核。本轮仅咨询，尚未实施移植；主 Agent 已通过 urllib / curl 直接读取官方发布、IAA 资质与网络文档，网页抓取工具失败不影响本次官方资料核对。正式游戏名称、账号主体及当前和未来商业化计划仍待用户确定，实际材料以对应官方后台要求为准。咨询结论已通过 `doc-reviewer` 审查，两份 Markdown 校验及 `git diff --check` 通过；纯咨询未运行游戏代码测试，未推送。任务随本记录提交完成，详见 [本轮归档](progress-history/2026-12-04-wechat-release-guidance.md)。

右上角战场信息面板：设计已审查并独立提交 `6d3d069`，实现已通过代码审查、114/114 自动测试及类型检查和构建。真实 Chrome 在 1440 × 960、900 × 650、390 × 844、844 × 390 下验证面板边界及按钮间距、0.28 不透明度且无背景模糊、点击穿透、中心留白、全窗口画布、榜单分数不溢出和 Q 隐藏恢复，页面无异常；真实开战后补给递减、Q 暂停冻结及恢复递减检查通过，主 Agent 已目视核对桌面及窄屏截图。实现已通过最终审查并独立提交 `7efc96c`，验收文档已提交 `750cf6f`。本地 `master` 从 `023bacd` 快进至 `750cf6f`，祖先关系检查通过，本地 `codex/multiplayer-local` 已安全删除；Pages 工作区在确认干净后分离 HEAD 并保留 `023bacd`，其他工作区未改。本轮未推送或部署，合并及删除任务完成，最终分支归档随本记录提交。本轮玩法提示词仍只有 P47、来源 S14，无新增玩法提示词；用户追加的分支合并删除属于工程管理要求，本轮已完成本地合并至 `master` 及删除本地 `codex/multiplayer-local`。见 [面板设计](battle-hud.md)、[设计阶段归档](progress-history/2026-12-04-battle-hud-design.md) 、[实现验收归档](progress-history/2026-12-04-battle-hud-validation.md) 与 [本地合并归档](progress-history/2026-12-04-battle-hud-merge.md)。

战斗调整与冲刺发布：`545823f` 已推送 `codex/multiplayer-local`，master 已快进推送。ECS 新目录 `/opt/ai-tank/releases/20261204-combat-dash-545823f` 通过云端 114/114 测试、类型检查与构建；切换前复查旧链接未变、在线连接为 0，Nginx 配置通过，原子切链重启后双服务 active、健康 online，旧版保留。[Pages Actions 47277252054](https://github.com/jwk000/ai-tank/actions/runs/47277252054) 成功，双站普通首页引用 `index-C4KTBasg.js`，公网脚本 SHA256 与本地/ECS 构建一致。双 Origin 公网 WSS 同房开局、默认参数、非房主冲刺同步及房主开火装填通过，非法 Origin 返回 401。真实 Chrome 的 Pages 建房与 ECS 加入、双方 Shift 冲刺青环/速度线/车痕及 Pages 开火装填观察通过，双页 error/warn 为空。测试房已清理，两页返回首页并保留，最终无 2567 连接且服务 active。发布任务已通过最终文档审查、两份文档校验与差异检查，随本记录独立提交完成；末次文档推送将触发同代码 Pages 工作流，主 Agent 继续跟进且不预报成功；本次无新增玩法提示词，见 [发布归档](progress-history/2026-12-04-deploy-combat-dash.md)。

坦克冲刺：设计已审查并提交 `d213456`。完整实现通过 114/114 测试、类型检查、构建和差异检查，音频及 UI 自动测试通过。真实 Chrome 在本地验证双环初始满、Shift 后青环重置、青白速度线、地面车痕、碰墙提前结束、空格后装填环重置，参数默认 0.5 且无糖果香蕉数量字段，error/warn 日志为空；已刷新恢复默认 16 坦克首页并保留试玩页。ai-voice 已生成 4 个 0.5 秒 WAV，首个转 96k MP3 嵌入 `dashWush`，来源与 SHA 记录于 [冲刺设计](tank-dash.md)；未做主观听感验收。代码最终正式审查通过，已独立提交 `cf6f956`，实现任务完成；最终 README、音频来源及验收记录已通过文档审查、4 份 Markdown 和差异检查，归档任务完成，随本记录独立提交；本轮 P41～P46 共 6 条提示词，未推送或部署，见 [冲刺归档](progress-history/2026-12-04-tank-dash.md)。

安全区道具密度与自身装填动画：用户追加 P44，来源 S13，本轮累计 4 条玩法提示词。计划按剩余安全区面积占地图面积的比例，对每批道具数量及九类随机道具共享 `maxActive` 向下取整缩减，零面积不生成，不强制清除已有道具；自身坦克脚下圆环显示装填进度，从空环到填满绿色，仅本地存活玩家可见，AI、队友、敌人及观战对象均不显示。统一设计已提交 `2454f99`；安全区数量缩减通过 106/106 测试、构建与审查，代码已提交 `a488706`；自身装填动画通过 106/106 测试、构建及审查，已独立提交 `d951a38`，实现分别验收和提交；见 [安全区数量归档](progress-history/2026-12-04-safe-area-pickups.md) 与 [装填动画归档](progress-history/2026-12-04-player-reload-animation.md)。

本轮设计提交安排：视野、瞄准与随机道具三项设计共享 README、提示词与看板，统一归入文档任务“明确视野瞄准与随机道具规则”。12 份 Markdown、差异检查与最终设计审查均通过，统筹设计及三个细分设计任务已随 `1cffd03` 提交完成。三个实现任务仍各自独立验收、提交，避免把多项代码任务合并提交。

糖果与香蕉皮随机生成：用户追加要求移除糖果数量、香蕉皮数量配置，改为与其他道具一样随机出现。已将两者加入现有七种强化的随机池，九种等概率，共享 `initialCount`、`spawnBatch`、`maxActive`；保留盲盒与炸弹独立数量、糖果香蕉效果及毒区规则，删除两个数量配置及 UI 字段。新增玩法提示词 P43、来源 S13，该阶段累计 3 条；104/104 测试、构建及审查通过，实现已独立提交 `8cd6a4e`；设计和实现独立跟踪，见 [随机生成归档](progress-history/2026-12-04-random-candy-banana.md)。

取消瞄准吸附：用户在本轮追加“取消瞄准吸附目标的功能”，设计与实现另列任务，已移除玩家手动瞄准对附近、扫过或移动敌人的自动吸附和停留，保留手动方向转速与停止、AI 感知及瞄准线；102/102 测试、构建及审查通过，实现已独立提交 `32b1ab5`。新增玩法提示词 P42、来源 S13，由主 Agent 核对并追加，该阶段玩法提示词共 2 条，后续 P43 追加后累计 3 条；见 [取消吸附归档](progress-history/2026-12-04-remove-aim-snap.md)。

默认视野比例调整：本轮用户要求“视野比例调整为默认0.5”，将 `presentation.viewWidthRatio` 默认值从 0.85 改为 0.5，对应默认 300 米地图的 150 米可见宽度，保留 0.1～1 的调节范围。设计已随 `1cffd03` 提交；默认 0.5 及 150 米断言、112/112 测试、类型检查和构建通过，代码审查通过，代码独立提交 `c4a81cc`，任务完成。本轮新增玩法提示词 P41、来源 S13，由主 Agent 核对并追加；见 [本轮归档](progress-history/2026-12-04-default-view-ratio.md)。

GitHub Pages 子弹尾迹补发：用户反馈“GitHub网页没有生效”，原因是此前尾迹修复仅发布到 ECS，master `64692fe` 缺少修复分支的 3 个提交。现已在独立 worktree `/Users/happyelements/ai-games/ai-tank-pages` 完成普通 merge `50a69e5` 并非强制推送 master，保留分叉双方历史与 Pages 接入。合并版本 112/112 测试、类型检查、构建和审查通过，合并任务已完成。[Actions 47259123665](https://github.com/jwk000/ai-tank/actions/runs/47259123665) 对应 `50a69e5`，结果成功；Pages 普通首页已引用 `index-tgVkOho4.js`，公开下载 SHA256 与本地及 ECS 产物一致。真实 Chrome 的 Pages 创建房间、ECS 加入并共同开局开火通过，254 个快照、稳定子弹 ID、pageErrors 为 0，截图已由主 Agent 目视确认短尾迹正常。发布任务待最终文档审查及独立提交；最终文档推送会再次触发同代码发布，由主 Agent 继续跟进，尚不登记第二次成功。本轮未重启 ECS，P40 已由主 Agent 记录，详见 [补发归档](progress-history/2026-12-04-pages-bullet-trail-fix.md)。

联机子弹尾迹修复：设计已独立提交 `b449c7a`。稳定子弹 ID、跨快照按 ID 跟踪尾迹及补画距离上限已实现；本地 111/111 测试、类型检查和构建通过，云端保留 Pages 接入的合并版本 112/112 测试、类型检查和构建通过。已在确认 2567 端口无在线连接、当前发布目录未变化后切换至 `/opt/ai-tank/releases/20261204-bullet-trails-fix`，云端修复已生效，旧目录保留回滚。公网脚本校验、ECS / Pages 两 Origin 的 WSS 同房间尾迹验证及真实 Chrome 双窗口开火验收通过，截图已由主 Agent 目视确认短尾迹正常；最终服务 active、无在线连接。实现与最终文档审查通过，代码已独立提交 `e40d204`，任务已完成。原修复阶段未增加子弹插值，当时只发布 ECS；Pages 静态站现已由上方补发任务发布，见 [修复归档](progress-history/2026-12-04-multiplayer-bullet-trail-fix.md)。

GitHub Pages 联机接入：`https://jwk000.github.io/ai-tank/` 已连接 `wss://60.205.165.204/multiplayer`，与 ECS 网页共用房间。设计 `da28774`、实现 `b1cc654`、实现文档 `9aa41f7` 已分别提交；master 已快进推送 `9aa41f7`，对应 [Actions 运行](https://github.com/jwk000/ai-tank/actions/runs/47253869224) 测试构建和发布全部成功。线上脚本与本机构建字节一致；真实 Chrome 的 Pages 创建房间、ECS 加入、10 席位与双方名字同步、共同开局和战斗验收通过，截图正常、双方 error / warn 日志为空，房间已清理并保留 Pages 首页。发布任务最终审查通过，随同名文档独立提交完成，主 Agent 随后推送并跟进末次文档工作流；本任务为纯部署调整，无新增玩法提示词，见 [接入设计](pages-multiplayer.md) 与 [本轮归档](progress-history/2026-12-04-pages-multiplayer.md)。

联机子弹轨迹调查：已定位快照重建子弹对象导致尾迹缓存失效、每次按累计飞行距离重新铺满直线粒子的缺陷；最小断言复现通过，云端当前发布目录的 7 个相关源码文件与本地 SHA256 一致。三份 Markdown、差异检查与 `doc-reviewer` 最终审查通过，调查任务已完成（随本记录提交落盘）；缺陷未修复。本轮不修改源码、不部署修复，也未进行浏览器视觉复现或延迟测量。新增玩法反馈 P38、来源 S12，原文与来源已由主 Agent 核对，见 [调查归档](progress-history/2026-12-04-multiplayer-bullet-trail-investigation.md)。以上“缺陷未修复”为调查阶段状态；现已由本轮修复覆盖，当前结果见上方联机子弹尾迹修复及 [修复归档](progress-history/2026-12-04-multiplayer-bullet-trail-fix.md)。

ECS HTTPS：最终入口为 `https://60.205.165.204/`，发布目录为 `/opt/ai-tank/releases/20261204-ecs-https`，设计已提交 `f4f5592`。Let's Encrypt 正式 IP 证书、可信 HTTPS、HTTP 301 保留查询参数、静态脚本一致性、WSS 双客户端同步与三类非法来源拒绝通过；Nginx 与 systemd 配置校验、续期 timer 启用、Certbot dry-run 及 deploy hook 均通过。真实 Chrome 双窗口已验证 10 席位、双方名字、加入开局与战斗，截图正常，双方 error / warn 日志为空；测试房间已清理并保留首页。此前 HTTP 浏览器阻塞已在 HTTPS 入口解决，无需用户补验。本地与 ECS 当前版本共 57 个文件 SHA256 一致，最终代码、模板与文档复审通过，实现已独立提交 `adf5053`，任务已完成，最终文档另行独立提交；本轮无新增玩法提示词，见 [HTTPS 部署设计](ecs-https.md) 与 [HTTPS 部署归档](progress-history/2026-12-04-ecs-https.md)。

ECS 联机部署：设计提交 `6c5e327`，本机与 ECS 全量 108 项测试、构建、服务守护、回环地址监听、重启健康恢复及公网协议验收均已通过。初始 HTTP 入口曾因浏览器 `ERR_BLOCKED_BY_CLIENT` 而待验收，该阶段记录保留于历史归档；最终 HTTPS 入口已完成真实 Chrome 双窗口房间与战斗验收，原部署任务的浏览器待办已消除。当前统一使用 HTTPS 发布版本，最终审查通过，实现已独立提交 `603121b`，任务已完成；见 [公网部署设计](ecs-deployment.md) 与 [部署归档](progress-history/2026-12-04-ecs-deployment.md)。

联机无暂停与房间玩家资料：当前分支 `codex/multiplayer-local`，本轮起点 `92e3ce3`，设计已审查并独立提交 `d4f17dd`。已实现联机不暂停、固定 10 个席位、入房前输入名字与选择头像及随机资料。全量 106/106 测试、类型检查、构建、5 份 Markdown 和差异检查通过；11 项联机专项覆盖资料校验、头像昵称传输和空位复用，审查 Agent 独立检查 12 个测试入口（含 UI 回归）通过。真实 Chrome 三窗口、1440 × 960 / 900 × 650 / 390 × 844 三尺寸通过手填、头像选择、随机、1 人加 9 空位、同步资料、离开不移位和重入空位、AI 提示、Esc / Q / blur / visibility 不暂停、返回直接开火及单机 Esc 暂停回归，页面异常为 0，截图已目视核对。代码和最终验收文档审查通过，实现已独立提交 `47888f9`，任务已完成；390 像素窗口第 10 席滚动后在视口内可见，列表滚动实测通过。最终文档另以同任务名独立提交，当前分支未推送、未合并；本轮提示词仅 P37、沿用 S11，无新增提示词。最新服务器已重启，本地网页 `http://localhost:5173` 与服务器 `127.0.0.1:2567` 运行中；见 [多人设计](multiplayer.md) 与 [验收归档](progress-history/2026-12-03-multiplayer-seats.md)。

本地多人联机与房间管理：当前分支为 `codex/multiplayer-local`，起点 `9dac7ed`，设计已由 `doc-reviewer` 审查通过并独立提交 `90573b2`。已实现联机入口连接检查、创建和进入房间、最多 10 人、可选 AI 补位、房主开始与踢人、房主离开解散，以及多客户端战斗。全量 104/104 测试、类型检查、构建、7 份 Markdown 与差异检查通过；9 项联机专项覆盖容量、权限、AI、双真人控制与命中、草丛、掉线心跳、解散和客户端连接异常。真实浏览器双窗口及双尺寸验证通过，实际停服后的离线提示通过，页面异常为 0，截图已由主 Agent 目视核对。最终代码与验收文档审查均已通过，实现已独立提交 `306effc`，任务已完成；最终文档另以相同任务名独立提交。当前分支未推送、未合并。本轮玩法提示词仅 P36、沿用 S11，原话与完整来源已核对，无新增提示词。网页复用本地 `http://localhost:5173`，服务器已恢复在 `127.0.0.1:2567` 运行且健康检查通过。详见 [多人联机设计](multiplayer.md) 与 [验收归档](progress-history/2026-12-03-multiplayer-local.md)。

多人联机改造难度评估：用户询问增加一个多人模式、每名玩家控制一辆坦克的改造难度。本轮仅核对当前源码并评估改造范围，未更改游戏规则或源码。已有独立战斗引擎、固定步进、带种子随机数、坦克 ID 和事件结构可复用；单玩家输入、全局瞄准状态以及视角对 `tanks[0]` 的依赖需改造，还需增加房间、网络同步、延迟处理和服务端部署。保留单机、先做 2～4 人房间码对战、由服务端裁决战斗是候选建议，尚未成为实施设计。本轮原话已追加为 P35，来源 S11；原文、聊天标题、聊天 ID 和用户消息 ID 已由主 Agent 通过 `read_thread` 核对。文档校验、差异检查及 `doc-reviewer` 审查均通过，评估任务随本提交完成；见 [本轮归档](progress-history/2026-12-03-multiplayer-assessment.md)。

同草丛互相可见：用户追加要求同一个草丛内的坦克互相可见且半透明。本轮补充 [草丛隐身设计](grass-stealth.md)，按同一有效草丛实例判定存活坦克的共同覆盖，敌我均使用 `presentation.grassAllyAlpha`；同步 AI 感知、攻击与跟随、威胁与避让、感知射线和玩家吸附。不同草丛隐身及统一减速保持既有规则，死亡玩家不因残骸位置获得同草可见性。设计已由 `doc-reviewer` 审查通过，感知射线已明确为忽略相对观察者隐藏的坦克，设计已独立提交 `3f238e2`、设计任务已完成；实现通过全量 95 项测试、14 项专项、严格构建、差异检查及代码一致性审查，真实 Chromium 双尺寸同草可见性验收与两尺寸截图目视通过；最终代码与验收复审通过，代码已独立提交 `3d73242`，实现任务已完成，最终文档待补审后以相同任务名单独提交；新增玩法原话已追加为 P34，来源 S7，消息原文与 ID 已由主 Agent 通过 `read_thread` 核对；记录见 [本轮归档](progress-history/2026-12-02-shared-grass.md)。其他聊天的开局镜头、观战及音频相关工作独立保留。

开局镜头三秒到位：用户追加要求准备期前 3 秒从地图中心滑向玩家，随后在玩家位置等待 2 秒，整个准备期仍为 5 秒。主 Agent 更新 [开局准备与镜头设计](battle-opening.md)，本轮玩法原话已由主 Agent 记录为 [玩法提示词记录](gameplay-prompts.md) 的 P33，并通过 `read_thread` 核对原文及来源。前置设计审查通过，设计已独立提交 `351163d`，设计任务已完成；实现已完成并通过全量 91 项测试与严格构建，真实浏览器验收及代码审查也已通过，截图目视正常，实现已独立提交 `2d10302`，任务已完成；最终看板与归档待文档补审后单独提交，本轮未推送或发布。记录见 [本轮归档](progress-history/2026-12-02-opening-camera-three-seconds.md)。本轮仅调整镜头到位时序，其他聊天正在推进的观战任务独立保留。

观战点击坦克相机跟随：设计已由 `doc-reviewer` 审查通过并独立提交 `a9f66f4`，设计任务已完成。实现已按 [观战点击跟随设计](spectator-follow.md) 完成，先前全量 `npm test` 90/90 通过；合入并行镜头与开局测试变化后，最新全量复验 91/91 通过，`npm run build`（含严格类型检查）与 `git diff --check` 通过；`doc-reviewer` 实现一致性审查及独立专项测试通过。实现已以任务名“观战点击坦克相机跟随”独立提交 `e0fa847`，任务已完成；最终看板及验收归档待文档补审后以相同任务名单独提交。本轮玩法提示词 P32（来源 S10）的原文与来源已通过 `read_thread` 核对，无执行中追加玩法消息。本轮未做真实浏览器试玩，未推送或发布。记录见 [设计阶段归档](progress-history/2026-12-02-spectator-follow-design.md) 与 [实现验收归档](progress-history/2026-12-02-spectator-follow-validation.md)。

物资随机生命周期与透明度闪烁：本轮将各类地图道具落地后的生命周期改为每件随机 10～50 秒，最后 10 秒使用平滑透明度变化表现闪烁。主 Agent 已更新 [限时空投补给设计](supply-airdrop.md) 与关联文档，本轮玩法提示词 P31（来源 S9）的原文、聊天标题、聊天 ID 和用户消息 ID 已通过 `read_thread` 核对。六份 Markdown 校验及 `git diff --check` 通过；初审发现的初始规则旧描述已修复，`doc-reviewer` 设计复审通过，无阻塞。设计已独立提交 `a6303b0`，设计任务已完成。实现源码与测试已完成，全量 `npm test` 90/90 通过，`npm run build` 通过；实现代码审查通过，无阻塞；真实 Chromium 在 1440 × 960、900 × 700 双尺寸验收通过，十一类道具亮、中、暗三相场景渲染通过，护盾电池名称透明度采样正确，暂停入口通过，页面错误为 0，截图目视正常。实现已以任务名“实现物资随机生命周期与透明度闪烁”独立提交 `b311f11`，任务已完成。最终文档补审通过，随本记录以相同任务名单独提交；本轮未推送或发布。记录见 [设计阶段归档](progress-history/2026-12-02-pickup-lifetime-design.md) 与 [实现验收归档](progress-history/2026-12-02-pickup-lifetime-validation.md)。

子弹效果道具：本轮增加喷火器、爆炸弹头、灭火器和高压电，分别提供近距离持续喷火、圆形近炸、扇形冻结和圆形电击。规则见 [子弹效果道具设计](bullet-powerups.md)，设计已由 `doc-reviewer` 审查并独立提交 `d2d1293`，设计任务已完成。实现通过全量 87 项测试（含 16 项子弹专项、盲盒十种结果及真实 UI 入口验收）、含严格类型检查的构建与差异检查；双尺寸浏览器截图目视正常、页面错误为 0，真实 dist 生产预览冒烟通过；`doc-reviewer` 最终代码复审通过，无阻塞。实现已以任务名“实现子弹效果道具”独立提交 `08b9517`，任务已完成；最终看板与验收归档已由 `doc-reviewer` 补审通过，随本记录以相同任务名单独提交。本轮唯一新增玩法提示词 P30、来源 S8，原文及聊天与用户消息 ID 已通过 `read_thread` 核对。记录见 [设计归档](progress-history/2026-12-02-bullet-powerups-design.md) 与 [实现验收归档](progress-history/2026-12-02-bullet-powerups-validation.md)，本轮未推送或发布。

草丛隐身与统一减速：本轮新增可通行草丛，坦克中心进入草丛范围后隐身；玩家看自己及同阵营坦克为半透明，AI 无法感知草丛中的坦克。减速按用户追加要求复用所有可通行障碍共用的 `obstacles.slowMultiplier`，不增加草丛独立减速配置。设计见 [草丛隐身设计](grass-stealth.md)，设计主体已由 `doc-reviewer` 审查通过，按审查要求同步表情、聊天和拾取气流关联文档，最终提交前复审已由 `doc-reviewer` 通过，10 份 Markdown 与差异校验也独立通过，设计已独立提交 `fc08c46`，设计任务已完成；实现已通过 9 项新增草丛专项与 UI 附件专项、全量 71 项测试、含严格类型检查的构建、差异检查和双尺寸真实 Chromium 开发场景验收，真实 dist 生产预览冒烟通过；最终代码与验收一致性审查已由 `doc-reviewer` 通过，代码与测试已独立提交 `b1c4356`，任务已完成；最终看板与归档待文档审查后以相同任务名单独提交，本轮未推送或发布。主 Agent 已在 [玩法提示词记录](gameplay-prompts.md) 追加 P28、P29，原文及两条消息来源已通过 `read_thread` 核对，包含执行中补充的统一减速要求；记录见 [草丛设计阶段归档](progress-history/2026-12-01-grass-design.md) 与 [草丛实现验收归档](progress-history/2026-12-01-grass-validation.md)。

视野比例配置（历史默认值 0.85，本轮由 P41 的默认 0.5 要求覆盖）：用户追加要求将视野缩放比例开放为参数，主 Agent 在 [开局准备与镜头设计](battle-opening.md) 追加配置范围说明，计划通过 Q 参数面板编辑 `presentation.viewWidthRatio`，范围 0.1～1、默认 0.85、步进 0.01，应用时开始新对局，并支持配置下载。本轮原文已记录为 [玩法提示词记录](gameplay-prompts.md) 的 P27，来源 S6，消息原文已核对。设计已由 `doc-reviewer` 正式审查通过，三份设计文档 Markdown 与差异校验通过，设计已独立提交 `3107c61`；实现已通过全量 62 项测试、严格构建与真实浏览器验收，参数面板截图目视正常；代码一致性审查通过，实现已独立提交 `687cad1`，任务已完成。最终看板与归档待文档补审后单独提交，本轮未推送或发布；记录见 [视野比例设计阶段归档](progress-history/2026-12-01-view-ratio-design.md) 与 [视野比例实现验收归档](progress-history/2026-12-01-view-ratio-validation.md)。

开局准备与玩家镜头：本轮按用户要求增加 5 秒准备期，所有坦克不能移动或攻击，屏幕上方依次显示 5、4、3、2、1，随后提示“开始战斗”。初始道具直接出现在地图上，正式战斗 60 秒后才开始降落伞补给。可见范围缩小约 15%，准备期镜头从地图中心滑向玩家；战斗中玩家保持画面中心，地图边缘钳制镜头。[开局准备与镜头设计](battle-opening.md) 主体已由 `doc-reviewer` 审查通过，并已澄清补给事件发出范围；六份关联文档 Markdown 与差异校验通过，设计已独立提交 `412d99b`，设计任务已完成。实现已通过全量 61 项测试、严格构建、三尺寸浏览器验收与 `doc-reviewer` 代码审查；追加气泡双轴偏移及准备期间设置暂停定向测试通过，最终测试补审与移除无关测试准备改动后的引擎定向回归通过，实现已独立提交 `eb14b5f`，任务已完成；最终看板与归档已通过文档补审，并以相同任务名单独提交 `41572a2`。本轮未推送或发布。本轮新增玩法原话已由主 Agent 记录为 [玩法提示词记录](gameplay-prompts.md) 的 P26，来源 S6，聊天及消息原文已通过 `read_thread` 核对。记录见 [设计阶段归档](progress-history/2026-12-01-battle-opening-design.md) 与 [实现验收归档](progress-history/2026-12-01-battle-opening-validation.md)。

紧凑聊天气泡样式：用户要求缩小聊天文字与表情，文字约 12 号，并改为半透明黑色背景。设计参数为 12 像素文字、15 像素行高，左右 6 / 上下 4 像素内边距，文字气泡宽 40～160 像素；表情本体由 30 缩至 12 像素，图标气泡 28 × 26 像素。背景为 `rgba(0,0,0,.7)`，浅色文字与细边，尾巴和气泡一体填充，避免透明度叠加。用户随后要求气泡始终固定在坦克上方并跟随移动：主体水平居中、底边为 `ty - 28`，尾尖为 `ty - 18`，逐帧跟随；不再收拢边缘、翻到下方或碰撞上移，边缘裁切，重叠时高优先级后绘制。设计与 P24、P25 原文已由 `doc-reviewer` 审查通过，设计已独立提交 `fccc9b8`。实现已通过 57 项测试、严格构建、双尺寸真实浏览器与真实 dist 生产预览复验，代码最终审查通过，已独立提交 `95b2b2a`，任务完成；规则见 [聊天气泡设计](tank-chatter.md)，记录见 [紧凑样式归档](progress-history/2026-12-01-chatter-compact.md)。本轮新增玩法反馈及执行中追加的固定上方要求已由主 Agent 记录为 P24、P25，来源 S5，原文与来源核对通过。

本地构建与聊天气泡验收：基于本轮开始时的 `43c6ac3`，已通过全量 57 项测试、严格构建、构建产物及本地生产预览浏览器验收，`doc-reviewer` 证据核对和最终文档审查通过，看板与验收归档以“本地构建并验收聊天气泡”独立提交，关联 commit 为本记录提交。生产预览加载真实 dist bundle，自然事件聊天、暂停恢复和重开清理及 1440 × 960、900 × 700 双尺寸验证通过，页面错误和请求失败均为 0；开发场景专项浏览器复验也通过，游戏源码无改动。此轮是工程验收请求，无新增玩法提示词；原聊天气泡需求已完整收录于 [P22](gameplay-prompts.md#p22--2026-12-01--随机聊天气泡与幽默表情)，不重复抄录。详见 [本地验收归档](progress-history/2026-12-01-chatter-local-validation.md)。

玩法提示词归档：按用户确认的 PPT 聊天起点，整理 2026-11-28 至 2026-12-01 的 5 个聊天、23 条玩法相关用户消息，保留原文、来源与后续修正，形成 [玩法提示词记录](gameplay-prompts.md)。原文及消息 ID 逐条比对、Markdown、本地链接与 `git diff --check` 已通过；`doc-reviewer` 最终审查通过，已独立提交 `43c6ac3`，任务完成。归档见 [本轮记录](progress-history/2026-12-01-gameplay-prompts.md)。

玩法提示词记录规范：用户要求把所有玩法相关提示词的记录义务加入 `AGENTS.md`，现已补充第 7 节和任务完成检查项，明确记录范围、追加纠正确认、原文来源、历史保留及 Agent 职责。规则覆盖脚本检查、4 份 Markdown 校验、差异检查及 `doc-reviewer` 最终补审通过，已独立提交 `98d3163`，任务完成；本次追加的是记录规范，无新增玩法提示词。详见 [规则归档](progress-history/2026-12-01-gameplay-prompt-rules.md)。

本轮为玩家与全部 AI 坦克增加随机聊天气泡，覆盖香蕉失控与恢复、击杀连杀、受伤残血、补给、护盾、炸弹、入毒区及阵营重组共 14 类时机。统一使用幽默固定台词与原创 Canvas 表情，按概率、优先级、冷却及全场数量限制控制发言，使用独立展示随机源以保持战斗结果不变。规则及验收见 [随机聊天气泡设计](tank-chatter.md)，设计及关联血量表情文档已审查、校验并独立提交 `3e5ac28`。实现代码已完成，全量 57 项测试、含严格类型检查的构建和真实浏览器 1440 × 960、900 × 700 验收通过，页面错误为 0。已目视检查并修正窄屏 HUD 遮挡和眩晕旋涡清晰度；`doc-reviewer` 正式审查及最后布局、测试改动补审通过，含紧凑窗口截图目视复核。实现已独立提交 `d1cf7b6`，任务完成；看板与验收归档以相同任务名单独提交文档。尚未推送或发布。

此前多策略 AI 里程碑：

用户要求 AI 标签不显示文字，改为名字前的图标。本轮计划在战场、排行榜与结算行统一显示“策略图标 姓名”，移除第二行文字，玩家保持“你”。六策略分别使用 ⚔、🛡、📦、👥、🎯、⚡；能力档位仅在后台保留，不显示星级或能力文字。先更新 [多策略 AI 设计的显示规则](ai-strategies.md#显示) 并审查、独立提交，再实现和验收。设计已审查通过并独立提交 `e75d83d`。六策略单图标前缀与隐藏能力显示已实现，全量 47 项测试、构建、本地真实 Chromium 验收及 `doc-reviewer` 复审通过，已独立提交 `718b80b`。看板与完成归档另以相同任务名单独提交文档，未推送或发布。

此前多策略 AI 里程碑：

本轮增加多策略 AI 与能力分档，改善坦克行为过于一致、难度难以区分的问题。已提供进攻、自保、物资、跟随、狙击、游击六种策略，并为每辆 AI 坦克固定策略及新手、标准、精英能力档，使行为和能力可识别。先编写 [多策略 AI 设计](ai-strategies.md)，由 `doc-reviewer` 审查并独立提交，再实现、自动验收和提交。设计已由 `doc-reviewer` 审查通过，设计、看板与归档 Markdown 校验通过；设计已独立提交 `d181bbb`，设计任务完成；实现已通过全量 47 项测试、含严格类型检查的构建、本地真实浏览器验收和 `doc-reviewer` 代码复审，已独立提交 `8c64dd4`，任务完成；看板与验收归档以相同任务名单独提交文档。能力只影响反应、移动预判与瞄准误差，不保证胜率；尚未推送或发布。

空投里程碑进展：

本轮实现限时空投补给：地图道具通过降落伞落地生成，落地后保留 30 秒，最后 10 秒忽隐忽现；每 60 秒与定时阵营变化同步空投，飘字提示“一大批补给到达战场，请尽快抢占”。先完成 [限时空投补给设计](supply-airdrop.md) 的审查与独立提交，再实现、自动验收并提交。原空投设计已由 `doc-reviewer` 审查通过，3 份 Markdown 校验及 `git diff --check` 通过，独立提交 `6ac31fe`。用户追加盲盒、炸弹、拾取上升气流和滚动获得提示；追加设计已审查通过并独立提交 `ffcb84d`。实现已通过 10 个测试脚本共 34 项、含严格类型检查的构建，以及本地真实 Chrome 场景验收；`doc-reviewer` 最终补审通过，实现已独立提交 `f0be5ec`，任务完成；README、看板与验收归档另以相同任务名单独提交。未推送或发布。

此前炮管瞄准里程碑：

本轮优化玩家炮管瞄准：Alt + 方向键从当前炮口沿最短路径转向屏幕对应方向，到位停止；可攻击敌人进入 10° 吸附范围后对准并停留 0.5 秒，持续输入可继续旋转。用户已确认屏幕方向交互。设计先独立审查提交，再实现并验收，最后更新看板和归档。规则与验收标准见 [炮管瞄准设计](tank-aiming.md)。

此前工程里程碑：

GitHub Pages 已成功发布 `0090aed`，Actions 测试、构建和部署均成功，线上浏览器验收通过。访问地址：[坦克大乱斗](https://jwk000.github.io/ai-tank/)。

只保留单机《坦克大乱斗》，按源码与编译产物分离的工程目录重构，删除旧多人项目文件。源码放入 `src/`，音频放入 `public/assets/`，根 `index.html` 作为页面入口；`dist/` 仅为生成产物且不提交。

用户已确认将 JavaScript 同步迁移为真正的 TypeScript 源码，使用 Vite 与 TypeScript 构建；测试保留 `.cjs` 并通过 `tsx` 引用 `src/*.ts` 执行。设计已重新审查并提交 `044b190`；实现采用 ESM 与 TypeScript `strict: true`，提供开发、类型检查、测试、构建和预览命令。

## 当前任务

| 任务名 | 负责 Agent | 状态 | 验收标准 | 关联文档 | 关联 commit |
| --- | --- | --- | --- | --- | --- |
| 明确新版网站与 APK 发布方案 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确合并推送、Pages 与 ECS 前后端同版、独立目录原子切换和回滚、Android 1.0.3 / versionCode 4 与沿用签名、旧 Release 保留、README / 二维码更新及线上和产物验收；文档校验与审查通过后独立提交 | [发布方案](controls-reload-release.md)、[发布归档](progress-history/2026-12-05-controls-reload-release.md) | `a4c55d7` |
| 构建 Android 1.0.3 发布包 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 本地 128/128、严格构建、assembleRelease / lintRelease 通过（0 error / 5 warning）；签名与 1.0.2 证书一致，版本 1.0.3 / code 4、SDK 23 / 36、横屏和非 debug、7 个 assets 与 dist 完全一致；源码最终审查通过并独立提交，无真机 / AVD 运行 | [发布方案](controls-reload-release.md)、[发布归档](progress-history/2026-12-05-controls-reload-release.md) | `c44c324` |
| 发布独立操作与三段装填新版 | 主 Agent、doc-reviewer、board-keeper | 已完成 | master 快进推送、Pages 47495917060、ECS 原子切换与健康 / 公网协议、两网页开局与 844×390 界面通过；Android 1.0.3 公开 Release、SHA 清单上传、README / 二维码更新与解码通过；双站各 6 项资源及 APK / SHA 清单公开回读逐字节一致、最终服务健康且测试连接清理、旧 Release 全保留；发布验收与最终文档总审通过，记录随本提交落盘 | [发布方案](controls-reload-release.md)、[发布归档](progress-history/2026-12-05-controls-reload-release.md) | 网站 / tag `71367cf`；本记录提交（任务名：发布独立操作与三段装填新版） |
| 明确独立移动瞄准与三段装填规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 设计覆盖 WASD / 方向键独立输入、左右半屏浮动摇杆、去掉手机开火按钮及右摇杆圆外松手开火 / 圆内松手取消、50 米射程、3 弹位独立 5 秒冷却与三段进度；P54 / P55 原文来源核对；Markdown、差异检查与文档审查通过后独立提交 | [设计](controls-reload.md)、[设计归档](progress-history/2026-12-05-controls-reload-design.md) | `8e5d245` |
| 明确三秒装填与按钮冲刺冷却 | 主 Agent、doc-reviewer、board-keeper | 已完成 | P56 原文和来源完整；每段 3 秒装填、手机冲刺按钮进度及剩余秒数、移除坦克冲刺冷却圈的设计一致；文档校验和 doc-reviewer 审查通过后独立提交 | [设计](controls-reload.md)、[验收归档](progress-history/2026-12-05-controls-reload-validation.md) | `4905493` |
| 实现独立移动瞄准与三段装填 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 全量 128/128、严格构建、5 份 Markdown 与差异检查、独立 45 项专项和代码审查通过；真实 UI 并行按键与三段数字断言、两尺寸 Chrome 目视及空日志、12 种子完整对局与缩圈严格阈值通过；末次测试补丁及最终代码审查通过，代码与最终文档已分别提交 | [设计](controls-reload.md)、[验收归档](progress-history/2026-12-05-controls-reload-validation.md) | 实现 `1df3019`；文档 `6ec42e1`；设计 `8e5d245`、`4905493`、`677da51` |
| 明确状态面板三角按钮规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | P53 原文来源完整；明确右上角朝右 / 边缘朝左、12 像素图形与 24 像素点击区、数字预留与既有交互；设计审查、文档校验及独立提交通过 | [面板设计](battle-hud.md#屏幕边缘收起与查看)、[设计归档](progress-history/2026-12-04-android-triangle-design.md) | `fe5a29e` |
| 将状态面板切换改为方向三角形 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 120 项测试、构建、三尺寸和普通网页的 12 像素图形 / 24 像素点击区 / 方向 / 右上位置 / 数字不重叠，以及原收起、浮动和对称布局回归通过；截图目视与最终审查通过，已独立提交 | [面板设计](battle-hud.md#屏幕边缘收起与查看)、[验收归档](progress-history/2026-12-04-android-triangle-validation.md) | 实现 `15e82f1`；设计 `fe5a29e` |
| 明确紧凑对称触控按钮布局 | 主 Agent、doc-reviewer、board-keeper | 已完成 | P52 原文与来源完整；明确 144×100 按钮区、56 像素等径、左右对称与 12 像素 / 安全区边距、版本 1.0.2；设计审查、文档校验和独立提交通过 | [Android 方案](android-apk.md)、[设计归档](progress-history/2026-12-04-android-symmetric-controls-design.md) | `42619d3` |
| 收紧右下角对称扇形按钮布局 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 120 项测试、构建、三尺寸 56 像素等径 / 中轴对称 / 同高 / 44 像素高差 / 不重叠 / 144×100 区域 / 右下 12 像素断言通过；代码审查及 640 截图目视通过，已独立提交；1.0.2 原生打包与正式发布已通过 | [Android 方案](android-apk.md#验收标准)、[验收归档](progress-history/2026-12-04-android-symmetric-controls-validation.md) | 实现 `fe6038b`；设计 `42619d3` |
| 明确浮动摇杆与扇形按钮规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | P51 原文来源完整；明确任意非 UI 浮动双圆摇杆、范围限制、多指及释放、圆形图标扇弧布局和 1.0.1 版本；设计审查、文档校验和独立提交通过 | [触控设计](android-apk.md#横屏触控)、[设计归档](progress-history/2026-12-04-android-floating-controls-design.md) | `39be4c1` |
| 实现浮动摇杆与扇形按钮 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 末次 120/120 测试、构建及三尺寸浮动摇杆、圆形扇形按钮和状态栏检查通过；收起动画可见 HUD 过滤修复及新增断言通过；截图与最终代码审查通过，已独立提交；1.0.1 APK 打包验证与正式发布已通过 | [Android 方案](android-apk.md#验收标准)、[验收归档](progress-history/2026-12-04-android-floating-controls-validation.md) | 实现 `3d2ea8f`；设计 `39be4c1` |
| 明确战场状态面板收起规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | P50 原文与来源完整；隐藏 / 查看、边缘动画、无障碍、会话保留与面板联动、输入和横屏边界明确；设计审查、文档校验及独立提交通过 | [面板设计](battle-hud.md#屏幕边缘收起与查看)、[设计归档](progress-history/2026-12-04-android-hud-collapse-design.md) | `e3a4e72` |
| 实现战场状态面板收起动画 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 119/119 测试、TypeScript / Vite 构建、三种 APK 横屏及普通网页的隐藏 / 查看、ARIA、边界与 44 像素按钮、连续切换、Q 恢复、状态保留、Space 不透传及 reduced-motion 检查通过；截图目视无重叠溢出，代码审查及独立提交通过 | [面板设计](battle-hud.md#屏幕边缘收起与查看)、[验收归档](progress-history/2026-12-04-android-hud-collapse-validation.md) | 实现 `8f41951`；设计 `e3a4e72` |
| 明确 Android 紧凑战场面板适配 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 低高度 Android HUD 紧凑布局、至少 4 CSS 像素间距、保留六名排行榜和三项时钟及数据不变均明确；设计审查、文档校验和独立提交通过 | [Android 方案](android-apk.md)、[设计归档](progress-history/2026-12-04-android-compact-design.md) | `f9b41f0` |
| 合并 Android 打包与最新主线 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 保留 f9b41f0 与 90bb0b0 双方历史和文档；119 项测试、构建、三尺寸横屏 4 CSS 像素间距及六名排行断言、截图目视和最终代码文档审查通过；已提交 `05ef578`，未推送 | [合并归档](progress-history/2026-12-04-android-merge.md) | `05ef578`；双方 `f9b41f0` / `90bb0b0` |
| 明确 Android 横屏触控与 APK 发布方案 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 包装、横屏触控、签名及 Release / README / 二维码范围明确；P48/P49 来源核对；设计审查、4 份 Markdown 与差异检查通过，随本记录独立提交 | [Android 方案](android-apk.md) | `702f8ff`；基线 `023bacd` |
| 实现 Android 横屏触控与 APK 打包 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 119/119 测试、TypeScript / Vite、签名 release、manifest 与 7 个 assets 一致性、Chrome 三尺寸触控通过；lint 0 errors / 5 warnings；原生兼容修复后最终 lint / 构建 / 签名复验与代码审查通过，已独立提交；无 Android 运行设备 | [Android 方案](android-apk.md#验收标准)、[验收归档](progress-history/2026-12-04-android-validation.md) | 实现 `f947bd0`；设计 `702f8ff` |
| 发布 Android APK 并更新下载入口 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 1.0.2 正式发布；公开 APK / SHA cmp、GitHub digest、证书 / 签名 / 7 assets / manifest、120 项测试与三尺寸交互、模拟来源离线和公网 WSS 通过；README / QR 独立解码一致，随本记录落盘及普通快进推送生效，不预报 Pages 成功 | [Android 方案](android-apk.md#发布与下载)、[发布归档](progress-history/2026-12-04-android-release.md) | 1.0.2 tag / 源码 `15e82f1`；本记录提交 |
| 梳理微信小游戏发布流程 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 已核对现有技术依赖和官方发布流程，说明适配项与待后台确认事项；文档审查、两份 Markdown 与差异检查通过，归档完成，随本记录独立提交生效 | [发布咨询归档](progress-history/2026-12-04-wechat-release-guidance.md) | 本记录提交 |
| 明确右上角战场信息面板规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 设计覆盖透明布局、排行榜及三项时钟、模式与窗口边界；P47 来源完整；Markdown、差异检查及设计审查通过，已独立提交 | [面板设计](battle-hud.md)、[设计归档](progress-history/2026-12-04-battle-hud-design.md) | `6d3d069` |
| 调整右上角战场信息面板 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 代码审查、114/114 测试、类型检查和构建通过；四种窗口的透明底板、点击穿透、中心留白、榜单及 Q 显隐和运行时冻结恢复检查通过；代码已独立提交 | [面板设计](battle-hud.md)、[验收归档](progress-history/2026-12-04-battle-hud-validation.md) | 设计：`6d3d069`；实现：`7efc96c` |
| 合并联机开发分支并删除本地分支 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 本地 master 已由 023bacd 快进至 750cf6f，包含面板设计、实现与验收文档，祖先关系检查通过；本地 codex/multiplayer-local 已安全删除；干净 Pages 工作区分离 HEAD 保留原提交，其他工作区不变；本轮未推送部署，最终归档随本记录提交 | [分支管理](branch-management.md)、[合并归档](progress-history/2026-12-04-battle-hud-merge.md) | 本记录提交 |
| 发布战斗调整与冲刺版本 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 545823f 已推送并双站发布；云端 114/114、类型检查/构建、切换前无连接、资源 SHA、公网双 Origin WSS 与真实 Chrome 双入口冲刺装填验收通过；旧版保留，最终服务 active 且无连接；最终文档审查、两份文档校验和差异检查通过，随本记录独立提交完成 | [发布归档](progress-history/2026-12-04-deploy-combat-dash.md)、[冲刺设计](tank-dash.md) | 发布版本：`545823f`；发布记录：本记录提交 |
| 完成战斗调整与冲刺验收记录 | 主 Agent、doc-reviewer、board-keeper | 已完成 | README、音频来源与 SHA、P41～P46、看板及历史记录完整；区分本地验收和部署、客观音频检查和主观听感；全部代码 commit 已登记，最终文档审查、4 份 Markdown 和差异检查通过，随本记录独立提交完成 | [冲刺设计](tank-dash.md)、[冲刺归档](progress-history/2026-12-04-tank-dash.md) | 本记录提交 |
| 明确坦克冲刺规则 | dash_implementation、doc-reviewer、board-keeper | 已完成 | Shift 冲刺、0.5 秒 20 米、10 秒冷却、音画车痕与本人冷却显示规则明确；P45/P46 已记录，设计已审查并独立提交 | [冲刺设计](tank-dash.md)、[冲刺归档](progress-history/2026-12-04-tank-dash.md) | `d213456` |
| 增加 Shift 冲刺功能 | dash_implementation、doc-reviewer、board-keeper | 已完成 | 114/114 测试、类型检查、构建、差异检查及音频/UI 自动测试通过；真实 Chrome 按键、双环、速度线、车痕、碰墙与装填重置通过；最终正式审查通过，代码已独立提交；未做音效主观听感验收 | [冲刺设计](tank-dash.md)、[冲刺归档](progress-history/2026-12-04-tank-dash.md) | 设计：`d213456`；代码：`cf6f956` |
| 明确安全区道具密度与装填动画规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 |P44 原文及来源核对；安全区面积比例、向下取整、零面积和既有道具边界明确；装填进度和仅自身可见规则明确；文档校验审查及设计提交通过；设计审查通过，已独立提交 | [安全区数量归档](progress-history/2026-12-04-safe-area-pickups.md)、[装填动画归档](progress-history/2026-12-04-player-reload-animation.md) | `2454f99` |
| 按安全区面积缩减道具数量 | 主 Agent、doc-reviewer、board-keeper | 已完成 |初始及后续每批数量和九类共享上限按面积比例向下取整，零面积零生成，不主动清除已有道具；全量测试、构建、审查及独立提交通过；106/106 测试、类型检查和构建、代码审查通过，已独立提交 | [安全区数量归档](progress-history/2026-12-04-safe-area-pickups.md) | 设计：`2454f99`；代码：`a488706` |
| 显示自己的坦克装填动画 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 自身存活坦克显示装填圆环，其他坦克及观战对象不显示；106/106 测试、类型检查、构建及审查通过，已独立提交 | [装填动画归档](progress-history/2026-12-04-player-reload-animation.md) | 设计：`2454f99`；代码：`d951a38` |
| 明确视野瞄准与随机道具规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 三项设计与 P41～P43 原文来源完整；12 份 Markdown 和差异检查通过；设计审查通过并统一提交，三个代码任务分别独立提交 | [镜头设计](battle-opening.md)、[视野归档](progress-history/2026-12-04-default-view-ratio.md)、[取消吸附归档](progress-history/2026-12-04-remove-aim-snap.md)、[随机生成归档](progress-history/2026-12-04-random-candy-banana.md) | `1cffd03` |
| 明确糖果香蕉皮随机生成规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确九种等概率随机池和共享数量配置，移除两个独立数量及 UI 字段；保留盲盒炸弹数量、效果及毒区规则；P43 核对、文档校验审查及统一设计提交通过 | [随机生成归档](progress-history/2026-12-04-random-candy-banana.md) | `1cffd03` |
| 统一糖果香蕉皮随机生成 | 主 Agent、doc-reviewer、board-keeper | 已完成 |固定随机覆盖九类；初始和后续数量上限、落地与寿命正确；旧数量字段无依赖；全量测试、构建、审查及独立提交通过；104/104 测试、类型检查和构建、代码审查通过，已独立提交 | [随机生成归档](progress-history/2026-12-04-random-candy-banana.md) | 设计：`1cffd03`；代码：`8cd6a4e` |
| 明确取消瞄准吸附规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确取消玩家吸附与停留，保留手动转速与停止、AI 感知及瞄准线；P42 原文和来源核对；文档校验、审查及统一设计提交通过 | [取消吸附归档](progress-history/2026-12-04-remove-aim-snap.md) | `1cffd03` |
| 取消瞄准吸附目标功能 | 主 Agent、doc-reviewer、board-keeper | 已完成 |附近、扫过和移动敌人不吸附或停留；手动方向转速与停止、单机联机及 UI 输入回归通过；AI 感知及瞄准线保持；全量测试、构建、审查和独立提交通过；102/102 测试、类型检查和构建、代码审查通过，已独立提交 | [取消吸附归档](progress-history/2026-12-04-remove-aim-snap.md) | 设计：`1cffd03`；代码：`32b1ab5` |
| 明确默认视野比例为 0.5 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确默认 0.5、150 米可见宽度与保留调节范围；P41 原文和来源核对；Markdown、差异检查、设计审查及统一设计提交通过 | [镜头设计](battle-opening.md)、[本轮归档](progress-history/2026-12-04-default-view-ratio.md) | `1cffd03` |
| 调整默认视野比例为 0.5 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 默认 0.5 与 150 米断言、既有镜头回归、112/112 测试、类型检查和构建通过；代码审查通过，已独立提交并追加归档 | [镜头设计](battle-opening.md)、[本轮归档](progress-history/2026-12-04-default-view-ratio.md) | 设计：`1cffd03`；代码：`c4a81cc` |
| 合并子弹尾迹修复到 master | 主 Agent、doc-reviewer、board-keeper | 已完成 | 源码与原修复一致、保留 Pages 接入；112/112 测试、类型检查、构建及最终审查通过；普通 merge 已提交并推送 | [补发归档](progress-history/2026-12-04-pages-bullet-trail-fix.md)、[多人设计](multiplayer.md)、[Pages 设计](pages-multiplayer.md) | `50a69e5` |
| 发布 GitHub Pages 子弹尾迹修复 | 主 Agent、doc-reviewer、board-keeper | 已完成 | Actions 47259123665 成功、线上脚本校验及真实 Pages / ECS 双入口短尾迹验收通过；最终文档审查通过，随本记录独立提交完成，随后跟进文档推送触发的同代码发布 | [补发归档](progress-history/2026-12-04-pages-bullet-trail-fix.md) | 发布版本：`50a69e5`；最终文档：待提交 |
| 明确联机子弹尾迹修复方案 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 稳定子弹 ID、尾迹跨度上限、清理规则、测试与发布边界明确；Markdown、差异检查及设计审查通过，已独立提交 | [多人联机设计](multiplayer.md)、[修复归档](progress-history/2026-12-04-multiplayer-bullet-trail-fix.md) | `b449c7a` |
| 修复联机子弹尾迹重复绘制 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 本地 111/111、云端 112/112 测试及类型构建通过；云端已生效，静态资源、WSS 与 Chrome 双窗口短尾迹验收通过；代码和最终文档审查通过，代码已独立提交 | [多人联机设计](multiplayer.md)、[修复归档](progress-history/2026-12-04-multiplayer-bullet-trail-fix.md) | 设计：`b449c7a`；实现：`e40d204` |

| 明确 GitHub Pages 联机接入方案 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 客户端地址选择、双 Origin、发布范围与三阶段验收明确；关联文档、Markdown、差异与设计审查通过后独立提交 | [接入设计](pages-multiplayer.md) | `da28774` |
| 接入 GitHub Pages 与 ECS 联机服务 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 本地、ECS、Pages 地址选择测试及全量构建通过；ECS 双 Origin 同房间与非法来源拒绝、版本一致性通过；审查后独立提交 | [接入设计](pages-multiplayer.md)、[本轮归档](progress-history/2026-12-04-pages-multiplayer.md) | 实现：`b1cc654`；文档：`9aa41f7` |
| 发布并验收 GitHub Pages 联机版本 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 检查 master 祖先关系并快进推送；对应 Actions 发布成功；真实 Pages 与 ECS 跨入口同房间开局无错误；记录实际提交与运行链接，审查后独立提交发布记录并推送 | [接入设计](pages-multiplayer.md)、[本轮归档](progress-history/2026-12-04-pages-multiplayer.md) | 发布版本：`9aa41f7`；最终文档：本记录提交 |
| 排查联机子弹轨迹与同步策略 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 最小复现断言、云端源码比对、提示词核对、三份 Markdown 与差异检查、最终一致性审查通过；仅调查完成，缺陷未修复 | [调查归档](progress-history/2026-12-04-multiplayer-bullet-trail-investigation.md) | 本记录提交（以任务名检索） |
| 明确 ECS HTTPS 部署方案 | 主 Agent、doc-reviewer、board-keeper | 已完成 | IP 证书、HTTP 跳转、HTTPS 来源、续期与回滚方案明确；Markdown、差异检查及设计审查通过后独立提交 | [HTTPS 部署设计](ecs-https.md) | `f4f5592` |
| 启用 ECS HTTPS 与证书自动续期 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 可信 IP 证书、公网 HTTPS 与 HTTP 跳转、静态资源和健康接口、WSS 双客户端、来源拒绝、续期 dry-run 与 hook、真实浏览器验收通过；最终审查并独立提交 | [HTTPS 部署设计](ecs-https.md)、[HTTPS 部署归档](progress-history/2026-12-04-ecs-https.md) | 设计：`f4f5592`；实现：`adf5053`；最终文档：`adee079` |
| 梳理 ECS 联机部署条件 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 核对启动命令、监听地址、来源限制和客户端连接路径；Markdown、差异检查及文档审查通过；记录未确认条件并独立提交 | [部署条件归档](progress-history/2026-12-04-ecs-deployment-assessment.md) | `79f300e` |
| 明确 ECS 公网部署方案 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 来源白名单、同源代理、独立服务用户、版本切换和公网验收范围明确；Markdown、差异检查与文档审查通过后独立提交 | [公网部署设计](ecs-deployment.md) | `6c5e327` |
| 部署 ECS 联机服务器 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 默认本机与公网来源测试、全量测试及构建通过；Nginx、systemd、重启健康恢复、公网资源、双客户端联机和浏览器验收通过；审查、记录部署版本并提交 | [公网部署设计](ecs-deployment.md)、[部署归档](progress-history/2026-12-04-ecs-deployment.md) | 设计：`6c5e327`；实现：`603121b` |
| 明确联机无暂停与房间席位规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 联机无暂停、固定 10 席位、入房前名字与头像自选或随机及兼容边界明确；P37 原话与来源完整；文档审查、Markdown 和差异检查通过并独立提交 | [多人联机设计](multiplayer.md) | `d4f17dd` |
| 完善联机无暂停与房间玩家资料 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 联机不中断、十席位空满显示、玩家名字头像、自选随机资料通过自动与浏览器验收；原房间功能、单机暂停回归及构建通过；审查、独立提交和归档完成 | [多人联机设计](multiplayer.md) | 设计：`d4f17dd`；实现：`47888f9`；文档：本记录提交 |
| 明确本地多人联机与房间规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确本地运行、入口连通检查、10 人容量、可选 AI、房主开始与踢人、房主离开解散及同步边界；P36 原话与来源完整；设计审查、Markdown 与差异检查通过并独立提交 | [多人联机设计](multiplayer.md) | `90573b2` |
| 实现本地多人联机与房间管理 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 10 人容量、可选 AI、房主权限、离开解散及离线提示通过自动验收；多客户端真实战斗、单机回归、构建与浏览器检查通过；一致性审查、独立提交及归档完成 | [多人联机设计](multiplayer.md) | 设计：`90573b2`；实现：`306effc`；文档：本记录提交 |
| 评估多人联机模式改造难度 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 核对当前源码；原话与来源准确；候选建议与已确认需求区分；未修改源码；Markdown、差异及文档审查通过后独立提交 | [本轮评估归档](progress-history/2026-12-03-multiplayer-assessment.md) | 本提交（任务名：评估多人联机模式改造难度） |
| 明确同草丛互相可见规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 同一草丛实例、存活状态、敌我半透明、AI 感知和玩家吸附、死亡观战边界明确；用户原文与来源完整；设计审查、文档校验与独立提交 | [草丛隐身设计](grass-stealth.md) | `3f238e2` |
| 实现同草丛互相可见 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 同草敌我显示与感知、跨草隐藏、攻击跟随和目标失效、吸附射线、死亡观战边界通过自动与页面验收；统一减速保持不变；审查通过并独立提交、更新归档 | [草丛隐身设计](grass-stealth.md) | 设计：`3f238e2`；实现：`3d73242`；文档：本记录提交 |
| 明确开局镜头三秒到位规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确前 3 秒滑动、随后 2 秒等待、5 秒准备期不变及暂停重开边界；P33 原文来源核对、设计审查、Markdown 校验及独立提交通过 | [开局准备与镜头设计](battle-opening.md) | `351163d` |
| 将开局镜头滑动缩短为三秒 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 第 3 秒镜头到位且至第 5 秒保持，期间全部坦克继续冻结；倒计时、暂停重开和边缘钳制回归；自动测试、构建、浏览器与一致性审查通过；独立提交并更新归档 | [开局准备与镜头设计](battle-opening.md) | 设计：`351163d`；实现：`2d10302`；文档：本记录提交 |
| 观战点击坦克相机跟随设计 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确点击选择、坐标换算、跟随与回退、可见性和状态边界；P32 来源核对、设计审查、Markdown 校验与独立提交通过 | [观战点击跟随设计](spectator-follow.md) | `a9f66f4` |
| 观战点击坦克相机跟随 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 按设计覆盖选择及持续跟随、坐标变换、面板禁用、目标失效与重开；测试、构建、文档校验、一致性审查与独立提交通过 | [观战点击跟随设计](spectator-follow.md) | 设计：`a9f66f4`；实现：`e0fa847`；文档：本记录提交 |
| 设计物资随机生命周期与透明度闪烁 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确每件道具落地后随机 10～50 秒、最后 10 秒平滑透明度闪烁及交互边界；玩法原文核对、设计审查、Markdown 校验与独立提交通过 | [限时空投补给设计](supply-airdrop.md) | `a6303b0` |
| 实现物资随机生命周期与透明度闪烁 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 全部道具随机寿命及末 10 秒透明度变化、图标名字同步、拾取与到期规则通过自动验收；测试、构建、浏览器核对、一致性审查与独立提交通过 | [限时空投补给设计](supply-airdrop.md) | 设计：`a6303b0`；实现：`b311f11`；文档：本记录提交 |
| 设计子弹效果道具 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 四类攻击效果、持续时间、范围、伤害与冻结规则及兼容边界明确；玩法原文来源核对、文档审查、Markdown 校验与独立提交通过 | [子弹效果道具设计](bullet-powerups.md) | `d2d1293` |
| 实现子弹效果道具 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 按设计实现喷火、圆形近炸、扇形冻结和圆形电击；拾取与攻击表现、状态边界、自动测试、构建和一致性审查通过；独立提交并更新看板与历史 | [子弹效果道具设计](bullet-powerups.md) | 设计：`d2d1293`；实现：`08b9517`；文档：本记录提交 |
| 明确草丛隐身与统一减速规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 草丛通行、隐身判定、己方显示、AI 感知、辅助瞄准与统一减速规则明确；两条用户原文及来源完整；设计审查、Markdown 校验与独立提交 | [草丛隐身设计](grass-stealth.md) | `fc08c46` |
| 增加草丛隐身与减速障碍 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 按设计实现草丛生成、通行与统一减速、敌我显示、AI 感知与失效清理、隐藏敌人辅助瞄准过滤及炮弹交互；自动测试、构建与一致性审查通过；独立提交并更新看板和历史 | [草丛隐身设计](grass-stealth.md) | 设计：`fc08c46`；实现：`b1c4356`；文档：本记录提交 |
| 明确视野比例配置范围 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确 Q 参数面板字段、0.1～1 范围、默认 0.85、步进 0.01、新对局应用与下载；P27 原文核对、文档审查、Markdown 校验及独立提交通过 | [开局准备与镜头设计](battle-opening.md) | `3107c61` |
| 开放视野比例参数调节 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 参数面板编辑及范围校验正确；应用重开对局并按新比例渲染，下载包含参数；相关自动测试、严格构建、浏览器与一致性审查通过；独立提交及归档 | [开局准备与镜头设计](battle-opening.md) | 设计：`3107c61`；实现：`687cad1`；文档：本记录提交 |
| 明确开局准备与玩家镜头规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确 5 秒冻结、倒计时及开战提示、初始落地道具与首轮空投计时、视野缩放、开局滑动及边缘钳制；玩法原文来源核对、文档审查、Markdown 校验和独立提交通过 | [开局准备与镜头设计](battle-opening.md) | `412d99b` |
| 实现开局准备与玩家镜头 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 准备期全体移动攻击冻结；5→1 与开战提示、暂停重开、道具与空投计时、镜头滑动和跟随及地图边缘验收；全量测试、严格构建、浏览器和一致性审查通过；独立提交及归档 | [开局准备与镜头设计](battle-opening.md) | 设计：`412d99b`；实现：`eb14b5f`；文档：`41572a2` |
| 明确紧凑聊天气泡样式 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 12 像素文字、紧凑表情尺寸、半透明黑底、一体尾巴及固定上方随动规则明确；P24、P25 原文准确；文档审查、Markdown 校验与独立提交 | [聊天气泡设计](tank-chatter.md) | `fccc9b8` |
| 缩小聊天气泡并改为半透明黑底 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 按设计完成尺寸及颜色调整；文字换行、表情、固定上方随动、边缘裁切、高优先级后绘制、尾巴透明度和原有聊天行为回归通过；全量测试、严格构建、真实浏览器、审查及独立提交完成 | [聊天气泡设计](tank-chatter.md) | 实现：`95b2b2a`；设计：`fccc9b8`；文档：本记录提交 |
| 本地构建并验收聊天气泡 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 全量 npm test、严格 build、构建产物与本地生产预览浏览器验收通过；Markdown、差异及一致性审查通过；无新增玩法提示词登记、独立提交和历史归档完成 | [本地验收归档](progress-history/2026-12-01-chatter-local-validation.md) | 基线：`43c6ac3`；本记录提交 |
| 补充玩法提示词记录规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 规则覆盖全部玩法消息、追加纠正确认、原文来源、历史追加、角色职责及完成检查；doc-reviewer 审查、Markdown 与差异检查通过；独立提交和历史归档完成 | [开发规范](../AGENTS.md#7-玩法提示词记录) | `98d3163` |
| 增加玩法提示词记录文档 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 5 个聊天共 23 条原文及消息 ID 逐条核对；历史修正与当前设计区分；Markdown、本地链接及差异检查通过；文档审查、独立提交和历史归档完成 | [玩法提示词记录](gameplay-prompts.md) | `43c6ac3` |
| 明确坦克随机聊天气泡规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确 14 类触发、幽默台词、统一表情、AI 接入、独立随机及显示边界；设计审查与 Markdown 校验通过；独立提交 | [随机聊天气泡设计](tank-chatter.md) | `3e5ac28` |
| 增加坦克随机聊天气泡 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 按设计完成事件、概率、去重、优先级、冷却、数量限制及玩家和 AI 显示；引擎随机不变、暂停重开及死亡清理验收；全量测试、构建、本地浏览器与一致性审查通过；独立提交及归档 | [随机聊天气泡设计](tank-chatter.md) | 实现：`d1cf7b6`；设计：`3e5ac28`；文档：本记录提交 |
| 明确 AI 图标前缀显示规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 六策略图标、名字前统一布局、隐藏能力档位及玩家显示明确；设计审查、Markdown 校验与独立提交 | [AI 显示规则](ai-strategies.md#显示) | `e75d83d` |
| 将 AI 标签改为名字前的图标 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 战场、排行榜及结算统一单个策略图标前缀；无能力档位及第二行策略文字、玩家保持“你”；自动测试、构建、浏览器与一致性审查通过；独立提交并更新看板和历史 | [AI 显示规则](ai-strategies.md#显示) | 实现：`718b80b`；设计：`e75d83d`；文档：本记录提交 |
| 明确多策略 AI 与能力分档规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 六类策略、三档能力、分配与显示规则、边界行为和验收项明确；设计审查、Markdown 校验及独立提交 | [多策略 AI 设计](ai-strategies.md) | `d181bbb` |
| 实现多策略 AI 与能力分档 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 按设计实现六类策略和三档能力；行为差异、分配稳定性、友军关系及状态边界验收通过；自动测试、类型检查、构建及一致性审查通过；独立提交并更新看板与归档 | [多策略 AI 设计](ai-strategies.md) | 实现：`8c64dd4`；设计：`d181bbb`；文档：`8f493fa` |
| 明确限时空投补给规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确道具范围、30 秒存续、末 10 秒闪烁、降落伞落地、60 秒同步空投与提示；设计审查和 Markdown 校验通过；独立提交 | [限时空投补给设计](supply-airdrop.md) | `6ac31fe` |
| 明确盲盒炸弹与拾取反馈规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确盲盒六种结果、炸弹伤害和致死、统一拾取事件、气流与滚动获得提示；设计审查、文档校验与独立提交 | [追加需求设计](supply-airdrop.md#追加需求盲盒炸弹与统一拾取反馈) | `ffcb84d` |
| 实现限时空投、盲盒炸弹与拾取反馈 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 七类地图道具限时空投；盲盒六种结果、炸弹伤害归因、气流及滚动提示、暂停重开全部验收；自动测试、类型检查、构建、本地浏览器与一致性审查通过；独立提交并更新看板与历史 | [限时空投补给设计](supply-airdrop.md) | 实现：`f0be5ec`；文档：本记录提交 |
| 明确炮管方向瞄准与吸附规则 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 方向、10° 吸附、0.5 秒停留、真实弹道可达性及状态清理规则明确；设计审查与 Markdown 校验通过；独立提交 | [炮管瞄准设计](tank-aiming.md) | `50996f6` |
| 优化炮管瞄准操作 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 设计全部验收项、npm test、npm run build 及一致性审查通过；更新操作说明、看板与归档；实现独立提交 | [炮管瞄准设计](tank-aiming.md) | 实现：`4c323d4`；文档：本记录提交 |
| 明确单机 TypeScript 工程重构方案 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确标准工程布局、源码迁移范围、删除范围及验收；类型策略明确；Markdown 与文档重新审查通过；设计独立提交 | [目录重构方案](single-game-layout.md) | `044b190` |
| 重构为单机 TypeScript 工程 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 根 npm test 的 8 个脚本、build 与 typecheck 全部通过；玩法不变；资源完整；dist 不跟踪；旧项目清除；当前说明正确；审查与提交完成 | [目录重构方案](single-game-layout.md) | 实现：`5de7e64`；文档：`52ba3c4` |
| 推送单机 TypeScript 工程到 GitHub | 主 Agent、doc-reviewer、board-keeper | 已完成 | 使用普通 git push 推送 master，未强推；远程 SHA 与本地一致 | [推送归档](progress-history/2026-12-01-push-master.md) | 已推送：`52ba3c4`；文档：`c3bdaf3` |
| 明确 GitHub Pages 部署方案 | 主 Agent、doc-reviewer、board-keeper | 已完成 | 明确触发、构建发布依赖、最小权限、路径与本地验收范围；Markdown 和文档审查通过；设计独立提交 | [Pages 部署方案](github-pages.md) | `03898f4` |
| 增加 GitHub Pages 部署脚本 | 主 Agent、doc-reviewer、board-keeper | 已完成 | YAML/Actions 检查、安装、8 个测试、构建及子路径浏览器验证通过；不跟踪 dist；明确本轮远程未运行；审查和提交完成 | [Pages 部署方案](github-pages.md) | 实现：`a42bb90`；文档：本记录提交 |
| 发布游戏到 GitHub Pages | 主 Agent、doc-reviewer、board-keeper | 已完成 | master 推送成功；对应自动部署成功；线上地址可访问且页面资源与游戏启动验收通过；最终记录推送后继续跟踪再次部署 | [发布归档](progress-history/2026-12-01-pages-release.md) | 发布：`0090aed`；文档：本记录提交 |

- AI 图标前缀需求记录：[图标设计阶段归档](progress-history/2026-12-01-ai-icons-design.md)。设计审查通过并独立提交 `e75d83d`；实现通过全量测试、构建、浏览器验证及最终代码复审，已独立提交 `718b80b`，详见 [图标完成归档](progress-history/2026-12-01-ai-icons-complete.md)。

- 本轮随机聊天气泡：[设计阶段归档](progress-history/2026-12-01-chatter-design.md)。设计及关联表情文档已审查、校验并独立提交 `3e5ac28`；实现已通过全量 57 项测试、严格构建、双尺寸真实浏览器验收及最终一致性补审，已独立提交 `d1cf7b6`，详见 [实现验收归档](progress-history/2026-12-01-chatter-validation.md) 与 [完成归档](progress-history/2026-12-01-chatter-complete.md)。

- 多策略 AI 需求记录：[设计阶段归档](progress-history/2026-12-01-ai-strategies-design.md)。设计已由 `doc-reviewer` 审查通过，Markdown 校验通过，已独立提交 `d181bbb`；实现自动验收、本地浏览器验收和代码复审通过，已独立提交 `8c64dd4`，详见 [实现验收归档](progress-history/2026-12-01-ai-strategies-validation.md) 与 [完成归档](progress-history/2026-12-01-ai-strategies-complete.md)。

- 本轮记录：[限时空投补给需求归档](progress-history/2026-12-01-supply-airdrop-design.md)。原空投设计已审查、校验并独立提交 `6ac31fe`；追加需求见 [盲盒炸弹与反馈归档](progress-history/2026-12-01-supply-airdrop-additions.md)。追加设计已提交 `ffcb84d`。实现自动与本地浏览器验收通过，最终一致性补审通过，代码已独立提交 `f0be5ec`；README 落地交互措辞及测试空场清理已同步，16 项专项复验通过。详见 [实现验收归档](progress-history/2026-12-01-supply-airdrop-validation.md) 与 [完成归档](progress-history/2026-12-01-supply-airdrop-complete.md)。

- 炮管瞄准记录：[炮管瞄准归档](progress-history/2026-12-01-tank-aiming.md)。设计已由 `doc-reviewer` 审查通过并独立提交 `50996f6`；实现已独立提交 `4c323d4`，代码与设计一致性审查及独立全量测试通过；README 补审通过，任务更新为“已完成”。最终 README、看板与归档以“优化炮管瞄准操作”单独提交文档。
- 炮管瞄准自动验收：`npm test` 的全部 9 个脚本通过，共 23 个测试项（15 个新增瞄准专项与 8 个原有脚本）；`npm run build`（含严格类型检查）与 `git diff --check` 通过。
- 键盘集成验收：`ui-state` 通过页面监听器模拟键盘事件，验证 Q / Esc 冻结 0.5 秒停留计时、空格命中，以及松键、失焦、重开状态清理。README 已同步新操作规则，Markdown 校验通过。本轮未做真实浏览器试玩。

以下为上一轮工程重构与推送的验收记录：

- 当前实现：单机源码已迁移至 `src/*.ts`，采用 ESM 与 `strict: true`；音频与页面按新布局整理，`dist/` 已忽略。旧多人项目已移除，新建单机 `package-lock.json`，README 已同步。
- 自动验收：主 Agent 已执行 `npm test`，8 个测试脚本全部通过；`npm run build`（含类型检查）通过。
- 补充验收：主 Agent 验证种子 `1/11/42/77` 各 7200 步（120 秒）新旧 Game 完整状态及全部配置值一致，4 个 MP3 哈希相同；浏览器构建页面开局、计时、Q 暂停、音频就绪及 4 个 MP3 HTTP 200 检查通过，页面错误和请求失败均为 0。截图：`/tmp/ai-tank-ts-preview.png`；测试日志：`/tmp/ai-tank-ts-tests.txt`。
- 独立审查：`doc-reviewer` 验证 3 个种子各 1200 步完整状态一致，源码一致性审查通过。
- 完成记录：实现已由 `doc-reviewer` 审查通过并提交 `5de7e64`（“重构为单机 TypeScript 工程”）；任务标记为“已完成”。README 与最终验收文档已以相同任务名单独提交 `52ba3c4`。用户本轮要求推送后，主 Agent 已同步至 GitHub `master` 并回读确认。
- 重构归档：[2026-12-01-single-game-layout.md](progress-history/2026-12-01-single-game-layout.md)。
- 推送结果：普通 `git push origin master` 已将远端从 `4020579` 推进至 `52ba3c41a0609a5ea246f3625e17fe31e206ce5a`，包含目录说明、设计、实现与最终文档提交；`git ls-remote` 回读与本地一致。推送记录已提交 `c3bdaf3` 并同步。

- 部署脚本任务设计已提交 `03898f4`，实现已审查通过并独立提交 `a42bb90`；当时完成本地验收，未执行远程部署。脚本归档：[2026-12-01-github-pages.md](progress-history/2026-12-01-github-pages.md)。
- 部署脚本验收：`actionlint 1.7.12` 通过；Node.js 22.13 下 `npm ci`、8 个测试及含严格类型检查的构建通过，日志为 `/tmp/ai-tank-pages-tests.txt` 和 `/tmp/ai-tank-pages-build.txt`。
- Pages 子路径验收：临时构建副本挂载 `/ai-tank/`，浏览器开局、计时、Q 暂停、音频就绪及 4 个 MP3 HTTP 200 检查通过，脚本样式无请求失败或页面错误；脚本 `/tmp/ai-tank-pages-browser-check.cjs`，截图 `/tmp/ai-tank-pages-preview.png`。`git ls-files dist` 为空，分支仅 `master`。

- 本轮发布：`master` 已推送至 `0090aed8d444c99cde4c84fa4f3fae0e4a516bed`，[Actions 运行 46567494224](https://github.com/jwk000/ai-tank/actions/runs/46567494224) 的测试、构建和部署全部成功；Node.js 22 下 23 个测试通过、0 失败。日志为 `/tmp/ai-tank-pages-release-actions.log`。
- 线上验收：[坦克大乱斗](https://jwk000.github.io/ai-tank/) 首页 HTTP 200，真实浏览器开局、计时、Q 暂停、音频就绪及 4 个 MP3 HTTP 200 检查通过；页面错误与资源失败均为 0。脚本为 `/tmp/ai-tank-pages-live-check.cjs`，截图为 `/tmp/ai-tank-pages-live.png`。
- 本次验收记录待提交推送，随后继续跟踪再次触发的自动部署；当前不登记第二次部署已完成。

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

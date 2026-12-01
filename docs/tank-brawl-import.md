# 坦克大乱斗源码迁移说明

> 本文记录首次迁移时的范围与验收。自 2026-12-01 起，当前分支规则以 [分支管理说明](branch-management.md) 为准：统一使用 `master`，保留原主分支与原型分支的全部提交。

> 目录重构后，游戏已提升至仓库根目录；下文的 `tank-brawl/` 路径仅表示首次迁移时的位置。当前结构见 [单机项目目录说明](single-game-layout.md)。

## 任务与范围

任务名：迁移坦克大乱斗源码到 GitHub。

将已完成的单机《坦克大乱斗》原型以未压缩源码形式加入现有仓库的 `tank-brawl/` 子目录。该原型独立运行，不接入原有多人客户端或服务器，不改变现有项目玩法和构建配置。原型规则和数值说明随源码保存在 `tank-brawl/README.md`，全部配置位于 `tank-brawl/dist/config.js`。

本地目标为 `~/ai-games/ai-tank/tank-brawl/`。远端为 `jwk000/ai-tank`，首次上传分支为 `tank-brawl-prototype`，基于已发布的 `origin/master`；迁移当时，本地 `master` 中尚未推送的旧项目提交保留原状。

## 交付文件

- `tank-brawl/dist/`：HTML、CSS、JavaScript 源码、配置和全部运行音频素材。此处是直接维护的源码目录，无构建步骤，必须纳入版本控制。
- `tank-brawl/tests/`：现有七个测试脚本。
- `tank-brawl/README.md`：玩法、操作、参数和启动说明。
- `tank-brawl/package.json`：声明独立的 CommonJS 模块边界，避免父项目的 ESM 设置影响原型测试；提供 `npm test` 入口，不新增依赖。
- `tank-brawl/.gitignore`：解除父仓库对该原型 `dist/` 的忽略，并忽略开发临时输出。

不复制旧 Git 元数据、生成服务原始响应、临时测试日志、部署凭据及压缩包。音频素材与内嵌音频脚本均随源码提交，离线运行不需要生成服务密钥。

## 启动与验收

进入 `tank-brawl/` 后，用浏览器打开 `dist/index.html`，或执行 `python3 -m http.server 4173 --directory dist`。测试使用 `node --test tests/*.test.cjs`。

验收标准：

1. 本地副本、发布工作区与原型源码的对应文件逐字节一致；迁移不重写既有实现。
2. 七个测试脚本全部通过。
3. Git 跟踪完整源码及音频，排除上述临时文件和凭据。
4. 仅将本次迁移提交推送到独立分支，远端提交与文件清单回读一致。
5. 文档一致性审查通过；进度看板与历史归档更新。

迁移不涉及玩法需求变更。迁移说明先经审查并提交，随后提交原型源码。

# GitHub Pages 联机接入与发布记录

- 日期：2026-12-04（北京时间）。
- 当前开发分支：`codex/multiplayer-local`。
- 负责 Agent：主 Agent、`doc-reviewer`、`board-keeper`。
- 设计任务：明确 GitHub Pages 联机接入方案，待验收。
- 实现任务：接入 GitHub Pages 与 ECS 联机服务，进行中。
- 发布任务：发布并验收 GitHub Pages 联机版本，待办。

## 范围与发布路径

用户要求 GitHub Pages 网站的联机服务也连接现有 ECS。Pages 保持 `https://jwk000.github.io/ai-tank/`，联机目标为 `wss://60.205.165.204/multiplayer`；ECS 来源白名单精确允许 `https://jwk000.github.io` 与 `https://60.205.165.204`，不包含项目路径。两个入口共用房间服务，不改变玩法。

[接入设计](../pages-multiplayer.md) 规定仅 Pages 主机使用指定 WSS，其他主机保持同源规则；本地开发代理保持兼容。GitHub Pages 与分支文档同步修订本轮 master 发布范围。

主 Agent 已检查远端 master `bec2b503` 为当前 HEAD 的祖先，远端仍为较早单机版本。计划发布已验收的联机版本及本次接入修改，推送前重新核对祖先关系，以快进方式整合并推送 master，保留开发分支，不强推；若分叉则重新检查，不直接覆盖。

## 三阶段验收

1. 设计：关联文档、看板与本归档经审查，Markdown 和差异检查通过后独立提交；再修改实现。
2. 实现：本地 HTTP、ECS HTTPS、Pages 地址选择测试；全量测试、类型检查和构建；更新 ECS 后双 Origin 同房间加入、开局和同步，非法来源拒绝、健康与版本一致性；审查后独立提交“接入 GitHub Pages 与 ECS 联机服务”。
3. 发布：检查祖先关系并快进推送，等待对应提交 Actions 成功；真实 Pages 与 ECS 两个页面同房间加入开局且无页面错误；记录实际部署提交与运行链接，最终审查后以“发布并验收 GitHub Pages 联机版本”独立提交文档并推送。

当前设计待验收，实现尚未登记验收通过，发布尚未执行；本地或 ECS 协议检查不代替线上 Pages 发布验收。

本轮仅部署工程管理，无新增玩法提示词；并行子弹轨迹调查及其玩法记录独立保留，不纳入本接入任务。

设计 commit：待提交；实现 commit：待提交；发布记录 commit：待提交。

## 设计完成与隔离工作区追加记录

- `doc-reviewer` 已通过 Pages 设计最终审查，五份 Markdown 校验和 `git diff --check` 通过，无阻塞。
- 设计已独立提交 `da28774`，提交名“明确 GitHub Pages 联机接入方案”，设计任务已完成。
- 同工作区的并行子弹轨迹调查已独立提交 `49e8778`；主 Agent 精确提交本任务五份设计文档后创建隔离工作区 `/Users/happyelements/ai-games/ai-tank-pages`，后续在 `codex/pages-ecs` 分支继续，避免与原工作区并行修改互相覆盖。
- 原调查看板及玩法记录独立保留；本接入任务仍无新增玩法提示词。
- 实现任务继续进行中，发布任务待办；尚未登记本次实现验收或线上 Pages 发布成功。

## 实现与 ECS 接入验收追加记录

以下依据主 Agent 提供的实际执行结果追加。

- 隔离工作区已完成 `npm ci`、全量 109 项测试和包含 TypeScript 检查的构建。
- ECS 切换至 `/opt/ai-tank/releases/20261204-ecs-pages`，远端 4 项客户端专项测试与构建通过，联机服务 active。
- 公网使用 Pages 和 ECS 两种 Origin 的客户端在房间 `C166B4` 创建、加入、开局、输入生效及双方快照一致、房主离开解散全部通过。
- 缺失 Origin、恶意 Origin、旧 HTTP Origin 三类来源继续被拒绝。
- 本地与 ECS 版本共 57 个文件 SHA256 一致。
- README 和 ECS HTTPS 文档已补充来源变更说明并通过校验。
- 实现任务运行验收已通过，待 `doc-reviewer` 最终审查与实现提交；发布任务转为进行中，尚未推送 master，GitHub Actions 及真实 Pages / ECS 浏览器验收尚未执行。
- 后续依次提交实现、独立提交文档，重新核对 master 祖先关系并快进推送，再等待 Actions 与真实浏览器验收。
- 本接入任务无新增玩法提示词。

## 实现最终审查追加记录

- `doc-reviewer` 已核对实现与上述验收证据并通过最终审查，允许客户端、服务模板和测试独立提交。
- “接入 GitHub Pages 与 ECS 联机服务”随同名实现提交完成，关联 commit 为本记录提交；文档随后独立提交。
- “发布并验收 GitHub Pages 联机版本”保持进行中，尚未推送 master，不宣称真实 Pages 发布或跨入口浏览器验收已通过。
- 本接入任务无新增玩法提示词。

## 实现提交回填

- 实现已独立提交 `b1cc654`，提交名“接入 GitHub Pages 与 ECS 联机服务”，实现任务已完成。
- 实现验收文档随后以同名独立提交，关联 commit 为本记录提交；上方“本记录实现提交”以实际 hash `b1cc654` 为准。
- 发布任务继续进行中；后续快进推送 master 并等待 Actions 和真实 Pages 跨入口验收。

## 线上发布与真实浏览器验收追加记录

- 三阶段前置提交：设计 `da28774`，实现 `b1cc654`，实现文档 `9aa41f7`。
- 隔离工作区已切换 master 并快进至 `9aa41f7` 后推送 origin master；原工作区保留 `codex/multiplayer-local`，并行调查内容未被覆盖，没有强推。
- [GitHub Actions 运行 47253869224](https://github.com/jwk000/ai-tank/actions/runs/47253869224) 对应提交 `9aa41f778efc4a035d9e65d25e3a679bb68f0d30`，测试构建耗时 48 秒、发布耗时 11 秒，全部 success。
- 线上 Pages 脚本 `./assets/index-HdDiQ-Fh.js` 与本机构建字节相同，包含 ECS WSS 地址。
- 真实 Chrome 的 Pages 页面创建房间 `900470`，ECS 页面加入；两个入口均显示 10 个席位、双方名字同步，房主开局后双方进入战斗。截图正常，双方 error / warn 日志均为空。
- 已清理验收房间并保留 Pages 首页；本次验收是实际线上 Pages 与 ECS 的浏览器联机验证。
- 发布任务必要运行验收已通过，待 `doc-reviewer` 最终审查与发布文档提交。最终文档以“发布并验收 GitHub Pages 联机版本”独立提交并推送；其同代码工作流由主 Agent 跟进，避免为记录后续文档工作流反复触发提交。
- 本部署任务无新增玩法提示词，并行调查记录独立保留。

## 发布最终审查与完成追加记录

- `doc-reviewer` 已通过发布任务最终审查，无阻塞；两份 Markdown 与差异检查独立通过，并独立核验 Actions 运行 `47253869224` 对应 `9aa41f7` 成功。
- “发布并验收 GitHub Pages 联机版本”随同名最终文档提交完成；已验收发布版本为 `9aa41f7`，最终文档关联 commit 为本记录提交。
- 主 Agent 随后推送最终文档并跟进其触发的同代码工作流；当前不预报该尚未执行工作流的结果，也不为末次文档 CI 循环新增提交。
- 本任务无新增玩法提示词，既有并行调查内容保留。

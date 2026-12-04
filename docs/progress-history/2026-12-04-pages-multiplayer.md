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

# 2026-12-01 · GitHub Pages 部署脚本归档

## 启动与设计记录

- 用户要求增加 GitHub 部署脚本。
- 设计任务“明确 GitHub Pages 部署方案”为“待验收”；实现任务“增加 GitHub Pages 部署脚本”为“进行中”。
- 主 Agent 已通过 GitHub API 只读确认仓库公开、Pages 已启用且 `build_type=workflow`；目标地址为 [GitHub Pages](https://jwk000.github.io/ai-tank/)。
- 方案使用 `master` 推送与手动触发、Node.js 22、安装测试构建、官方 artifact 上传与 Pages 发布；构建与发布分任务，采用最小权限、`github-pages` 环境及不取消进行中发布的并发规则。
- 保留 Vite 相对路径，验证 `/ai-tank/` 子路径；`dist/` 继续忽略，不建立 `gh-pages` 分支。
- 本轮仅增加脚本和完成本地验收，不推送或触发远程部署；尚未登记实现或验收完成。
- 详细验收见 [Pages 部署方案](../github-pages.md)。本归档后续仅追加。

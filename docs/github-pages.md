# GitHub Pages 部署方案

> 2026-12-04 追加：[Pages 共用 ECS 联机服务](pages-multiplayer.md) 将发布范围扩展至现有单机和多人版本，Pages 使用 ECS WSS。以下“仅单机、暂不推送”等内容属于首次部署阶段；本轮以追加设计和当前看板为准。

## 范围与入口

设计任务：明确 GitHub Pages 部署方案。

实现任务：增加 GitHub Pages 部署脚本。

为现有单机工程增加 `.github/workflows/deploy.yml`，将构建产物发布到 [GitHub Pages](https://jwk000.github.io/ai-tank/)。主 Agent 已通过 GitHub API 只读确认仓库为公开仓库，Pages 已启用且 `build_type` 为 `workflow`。

本轮只增加部署脚本并完成本地验收，不推送或触发首次远程部署。脚本可用不等同于远程部署已成功，交付记录必须区分二者。

## 工作流行为

- `master` 分支的 `push` 和手动 `workflow_dispatch` 触发工作流；手动选择非 `master` 分支时不发布。
- 构建任务使用 Ubuntu 与 Node.js 22，依次执行 `npm ci`、`npm test`、`npm run build`；现有 `build` 包含严格类型检查。
- 构建通过后，通过官方 Pages artifact action 上传 `dist/`。发布任务通过 `needs` 依赖构建任务，调用官方 `deploy-pages` 发布产物。
- 构建任务仅授予 `contents: read`；发布任务仅授予 `pages: write` 与 `id-token: write`，使用 `github-pages` 环境。
- 并发组使用 `pages`，`cancel-in-progress` 为 `false`，避免取消正在执行的发布。
- `dist/` 只作为构建产物上传，继续由 Git 忽略；不提交编译产物，也不创建 `gh-pages` 分支。

## 路径与本地验证

Vite 保留现有 `base: './'`，使生成资源使用相对路径，适配站点的 `/ai-tank/` 前缀。无需改动游戏玩法、素材或源码布局。

本地用 `/ai-tank/` 前缀模拟发布地址，检查页面、脚本、样式和音频资源能够加载，并验证浏览器能够进入游戏。

## 验收标准

1. 工作流 YAML 和 Actions 静态检查通过；触发条件、非主分支保护、任务依赖、权限与并发配置符合方案。
2. `npm ci`、`npm test` 与 `npm run build` 通过，保留现有 8 个测试脚本及严格类型检查。
3. 构建产物在模拟 `/ai-tank/` 前缀下资源完整、浏览器启动成功。
4. `dist/` 未被 Git 跟踪，不产生 `gh-pages` 分支；当前仅保留 `master`。
5. README、进度看板与归档说明当前验收范围，明确远程工作流本轮未运行。
6. `doc-reviewer` 审查通过，设计与实现分别提交，提交信息与任务名一致。

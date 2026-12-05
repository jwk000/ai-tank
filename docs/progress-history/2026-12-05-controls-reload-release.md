# 独立操作与三段装填新版发布记录

## 用户要求与任务起点

日期：2026-12-05。用户追加要求合并到 `master` 并推送，更新线上网站，再重新打包 APK 上传 GitHub Release。这是工程管理要求，无新增玩法提示词；此前 P54～P56 的原话与来源保持原记录。

工作区：`/Users/happyelements/ai-games/ai-tank`。主 Agent 核实起点为干净分支 `codex/controls-reload`，实现代码 `1df3019`、验收文档 `6ec42e1`；`master` 与 `origin/master` 同为 `77acfbb`，没有分叉。此前最新 Android Release 为 `android-v1.0.2`。

## 计划范围

发布方案见 [新版网站与 APK 发布方案](../controls-reload-release.md)。拟发布 Android `1.0.3` / versionCode `4`，沿用原签名，更新 README 下载链接与二维码，保留旧 Release。网站覆盖 GitHub Pages 与 ECS `60.205.165.204`，前端和后端必须同版；ECS 当前发布目录为 `/opt/ai-tank/releases/20261204-combat-dash-545823f`，首次检查 2567 无已建立连接。准备独立发布目录后，切换前重新核对目录、服务与在线连接，再原子切换并保留旧目录回滚。

## 任务状态

- “明确新版网站与 APK 发布方案”：进行中，等待设计完成、文档检查和 `doc-reviewer` 审查后独立提交。
- “发布独立操作与三段装填新版”：待办，等待设计提交后执行。

尚未开始发布；首次无连接检查不替代最终切换前复查，不预报 Pages、ECS 或 APK 发布成功。

## 验收要求

核对 `master` 合并与推送、Pages 工作流成功和公开脚本一致，ECS 前后端同版、服务健康及公网联机；Android 完成签名 release 构建、版本与打包 assets 检查，GitHub Release 正式上传后公开回下载并校验 SHA，README 与二维码对应新版本。设计、实现与最终记录分别按规范审查提交，发布证据逐步追加于本文件，不覆盖历史阶段。

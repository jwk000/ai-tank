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

## 发布设计完成

设计已由 `doc-reviewer` 审查通过，并以统一任务名“明确新版网站与 APK 发布方案”独立提交 `a4c55d7`；本名称覆盖初始阶段未留空格的任务名。看板设计任务更新为“已完成”，发布总任务“发布独立操作与三段装填新版”更新为“进行中”。

## Android 1.0.3 构建验收

新增实现子任务“构建 Android 1.0.3 发布包”，用于独立提交版本与验收脚本，发布总任务仍为进行中。主 Agent 回传以下本地产物证据：

- 全量 128/128 测试、严格构建、`assembleRelease` 与 `lintRelease` 成功；Android lint 为 0 error / 5 warning。
- APK 签名有效，证书与已发布 1.0.2 一致；对照旧 APK 的 SHA 与 GitHub 元数据匹配。
- `aapt` 检查版本为 1.0.3 / versionCode 4，包名、minSdk 23 / targetSdk 36、横屏与非 debug 均符合预期。
- 打包的 7 个 assets 与本地 `dist` 完全一致。APK 大小为 1,539,093 字节，SHA256 为 `168841c28a70e26d52919e438bbdf6da78ffac6f1c878cb38ea942806882f3e3`。
- 当前无已连接设备或 AVD，未做 Android 原生运行验收。验收脚本同步本次仅通过语法检查并待源码最终审查，真实 UI 使用 CUA；上一实现阶段两种尺寸的本地 Chrome 验收已通过，不能据此声明原生运行通过。

当前版本源码正由 `doc-reviewer` 最终审查，构建子任务标为“待验收”，实际源码提交后再关联 hash 并完成。README 和二维码等待 Release 上线后更新，本记录不预报公开上传、下载或线上部署成功。本阶段无新增玩法提示词。

## Android 构建子任务完成

主 Agent 回传：APK 构建子任务源码最终审查已通过，版本与验收脚本以任务名“构建 Android 1.0.3 发布包”独立提交 `c44c324`。构建、lint、签名、版本、assets 和 SHA 证据沿用上方已验收结果，看板子任务更新为“已完成”并关联实际 commit。

发布总任务仍为“进行中”。ECS 新目录 `/opt/ai-tank/releases/20261205-controls-reload-c44c324` 已上传，正在远端安装依赖、测试和构建；尚未切换线上，不能将上传成功视为部署成功。当前两份阶段文档待 `doc-reviewer` 只读复核后，以“构建 Android 1.0.3 发布包”另行独立提交，随后主 Agent 获取干净工作区并快进 `master`。未预报分支快进、推送、Pages、ECS 切换或 GitHub Release 成功，无新增玩法提示词。

## 网站发布与公网验收

主 Agent 已将 `master` 快进并推送至 `71367cf646d53518ed81d39657bbd1744912c411`，[Pages 运行 47495917060](https://github.com/jwk000/ai-tank/actions/runs/47495917060) 成功。ECS 已在空闲检查通过后原子切换，当前目录为 `/opt/ai-tank/releases/20261205-controls-reload-c44c324`，旧目录 `/opt/ai-tank/releases/20261204-combat-dash-545823f` 保留用于回滚；服务为 active，健康检查 online。

公网新版协议脚本日志 `/tmp/ai-tank-1.0.3-live.log` 验证成功：ECS 与 Pages 双 Origin、独立移动和瞄准、50 米射程、三发各自独立 3 秒冷却、第四发拒绝、冷却恢复、冲刺以及房间清理。CUA 两网页共同开局通过，error / warn 日志为空；844×390 横屏画面已核对仅冲刺按钮与三段装填环。本发布阶段未重新验证 640 尺寸，不将先前本地结果表述为本次公开网站的尺寸验收。

## Android 1.0.3 公开发布

[android-v1.0.3 Release](https://github.com/jwk000/ai-tank/releases/tag/android-v1.0.3) 已公开，target 为 `71367cf`，APK 大小 1,539,093 字节，SHA256 为 `168841c28a70e26d52919e438bbdf6da78ffac6f1c878cb38ea942806882f3e3`；`SHA256SUMS` 已上传。README 下载与二维码已由主 Agent 更新至 1.0.3，并完成独立二维码解码。旧 Release 保留。

公开网站资源与 APK / SHA 清单下载回读正在进行，本段不提前声明回下载一致。仍无已连接 Android 设备或 AVD，未做原生运行验收。

## 发布完成前状态

发布总任务更新为“待验收”，待公开资源及下载回读、最终文档审查通过后完成，以任务名“发布独立操作与三段装填新版”提交最终文档。最终文档推送会再次触发 Pages，主 Agent 将跟进最终 SHA 对应工作流，不预报成功，也不为把提交写入自身而循环提交。无新增玩法提示词，本阶段为工程发布工作。

## 公开回读与最终服务复核

主 Agent 补充最终回读证据：Pages 与 ECS 各全部 6 项 JS / CSS / 音频文件均与本地构建逐字节一致；Release 的公开 APK 与 `SHA256SUMS` 均已回下载，与本地产物逐字节一致，APK SHA256 再次确认是 `168841c28a70e26d52919e438bbdf6da78ffac6f1c878cb38ea942806882f3e3`。README、操作设计、Android 方案及发布设计的 Markdown 检查与 `git diff --check` 通过。

最终服务复核确认 ECS current 仍为新目录，ai-tank 与 nginx 均 active，健康检查 online，2567 无已建立的测试连接。`gh release list` 确认 1.0.3 为 Latest，1.0.0、1.0.1、1.0.2 全部保留。

以上结果补齐上方“公开回读进行中”的待办。发布总任务暂保留“待验收”，仅等待最终文档审查与提交；最终文档 SHA 的 Pages 工作流尚未产生，不声明其成功。主 Agent 将在最终文档提交推送后跟进对应工作流，避免把旧 SHA 的成功用作新提交的发布证据。

## 发布验收收尾

`doc-reviewer` 已独立核对公开发布证据与入口通过，公开回读及服务清理检查已全部完成。主 Agent 确认发布验收完成，看板更新为“已完成”，最终看板与本归档复核后以任务名“发布独立操作与三段装填新版”随本提交落盘。

最终文档提交尚未推送，后续该 SHA 的 Pages 工作流由主 Agent 继续跟进；当前成功证据仍只属于 `71367cf` 对应运行，不预报新运行成功。本轮无新增玩法提示词，未做 Android 原生运行，旧版本与 ECS 回滚目录均保留。

## 最终文档总审通过

主 Agent 回传 `doc-reviewer` 总审通过：看板与发布归档的最终状态、公开证据和未验证边界一致。发布任务已完成，最终记录以同名任务提交并推送；最终文档 SHA 对应 Pages 仍由主 Agent 在推送后继续跟进，本归档不提前声明该运行成功。

# Android 打包与最新主线合并记录

## 合并范围

日期：2026-12-04。任务：合并 Android 打包与最新主线。

- 工作区：`/Users/happyelements/ai-games/ai-tank-android`，分支 `codex/android-apk`。
- 共同基线：`023bacd`。
- Android 一侧：`d72af4a`，包含设计 `702f8ff`、实现 `f947bd0` 及独立验收文档。
- 本地主线一侧：`master` 的 `90bb0b0`，包含战场信息面板设计 / 实现 / 验收、联机分支本地合并删除与微信发布咨询记录。
- 主 Agent 发起普通 `git merge master --no-commit --no-ff`；本次保留双方提交历史，不强制推送。

## 冲突整理

冲突限于 `docs/PROGRESS.md` 与 `docs/gameplay-prompts.md`。`board-keeper` 整理看板，保留 Android 三项任务与主线战场面板、分支整理、微信咨询任务及历史说明；主 Agent 整理玩法提示词。P47 / S14 属于主线战场面板，P48 / P49 / S15 属于 Android 触控与横屏，均须保留原文与来源。

原有设计和验收历史归档不改写。本次发布任务进入“进行中”，不等同 GitHub Release 或下载链接已经发布。

## 验收状态

合并任务当前为“待验收”。须在合并结果上通过 119 项自动测试、TypeScript / Vite 构建、横屏触控与面板浏览器验证，以及 `doc-reviewer` 一致性审查后，才能提交并标记完成。Android release 产物如基于合并结果重建，仍须验证签名、manifest 和内置 assets 一致性。

当前合并尚未提交，尚未推送；GitHub Release 发布、公开下载哈希和二维码一致性由后续发布阶段单独验收。未做 Android 真机 / 模拟器运行验收的边界继续保留，桌面浏览器不能替代此项。

## 首次组合检查与第二次合并

首次合并在 640×360 浏览器截图中发现触控按钮遮住 HUD 第 3～6 名排行，组合验收未通过，`doc-reviewer` 要求修复后补验。为执行文档先行，主 Agent 保存整理后的看板与玩法记录至 `/tmp/ai-tank-android-merged-PROGRESS.md`、`/tmp/ai-tank-android-merged-prompts.md`，随后中止未提交合并。

低高度紧凑 HUD 方案已通过设计审查和文档校验，独立提交 `f9b41f0`（“明确 Android 紧凑战场面板适配”），规定保留六名排行、三项倒计时与数据规则，HUD 与右下触控区至少相隔 4 CSS 像素。设计见 [Android 方案](../android-apk.md)，过程见 [紧凑设计归档](2026-12-04-android-compact-design.md)。

第二次普通合并以 `f9b41f0` 与主线 `90bb0b0` 为双方，共同基线仍为 `023bacd`。主 Agent 已恢复合并后的看板和玩法记录，并按已提交设计修改低高度 CSS；浏览器脚本加入至少 4 CSS 像素间距和六名排行完整显示断言，当前正在复验。合并任务继续为“待验收”，尚未提交、尚未推送，不预报复验结果。以上追加覆盖前文首次合并时的当前状态，原经过保留。

## 第二次合并验收通过

合并结果通过 119 项自动测试、TypeScript / Vite 构建，以及 640×360、844×390、1280×800 三尺寸横屏检查。紧凑布局新增的 HUD 与触控区至少 4 CSS 像素间距、六名排行完整显示断言全部通过，日志为 `/tmp/ai-tank-android-compact-browser.log`。

`doc-reviewer` 已目视核对新截图，最终合并代码与文档一致性审查通过。合并任务更新为“已完成”，关联 commit 为本记录提交，主 Agent 随即执行 merge commit。当前尚未推送，也尚未发布 GitHub Release；下载 APK 哈希和二维码校验仍由发布阶段完成。此追加更新前文的“正在复验 / 待验收”状态，保留完整处理经过。

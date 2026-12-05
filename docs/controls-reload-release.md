# 独立操作与三段装填新版发布

日期：2026-12-05。

设计任务：明确新版网站与 APK 发布方案。

发布任务：发布独立操作与三段装填新版。

## 范围

用户明确要求合并到 master 并推送、更新线上网站、重新打包 APK 上传 GitHub Release。本轮属于工程发布，无新增玩法提示词；玩法沿用 [操作与装填设计](controls-reload.md) 的 P54～P56。

- 将已审查、验收的 `codex/controls-reload` 普通合并或快进至 `master`，保留已有历史，不强制推送，不删除其他工作区或分支。
- GitHub Pages 与 ECS 网页、ECS 联机服务均更新为本轮版本。新版输入字段及弹位快照不兼容旧客户端，发布时前端与服务端同步升级，现有页面需要刷新；不把静态站成功当作联机服务成功。
- Android 使用现有原生容器与仓库外签名配置，升级为 `1.0.3` / versionCode `4`，包名和签名不变，保留已发布的 `1.0.0`～`1.0.2`。
- Release tag 为 `android-v1.0.3`，产物为 `ai-tank-1.0.3.apk`、`SHA256SUMS.txt`。README 下载链接和二维码指向相同版本；二维码在本地生成并独立解码检查。
- 同步现有 Android 浏览器验收脚本中的旧三按钮与全屏移动断言，使其反映左右双摇杆、松手发射、单冲刺按钮和手机网页触控入口；本轮真实浏览器操作采用可用的受控浏览器工具，清楚记录脚本与实际运行证据。

## 发布流程

1. 设计审查及文档检查通过后独立提交，再升级 Android 版本并更新验收脚本、下载入口与二维码。
2. 全量测试、严格构建、Android release 构建及 lint；验证签名与前版证书一致、manifest 版本 / 横屏 / 非调试属性、APK 内置网页与本次 dist 逐文件哈希一致。
3. ECS 先上传至新目录 `/opt/ai-tank/releases/20261205-controls-reload-<源码短哈希>`，独立安装依赖、测试、构建；记录旧 current 目标。在无在线连接时原子切换 current 并重启，保留旧目录可回滚；如有在线连接，等待空闲再切换，不强制中断用户对局。
4. 合并并推送 master，跟进对应 SHA 的 Pages 工作流；验证公开首页脚本、CSS、音频与本地产物，ECS HTTPS 健康与静态资源、两种网页 Origin 的 WSS 同房间及新版输入 / 弹位状态。
5. 从已推送且验收通过的提交创建 Release，上传本地签名产物；下载公开资产复核 SHA256、校验文件和 README / 二维码链接。
6. 最终更新看板与历史，审查后独立提交并推送；若末次文档推送再次触发 Pages，跟进到实际完成。

## 验收标准

- master 包含本轮实现，远端 SHA 回读一致；Pages 对应最终推送 SHA 的工作流成功。
- 全量 npm test、npm run build、Markdown 与差异检查通过；APK assembleRelease 和 lintRelease 无错误。
- 包名 `io.github.jwk000.aitank`、versionName `1.0.3`、versionCode `4`、sensorLandscape、非 debuggable、签名有效且证书与 1.0.2 一致；assets 与 dist 全量一致。
- Pages 与 ECS 下载的 JS / CSS 与本地 SHA256 一致，ECS 健康通过；公网双客户端使用新独立瞄准字段、三弹位快照及三秒装填通过。
- 受控浏览器检查线上页面、手机布局及联机入口无脚本错误。无 Android 设备 / AVD 时明确未做原生运行验收，不以桌面浏览器替代。
- GitHub Release 公开 APK 和 SHA256SUMS 可下载且一致；README 下载地址与二维码解码内容一致，旧 Release 保留。
- doc-reviewer 审查通过，board-keeper 更新当前快照并追加历史，设计与实现 / 最终文档分别提交。

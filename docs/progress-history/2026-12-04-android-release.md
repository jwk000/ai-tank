# Android APK 正式发布记录

## 最终交付

日期：2026-12-04。任务：发布 Android APK 并更新下载入口。最终版本为 `1.0.1` / versionCode `2`，手机横屏，包含多指浮动双圆摇杆、圆形图标扇弧按钮，以及可向屏幕边缘收起 / 查看状态面板。单机资源随包，联机使用现有公网 WSS。

[1.0.1 Release](https://github.com/jwk000/ai-tank/releases/tag/android-v1.0.1) 已正式发布，非草稿、非预发布；tag 对应提交 `de983ed`，实现源码为 `3d2ea8f`。下载文件：

- [ai-tank-1.0.1.apk](https://github.com/jwk000/ai-tank/releases/download/android-v1.0.1/ai-tank-1.0.1.apk)，1,538,417 字节。
- [SHA256SUMS.txt](https://github.com/jwk000/ai-tank/releases/download/android-v1.0.1/SHA256SUMS.txt)。

APK SHA256：

```text
00d2174434da204ab6b71839948877094fe86496869b833a8690d969ac61fbb6
```

主 Agent 公开下载 APK 与 SHA 清单，均与本地文件 `cmp` 完全一致；GitHub asset digest 与上述 SHA256 相符。

## 保留的首版

[1.0.0 Release](https://github.com/jwk000/ai-tank/releases/tag/android-v1.0.0) 保留，tag 对应 `1d3267c`，APK 为 1,537,954 字节，SHA256：

```text
3baf5587609dc6cb578d8da4b99a9243d5297d8ec2094e3c8e6ba53dc80cc81a
```

首版的公开 APK 与 SHA 清单也已比较一致。两版签名证书摘要相同；新版 versionCode 从 `1` 提升到 `2`，保留后续覆盖升级条件。浮动摇杆与扇形按钮属于 `1.0.1` 新增内容，不反向声称首版已具备。

## 最终验证

- 全量 120 项测试、TypeScript / Vite 构建通过。
- 原生 release 构建、Android lint、APK 签名验证、manifest 与内置 assets 一致性检查通过。
- Chrome 三种横屏尺寸验证浮动摇杆落点、方向和多指、圆形图标扇弧按钮、HUD 间距与六名排行；状态面板隐藏 / 查看、会话保留、Q 恢复、Space 不透传及 reduced-motion 检查通过。
- Chrome 模拟 APK 的本地 HTTPS 来源，离线资源加载与公网 WSS 联机复验通过；这是浏览器环境模拟，不是 Android WebView 实机运行结论。
- README 更新为 `1.0.1` 直链、Release 链接及本地二维码 PNG；二维码独立解码与 APK URL 一致。旧分支说明及“10 个测试脚本”描述已修正。
- 代码、设计、玩法记录及阶段验收经过独立审查；最终 README、看板和发布归档由 `doc-reviewer` 完成文档审查后提交。

## 提交与主线同步

发布任务在看板标记“已完成”，随本记录提交和普通快进推送生效。主 Agent 已确认本地 `master` 当前为 `90bb0b0` 且工作区干净，可以快进；完成文档提交后将普通快进并推送，保留开发分支，不删除其他分支。记录写入时尚未登记这一最终推送结果，也不预报推送触发的 Pages 工作流成功；主 Agent 后续单独核对。

本轮不修改 ECS 部署。APK 的公开发布成功与默认分支推送、Pages 网页部署分别判断，不互相替代。

## 来源与验证边界

本轮玩法提示词为 P48～P51 共四条，来源 S15，依次是加入触控、手机横屏、状态面板收起、浮动摇杆与扇形图标按钮。原文、提问上下文、聊天与消息 ID 均由主 Agent 核对并追加记录；工程分支及发布问题不作为玩法提示词。

本机无已连接 Android 设备和已配置 AVD，本轮未进行 Android 真机 / 模拟器安装运行验收。Chrome 及签名 / manifest / assets 检查不能替代设备体验；系统 WebView 兼容、实际触摸手感和设备性能仍需安装后验证。

## 用户追加 P52 后继续交付

在上述 `1.0.1` 正式发布后，用户追加 P52：“扇形布局紧凑一些，靠近右下角对称摆放”。来源 S15、消息 ID `01a23fc7-105b-7fd2-9742-294f4c0c5553` 已由主 Agent 核对。

总发布任务因此恢复“进行中”，最终版本改为 `1.0.2` / versionCode `3`，保留 `1.0.0` 与 `1.0.1` 已发布事实与下载。新版需设计、实现、重新打包和发布验证，README 与二维码再切换到最终版本，最终主线提交推送也尚未执行。前文“最终交付 / 已完成”是 P52 追加前的阶段状态，此处追加更新其时效，不覆盖旧发布记录。本轮提示词增加为 P48～P52 共五条。

## 最终 1.0.2 正式发布

在追加 P52 紧凑对称按钮和 P53 状态面板方向三角形后，最终交付 `1.0.2` / versionCode `3`。[正式 Release](https://github.com/jwk000/ai-tank/releases/tag/android-v1.0.2) 已发布，非草稿、非预发布，tag 与源码为 `15e82f1`。

- [ai-tank-1.0.2.apk](https://github.com/jwk000/ai-tank/releases/download/android-v1.0.2/ai-tank-1.0.2.apk)，1,538,491 字节。
- [SHA256SUMS.txt](https://github.com/jwk000/ai-tank/releases/download/android-v1.0.2/SHA256SUMS.txt)。

最终 APK SHA256：

```text
d555a3dbedeb6df968d3fe72e8a8ddd9797ecac73c9dc5814ef4cfdc53fbba94
```

主 Agent 已公开回下载 APK 与 SHA 清单，两者均与本地 `cmp` 完全一致，GitHub asset digest 也与上述 SHA256 相符。`1.0.0` 和 `1.0.1` 旧版本继续保留，三版证书摘要一致。

最终 native release 构建、lint、签名、与旧版证书一致性、7 个内置 assets 与本次构建一致性、manifest 的 versionCode 3 / 横屏 / 非 debuggable 检查全部通过。全量 120 项测试、TypeScript / Vite 构建与三尺寸浏览器检查通过，包含浮动摇杆、多指、紧凑对称按钮、三角形方向 / 点击区 / 数字间距和既有状态面板收起恢复交互。

Chrome 模拟 APK 本地 HTTPS 来源，最新版本的离线单机，以及公网 WSS 建房、补 AI、开火和退出复验通过；这仍是浏览器环境验证。紧凑布局设计 / 实现为 `42619d3` / `fe6038b`，方向三角形设计 / 实现为 `fe5a29e` / `15e82f1`，代码与文档审查均通过。

README 下载链接和本地 PNG 已更新至 `1.0.2`，二维码独立解码与最终 APK URL 一致，相关发布文档审查通过。总发布任务最终为“已完成”，随本记录落盘及主 Agent 执行本地 `master` 普通快进推送生效；保留开发分支，不删除其他分支。本记录不预报尚待执行的最终推送结果或后续 Pages 工作流成功，也不改动 ECS 部署。

本轮最终提示词为 P48～P53 共六条，均为来源 S15，原文和消息来源已核对。未进行 Android 真机 / 模拟器安装运行验收的边界仍然有效，浏览器与静态产物验证不能替代 Android WebView 实机体验。以上最终追加更新前文阶段性的“待 1.0.2 / 进行中”状态，旧版发布与处理经过保留。

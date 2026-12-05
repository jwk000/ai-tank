# Android APK 打包与发布

> 2026-12-05 规则更新：操作、手机左右摇杆、冲刺输入、三弹位装填与显示以 [独立移动瞄准与三段装填](controls-reload.md) 为准；当前发布为 `1.0.3` / versionCode `4`，发布范围、下载链接与验收以 [新版网站与 APK 发布](controls-reload-release.md) 为准；下文 1.0.2 发布及相关旧规则保留为历史，其余规则继续适用。


## 目标与范围

任务：明确 Android 横屏触控与 APK 发布方案；实现 Android 横屏触控与 APK 打包；发布 Android APK 并更新下载入口。

用户要求将游戏打包为 Android APK，上传 GitHub Release，并在 README 提供下载链接和二维码；追加确认加入触控按钮、手机横屏游玩。基于已发布提交 `023bacd`，在独立 `codex/android-apk` 工作区开发，避免纳入其他任务的未提交修改。发布前可合并其他任务已经验收的提交，并重新测试。

## Android 容器

- 原生 Java Activity 与 AndroidX WebKit 的 WebViewAssetLoader，内置 Vite `dist/` 全部文件，单机离线运行。禁止 `file://` 跨域放开、JavaScript 原生桥及忽略 SSL 错误。
- WebView 仅拦截本站 `https://jwk000.github.io/ai-tank/` 下路径到 APK assets，缺失资源返回错误，不回源下载游戏代码；页面内导航限制在该范围。使用现有 Pages 来源与 WSS 路由连接公网多人服务，不更改服务器配置。
- 包名 `io.github.jwk000.aitank`，显示名“坦克大乱斗”，最低 Android 6.0（API 23），compile / target SDK 36。使用设备当前 Android System WebView；较旧 WebView 需要更新。
- Activity 使用 `sensorLandscape` 横屏，支持左右横屏；沉浸显示、刘海安全区适配。Android 16 大屏设备可能忽略方向约束，页面也应能显示；本轮手机横屏为必需项。
- 开启 JavaScript、DOM storage 与 INTERNET 权限，禁用文件和内容访问、明文网络与 WebView 远程调试。后台暂停 WebView 并触发失焦清空输入；前台恢复。系统返回键映射现有 Esc（单机暂停 / 联机房间）。
- 发布非 debuggable 的签名 release APK，本轮版本 `1.0.2` / versionCode `3`（已发布的 `1.0.0` 与 `1.0.1` 保留）；签名密钥和密码保存在仓库外的本机私有目录，不提交。后续更新沿用密钥并提升 versionCode。
- Gradle 8.13、AGP 8.13.1、JDK 17～23；仓库提供 Gradle Wrapper 和打包命令。每次打包先构建网页，再同步生成的 assets，避免使用过期文件。构建目录、APK、local.properties、密钥不提交 Git。

## 横屏触控

- APK 通过 URL 查询参数 `android=1` 启用触控层；普通网页保持原键盘操作和布局。
- 根据 P51，移动改为浮动摇杆：按住屏幕任意非 UI 战场位置（包括左右两侧）时，以首次触点为中心显示大圆和小圆；首次按下保持中立，拖动后按八方向移动，中心死区松开方向。没有手指控制移动时不显示摇杆。
- 外圈为黑色半透明大圆，内圈为白色半透明小圆；小圆跟随手指，并限制在大圆内部可滑动范围，手指超出外圈仍按方向持续移动。触点靠近边缘时允许圆圈被屏幕裁切，中心仍保持原始落点，不因边缘自动偏移或自动移动。
- 仅首个战场触点控制摇杆，第二个战场触点不抢占；摇杆松手、取消、失焦、开面板或失去捕获时隐藏并释放输入。UI 按钮、菜单、可见 HUD 状态区域不会激活摇杆；指针捕获后的拖动可越过 UI，直到松手或取消。
- 右侧“开火”“冲刺”“瞄准”均为圆形图标按钮：炮弹、闪电、准星图标，保留中文 aria-label 和 title。根据 P52，按钮区缩为 144×100 CSS 像素，靠右下角，距右侧和底部各 12 CSS 像素或对应安全区（取较大值）；三个圆统一为 56 CSS 像素。准星位于上方居中，冲刺与开火位于下方左右对称，侧边圆心到中轴的水平距离均为 44 CSS 像素，上方圆心比下方高 44 CSS 像素；形成紧凑对称的上拱扇弧。按钮互不重叠，点击区域仍大于 44 CSS 像素。开火 / 冲刺每次按下触发一次；按住瞄准同时拖动摇杆，复用 Alt + 方向键的原地转炮行为。
- 支持多指同时移动、瞄准、开火和冲刺；指针捕获保证拖出按钮再抬手不会粘键。指针取消、捕获丢失、页面失焦、隐藏和打开面板时全部释放。
- 触控层复用现有键盘事件入口，保留原移动、装弹、冲刺冷却和单机 / 联机暂停语义。新对局与面板状态转换不遗留输入。
- 操作层仅在战场显示，左上“暂停 / 房间”映射 Esc，现有战场数据按钮继续使用；菜单、房间及数据面板显示时隐藏操作层。观战时可继续点击战场切换目标。
- 按钮不遮挡中心战场，保留至少 44 CSS 像素点击范围，适配 640×360、844×390 手机横屏及 1280×800 平板。首页、房间及设置面板可在低高度横屏内滚动。
- 合入最新主线的右上 HUD 后，Android 高度不超过 450 CSS 像素时缩紧倒计时和排行榜行距，保留三项倒计时及默认六名排行、分数与点击穿透；HUD 位于顶部按钮下方，底部至少与右下操作区相隔 4 CSS 像素。只调整 APK 布局，不更改数据规则。

## 发布与下载

- Tag 使用 `android-v1.0.2`，GitHub Release 上传 `ai-tank-1.0.2.apk` 与 `SHA256SUMS.txt`；发布说明包括版本、系统要求、触控方式、离线 / 联机差异及验证边界。
- README 的版本固定直链指向上述 APK；二维码编码同一条下载 URL，PNG 提交至 `docs/assets/android-download-qr.png`，无需第三方二维码服务。提供 Release 页面链接和安装提示。
- 发布代码和 README 推送至 GitHub；合并默认分支时保留并发任务提交，不强推。不改动 ECS 部署。

## 验收标准

1. 全量 `npm test`、TypeScript 与 Vite 构建通过；触控自动测试覆盖方向、死区、浮动落点与范围限制、非 UI 过滤、多指不抢占、开火 / 冲刺单次触发、瞄准和异常释放。
2. 构建页面自动验证横屏菜单可访问、触控可开局 / 移动 / 开火 / 冲刺 / 暂停恢复，无页面脚本错误；普通网页不出现触控层；最新 HUD 与右下触控区不重叠，三项时钟及六名排行完整显示；左右非 UI 区均可唤出摇杆，松手消失，圆形图标与紧凑对称扇形布局正确；验证三按钮等径、两侧同高且关于准星中轴对称、非安全区下按钮区距右/下均为 12 CSS 像素。
3. `assembleRelease` 成功，`apksigner verify` 通过，APK manifest 确认包名、版本、横屏、非调试与 SDK；内置 assets 与本次 `dist/` 逐文件哈希一致。
4. 如有可用 Android 设备或模拟器，执行安装启动检查；无设备时明确记录“未做 Android 真机 / 模拟器运行验收”，不能以桌面浏览器替代该结论。
5. Release 公开下载成功，下载 APK SHA256 与本地产物一致；二维码解码与 README 的 APK 链接完全一致。
6. 设计与实现分别经过 doc-reviewer 审查、独立提交；board-keeper 更新看板及追加归档，完整记录本轮触控与横屏提示词来源。

## 参考

本地 HTTPS 资源加载采用 [Android 官方本地内容指南](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content) 的 WebViewAssetLoader 方式。

## 本地重新打包

先安装 Node.js 22.12+、JDK 17～23、Android SDK 36 与 Build Tools，并执行 `npm ci`。不要使用 JDK 25 运行本项目固定的 Gradle 8.13。

首次发布时使用 JDK 的 `keytool -genkeypair` 生成自己的 RSA 签名密钥，将密钥及属性文件放在仓库外。后续版本必须备份并复用原密钥，不能重新生成，否则无法覆盖安装。

默认读取 `~/.config/ai-tank/android-signing.properties`，也可用 `AI_TANK_SIGNING_PROPERTIES` 指定绝对路径。属性字段如下，所有占位值都需替换成实际值，文件及密钥权限设为 `600`：

```properties
storeFile=/绝对路径/android-release.jks
storePassword=密钥库密码
keyAlias=ai-tank
keyPassword=密钥密码
```

本机可使用 Android Studio 自带 JDK 21，构建命令为：

```bash
npm ci
JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home' \
ANDROID_HOME="$HOME/Library/Android/sdk" npm run android:build
```

其他机器将 `JAVA_HOME` 与 `ANDROID_HOME` 替换为实际目录，也可在忽略的 `android/local.properties` 中填写 `sdk.dir=/Android/SDK/绝对路径`。产物为 `android/app/build/outputs/apk/release/app-release.apk`。Gradle 将本次网页产物同步到构建目录中的 assets；不要手动维护一份网页副本。

可重复检查：

```bash
npm test
JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home' \
ANDROID_HOME="$HOME/Library/Android/sdk" android/gradlew -p android :app:lintRelease
# 先启动 npm run preview -- --port 4182；Playwright 为独立验收工具，不是游戏运行依赖。
PLAYWRIGHT_MODULE=/已安装的/playwright/绝对路径 node scripts/check-android-ui.cjs
```

二维码编码的固定下载链接为 `https://github.com/jwk000/ai-tank/releases/download/android-v1.0.2/ai-tank-1.0.2.apk`；PNG 由本地二维码编码库生成，并使用独立解码库回读核对，不向外部二维码服务提交数据。

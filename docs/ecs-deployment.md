# ECS 网页与联机服务部署

> HTTPS 追加设计（2026-12-04）：用户要求升级为 HTTPS，[ECS HTTPS 与证书续期](ecs-https.md) 覆盖本文首次 HTTP 部署的入口、来源和证书配置。首次部署记录保留；当前实施和验收状态以看板为准。

## 范围与现状

设计任务：明确 ECS 公网部署方案。实现任务：部署 ECS 联机服务器。

用户选择将网页和联机服务一起部署至 `60.205.165.204`，系统为 Alibaba Cloud Linux 3.2104 LTS 64 位。本方案追加于 [多人联机设计](multiplayer.md)，将部署范围从本机扩展至单台 ECS，不改变玩法。2026-12-04 已通过用户提供的 ED25519 指纹核验并成功使用专用密钥登录；私钥不进入仓库。

## 部署结构

- Nginx 监听 HTTP `80`，提供 `dist/` 静态网页；玩家通过 `http://60.205.165.204/` 访问。
- `/multiplayer` 使用 HTTP/1.1 Upgrade 转发至 `127.0.0.1:2567`，保留浏览器 Origin；`/health` 转发至服务端健康接口。WebSocket 读取超时为 75 秒，服务端已有心跳保持连接。
- Node.js 使用满足项目 `>=22.12.0` 要求的受支持版本，继续通过 `npm run server` 启动，安装依赖时保留运行所需的 `tsx` 开发依赖。
- systemd 以独立的 `ai-tank` 非登录用户运行单个服务进程，启用开机自启、失败自动重启，日志写入 journal。后端仍只监听本机，安全组无需开放 `2567`。
- 部署文件置于 `/opt/ai-tank/releases/<版本>/`，`/opt/ai-tank/current` 软链接指向当前版本。静态文件和服务源码来自同一版本；切换链接并重启服务可更新或回滚。首次部署没有旧版本可回滚，可停止服务并移除本站 Nginx 配置。
- Nginx 和 systemd 模板放入 `deploy/`，说明中记录实际安装路径、命令和检查方式。部署前检查现有服务，避免覆盖其他站点。

## 网页来源与兼容

- 启动入口读取 `ALLOWED_ORIGINS`，以逗号分隔、去除各项首尾空白，传入 `startServer` 的 `allowedOrigins` 选项。
- 未配置时保留现有本机开发行为：仅允许 HTTP/HTTPS 的 localhost、127.0.0.1 和 IPv6 回环来源；无 Origin 的本地测试客户端仍可使用。
- 配置后仅接受与白名单完整匹配的 Origin，协议、主机和端口均需一致；拒绝未携带 Origin、其他来源和畸形来源。配置项必须为不带路径、凭证、查询或片段的 HTTP/HTTPS 标准 origin；空列表或非法项使启动失败。
- 本次服务环境配置为 `ALLOWED_ORIGINS=http://60.205.165.204`，禁止通过代理伪造本地 Origin 绕过检查。
- 浏览器继续连接当前网页同源 `/multiplayer`，无需改变客户端地址规则。单机及本地开发方式保持兼容。

## 边界与运维

- 本次为单实例 HTTP 部署。后续使用域名和 HTTPS 时，再配置证书、443 端口和 HTTPS 来源白名单，客户端会自动使用 WSS。
- 房间与对局仅保存在内存中，服务重启会中断全部房间。此版本沿用无账号、无断线续局和全量快照的限制，不宣称具备防透视或大规模并发能力。
- 安全组 SSH 端口应限制维护来源；网页开放 80。仅在实际启用 HTTPS 后开放 443。不关闭系统防火墙或 SELinux 来绕过配置。
- 系统安装和云主机带宽以实际环境为准，不预设并发容量；公网多客户端功能验收不能替代容量测试。

## 验收标准

1. 设计经 doc-reviewer 审查、Markdown 与差异检查通过后独立提交，再修改实现。
2. 自动测试验证默认本机行为，以及配置来源允许、其他来源和缺失 Origin 拒绝、非法配置启动失败；全量测试、类型检查和构建通过。
3. ECS 的 Nginx 配置检查通过，Node.js 服务以独立用户运行且仅绑定回环地址；Nginx 与联机服务均启用开机自启，重启服务后健康检查恢复。
4. 从本机公网访问网页和实际脚本资源成功，健康检查成功；允许来源的 WebSocket 握手成功，不允许来源被拒绝。
5. 经公网代理使用至少两个客户端创建、加入同一房间、开局并收到同步快照；浏览器验证网页和多人入口，检查页面错误。
6. 最终实现和验收记录经 doc-reviewer 审查，board-keeper 更新看板并追加历史；实现以“部署 ECS 联机服务器”提交，记录部署版本。无新增玩法提示词。

## 本次安装与日常维护

本机 SSH 登录命令（密钥仅保存在本机）：

```bash
ssh -i ~/.ssh/ai_tank_ecs_60_205_165_204_20261204 root@60.205.165.204
```

安装采用阿里云系统仓库的 Nginx，以及 Node.js 官方 `v24.23.0` Linux x64 包，下载后与该版本 `SHASUMS256.txt` 校验。Node.js 位于 `/opt/node-v24.23.0-linux-x64`，`node`、`npm`、`npx` 通过 `/usr/local/bin` 链接使用。版本选择参考 [Node.js 官方支持列表](https://nodejs.org/en/about/previous-releases)。

首次发布目录为 `/opt/ai-tank/releases/20261204-ecs-initial`。上传项目的 `src/`、`server/`、`deploy/`、`tests/`、`public/`、入口和包配置；在该目录执行 `npm ci --include=dev --no-audit --no-fund`、`npm test`、`npm run build`，再创建 `current` 链接。安装阶段必须保留 `tsx` 和构建工具。

安装服务模板并启用（先确保当前版本目录已经安装依赖并构建）：

```bash
cd /opt/ai-tank/current
install -m 644 deploy/ai-tank.service /etc/systemd/system/ai-tank.service
install -m 644 deploy/nginx.conf /etc/nginx/conf.d/ai-tank.conf
/usr/sbin/nginx -t
systemctl daemon-reload
systemctl enable --now ai-tank nginx
```

服务用户应事先通过 `useradd --system --home-dir /opt/ai-tank --shell /sbin/nologin ai-tank` 创建。版本目录及文件由 root 管理，服务用户仅需读取权限。

常用运维命令：

```bash
systemctl status ai-tank nginx --no-pager
journalctl -u ai-tank -n 100 --no-pager
curl -fsS http://127.0.0.1:2567/health
curl -fsS https://60.205.165.204/health
systemctl restart ai-tank
```

更新或回滚时，先将目标版本准备在独立发布目录并完成检查；通过临时软链接配合 `mv -Tf` 原子替换 `current`，随后重启 `ai-tank` 并复验健康、网页与 WebSocket。切换前记录旧链接目标。服务重启会解散当前房间，应在无正在进行的对局时操作。

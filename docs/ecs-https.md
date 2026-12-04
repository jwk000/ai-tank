# ECS HTTPS 与证书续期

> 2026-12-04 Pages 接入追加：[Pages 共用 ECS 联机服务](pages-multiplayer.md) 将来源白名单扩展至 ECS 与 GitHub Pages 两个 HTTPS 来源，覆盖下文首次 HTTPS 部署的单来源配置。证书与续期规则保持不变。

## 范围

设计任务：明确 ECS HTTPS 部署方案。实现任务：启用 ECS HTTPS 与证书自动续期。

用户要求“把网页地址改成https”。公网入口改为 `https://60.205.165.204/`，网页和联机服务仍部署于原 ECS，不变更玩法。本设计覆盖 [首次 ECS 部署](ecs-deployment.md) 中 HTTP 入口和 HTTP 来源配置；前序部署尚待真实浏览器验收，后续统一验证 HTTPS 入口，不宣称旧 HTTP 浏览器验收通过。

## 证书与网络

- 通过 Certbot 5.4 或更高版本的 webroot 模式申请 Let's Encrypt 公网 IP 证书，使用 `shortlived` profile 和 `--cert-name ai-tank-ip`，SAN 包含 `60.205.165.204`。直接使用 IP，无需域名或自签名证书。
- 证书有效期约 160 小时，必须自动续期。方案依据 [Let's Encrypt 官方 Certbot IP 证书说明](https://letsencrypt.org/2026/03/11/shorter-certs-certbot.html)。
- Certbot 安装在独立 Python 虚拟环境 `/opt/certbot`，不替换操作系统 Python；证书和账户私钥仅保存在服务器 `/etc/letsencrypt/`，不上传仓库、不在日志输出私钥。
- 使用独立 webroot `/var/lib/letsencrypt`。Nginx 的 HTTP `/.well-known/acme-challenge/` 直接读取该目录，所有其他本站 HTTP 请求 301 跳转到固定 IP 的 HTTPS URL，并保留路径与查询参数。
- Nginx 监听 `443 ssl`，加载 `/etc/letsencrypt/live/ai-tank-ip/fullchain.pem` 与 `privkey.pem`，启用 TLS 1.2/1.3。静态网页、健康检查与 WebSocket 转发规则沿用原方案。
- 保留 80 供跳转和证书续期，安全组需要开放 TCP 443；SSH 和内部 2567 的规则保持原部署边界。如云端安全组阻断公网 443，完成服务器配置后请求用户放行，不能把本机握手当公网验收。

## 联机与运维

- `ALLOWED_ORIGINS` 改为 `https://60.205.165.204`；只接受 HTTPS 网页来源。客户端现有协议选择逻辑自动使用 `wss://60.205.165.204/multiplayer`，无需改动战斗或客户端代码。
- 增加 systemd 续期 service/timer：每天检查两次，启用持久化补执行与随机延迟。执行 `/opt/certbot/bin/certbot renew --quiet`，仅到期需要时才申请新证书。
- 续期 deploy hook 先执行 `/usr/sbin/nginx -t`，成功后重载 Nginx，避免新证书仅落盘而未生效。续期不重启战斗服务；失败可从 systemd journal 和 Certbot 日志查询。
- 首次签发先用现有 HTTP webroot 完成验证；证书存在后才安装 443 配置。配置变更前备份 Nginx 和服务文件。确认签发、HTTPS 配置检查和访问后再完成 HTTP 跳转验收。
- 新建 HTTPS 发布目录，保留原 HTTP 发布目录；复用已验证的源码和依赖，更换部署模板。切换需重启战斗服务，既有内存房间会中断。回滚必须同时恢复 Nginx、服务来源环境和发布链接。
- 仓库保留 Nginx、战斗服务、证书续期服务/定时器和 reload hook 模板；README 与部署文档同步维护最终入口和操作说明。

## 验收标准

1. 设计和看板经 doc-reviewer 审查、Markdown 和差异检查后独立提交，之后修改部署模板。
2. 正式证书的 SAN 含公网 IP，证书链与有效期检查通过；公网 HTTPS 请求不使用跳过证书检查的选项，HTTP 正确跳转。
3. HTTPS 静态资源和健康检查成功，WSS 允许正确 HTTPS 来源、拒绝旧 HTTP 和缺失来源；两个客户端创建、加入、开局和快照同步成功。
4. Nginx 配置校验通过；续期 timer 已启用且下次运行可查询，Certbot 续期 dry-run 和 deploy hook 验证通过。
5. 浏览器验证 HTTPS 页面、多人入口、房间和战斗；若浏览器工具仍被拦截，明确保留用户验收待办，不虚报通过。
6. 实现、文档与最终证据经 doc-reviewer 通过，board-keeper 更新看板、追加历史并记录无新增玩法提示词；验收通过后以任务名独立提交实现和文档。

## 实际安装与维护

本次安装 Python 3.11 和 Certbot 5.10.0，发布目录为 `/opt/ai-tank/releases/20261204-ecs-https`，`/opt/ai-tank/current` 指向该目录。原 HTTP 发布目录保留，切换前配置备份位于 `/root/ai-tank-backup-20261204-https/`。

首次签发命令如下，先确保 HTTP challenge 目录已配置且公网可访问。证书账户未配置联系邮箱，定时续期状态和日志是本次运维检查入口。

```bash
/opt/certbot/bin/certbot certonly \
  --non-interactive --agree-tos --register-unsafely-without-email \
  --preferred-profile shortlived --cert-name ai-tank-ip \
  --webroot --webroot-path /var/lib/letsencrypt \
  --ip-address 60.205.165.204
```

续期模板安装于 `/etc/systemd/system/ai-tank-cert-renew.service` 和同目录的 `ai-tank-cert-renew.timer`；重载脚本以可执行权限安装于 `/etc/letsencrypt/renewal-hooks/deploy/ai-tank-reload-nginx`。启用方式为 `systemctl enable --now ai-tank-cert-renew.timer`，手动检查与演练方式如下：

```bash
systemctl list-timers ai-tank-cert-renew.timer --no-pager
journalctl -u ai-tank-cert-renew.service -n 50 --no-pager
/opt/certbot/bin/certbot certificates
/opt/certbot/bin/certbot renew --cert-name ai-tank-ip \
  --dry-run --run-deploy-hooks --no-random-sleep-on-renew
```

正式证书文件由 Certbot 自动维护，不手工替换软链接。演练成功不会把生产证书替换为测试证书；deploy hook 使用实际生产证书检查并重载 Nginx。首次正式证书有效期为北京时间 2026-12-04 09:32:34 至 2026-12-11 01:32:33，后续以 `certbot certificates` 为准。

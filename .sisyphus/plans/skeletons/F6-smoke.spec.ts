// File: tests/e2e/smoke.spec.ts (STUB)
// 用途：W1 E1-S1.5 playwright-bootstrap 任务的最小冒烟脚本骨架
// 目标路径：仓库根 tests/e2e/smoke.spec.ts
//
// 验证点：playwright + webServer 配置可用，client/server 能起来
//
// W1 Day 5 任务 E1-S1.5: playwright-bootstrap —— 直接复制本文件到目标路径
// 后续 E3/E6/E8 的多 tab/延迟/联机用例（S3.1/S6.3/S8.8）以本骨架为模板

import { test, expect, type BrowserContext } from "@playwright/test";

/**
 * 工具函数：注入测试账号 token 到 localStorage
 *
 * 用途：跳过登录页，直接进入战斗场景
 * 实现条件：E2-S2.3 完成后，server 暴露 POST /test/issue-token （仅 NODE_ENV=test）
 */
async function injectTestToken(ctx: BrowserContext, username: string): Promise<void> {
    const res = await ctx.request.post("http://localhost:8080/test/issue-token", {
        data: { username }
    });
    const { token } = await res.json();
    await ctx.addInitScript((t) => {
        localStorage.setItem("tank-io-token", t);
    }, token);
}

test("smoke: client home page renders", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Tank/i);
});

test("smoke: server health endpoint reachable", async ({ request }) => {
    const res = await request.get("http://localhost:8080/health");
    expect(res.status()).toBe(200);
});

test("smoke: two-tab join same room (E6/E8 模板)", async ({ browser }) => {
    /**
     * 模板用例：双 tab 进同一房间
     *
     * 步骤：
     * 1. 启动 2 个 BrowserContext（互相隔离 localStorage）
     * 2. 各自注入测试 token（alice / bob）
     * 3. 各自访问 /game?room=test 进入同一房间
     * 4. 等待"已连接 2 人"指示器出现
     *
     * 真正实现见 E3/E6/E8（依赖战斗场景已可渲染、HUD 显示玩家数）。
     * 本测试在 W1 E1-S1.5 阶段会 skip（场景尚未就绪）。
     */
    test.skip(true, "Awaiting E3 lobby UI / E6 sync");

    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    await injectTestToken(ctxA, "alice");
    await injectTestToken(ctxB, "bob");

    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    await pageA.goto("/game?room=test");
    await pageB.goto("/game?room=test");

    await expect(pageA.getByTestId("player-count")).toHaveText("2");
    await expect(pageB.getByTestId("player-count")).toHaveText("2");

    await ctxA.close();
    await ctxB.close();
});

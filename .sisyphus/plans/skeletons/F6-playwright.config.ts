// File: playwright.config.ts (STUB)
// 用途：W1 E1-S1.5 playwright-bootstrap 任务的可粘贴配置
// 目标路径：仓库根 playwright.config.ts
//
// 引用：https://playwright.dev/docs/test-configuration
//
// W1 Day 5 任务 E1-S1.5: playwright-bootstrap —— 直接复制本文件到仓库根

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "./tests/e2e",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: process.env.CI ? "github" : "list",

    use: {
        baseURL: "http://localhost:5173",
        trace: "retain-on-failure",
        screenshot: "only-on-failure"
    },

    projects: [
        { name: "chromium", use: { ...devices["Desktop Chrome"] } }
    ],

    /**
     * 启动 client + server 两端
     *
     * client: 5173 (Vite dev server)
     * server: 8080 (uWS WebSocket + HTTP)
     *
     * 关键点：
     * 1. reuseExistingServer: 本地开发 reuse；CI 每次新起
     * 2. timeout: 启动 90s 上限（uWS 编译 native module 较慢）
     * 3. 两个 webServer 并行启动，无依赖顺序
     */
    webServer: [
        {
            command: "pnpm --filter @tank-io/server dev",
            url: "http://localhost:8080/health",
            reuseExistingServer: !process.env.CI,
            timeout: 90_000
        },
        {
            command: "pnpm --filter @tank-io/client dev",
            url: "http://localhost:5173",
            reuseExistingServer: !process.env.CI,
            timeout: 90_000
        }
    ]
});

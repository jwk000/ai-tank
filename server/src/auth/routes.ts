/**
 * 认证 HTTP 路由（E2-S2.2 注册；E2-S2.3 登录由后续 Story 在本文件追加）
 *
 * 文档依据：
 *   - §4.3.1 server/src/auth/routes.ts: POST /register /login (HTTP)
 *   - §9.5 E2 / S2.2：`POST /register {"u":"alice","p":"x"}` 重复两次 → 200 + 409
 *   - §4.6 反作弊基线（输入字段范围 / 必要校验）
 *
 * 响应约定（MVP）：
 *   - 成功：200 application/json，body = { ok: true, ...payload }
 *   - 客户端错误：400 / 409，body = { ok: false, error: "<code>", message?: "<人类可读>" }
 */

import type { IncomingMessage, ServerResponse } from "node:http";
import bcrypt from "bcrypt";
import { createUser, findUserByUsername } from "./userRepo.js";

const BCRYPT_ROUNDS = 10;
const USERNAME_REGEX = /^[A-Za-z0-9_]{3,20}$/;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 128;
const BODY_BYTES_LIMIT = 4 * 1024;

interface RegisterBody {
    u: string;
    p: string;
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(payload));
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
    return new Promise((resolve, reject) => {
        let total = 0;
        const chunks: Buffer[] = [];
        req.on("data", (chunk: Buffer) => {
            total += chunk.length;
            if (total > BODY_BYTES_LIMIT) {
                reject(new Error("BODY_TOO_LARGE"));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => {
            try {
                const text = Buffer.concat(chunks).toString("utf8");
                resolve(text.length === 0 ? {} : JSON.parse(text));
            } catch {
                reject(new Error("INVALID_JSON"));
            }
        });
        req.on("error", reject);
    });
}

function isRegisterBody(value: unknown): value is RegisterBody {
    if (typeof value !== "object" || value === null) return false;
    const obj = value as Record<string, unknown>;
    return typeof obj.u === "string" && typeof obj.p === "string";
}

export async function handleRegister(req: IncomingMessage, res: ServerResponse): Promise<void> {
    let body: unknown;
    try {
        body = await readJsonBody(req);
    } catch (e) {
        const code = e instanceof Error ? e.message : "BAD_REQUEST";
        sendJson(res, 400, { ok: false, error: code });
        return;
    }

    if (!isRegisterBody(body)) {
        sendJson(res, 400, { ok: false, error: "INVALID_BODY", message: "body must be {u,p}" });
        return;
    }

    const { u: username, p: password } = body;

    if (!USERNAME_REGEX.test(username)) {
        sendJson(res, 400, {
            ok: false,
            error: "INVALID_USERNAME",
            message: "username must be 3-20 chars of [A-Za-z0-9_]",
        });
        return;
    }
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
        sendJson(res, 400, {
            ok: false,
            error: "INVALID_PASSWORD",
            message: `password length must be in [${String(PASSWORD_MIN)}, ${String(PASSWORD_MAX)}]`,
        });
        return;
    }

    if (findUserByUsername(username) !== undefined) {
        sendJson(res, 409, { ok: false, error: "USERNAME_TAKEN" });
        return;
    }

    const pwdHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    try {
        const row = createUser(username, pwdHash);
        sendJson(res, 200, { ok: true, id: row.id, username: row.username });
    } catch (e) {
        // SQLite UNIQUE 约束兜底：理论上前面 findUserByUsername 已查过，但并发可能漏过
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.includes("UNIQUE")) {
            sendJson(res, 409, { ok: false, error: "USERNAME_TAKEN" });
            return;
        }
        sendJson(res, 500, { ok: false, error: "INTERNAL", message: msg });
    }
}

// File: server/src/auth/routes.ts
// E2-S2.4 重写：从 node:http 迁移到 uWebSockets.js HttpResponse/HttpRequest 签名
// 契约：§4.4.2 WS 底座装配 + ADR-012 单端口 uWS App 模式
// 关键模式：res.onAborted 必挂；body 通过 onData 累积并复制 chunk（uWS 在回调返回后 neuter）；
//          所有响应写入用 res.cork 包裹（单次 syscall 批量写出，§4.4.2 关键约束）

import type { HttpRequest, HttpResponse } from "uWebSockets.js";
import bcrypt from "bcrypt";
import { signToken } from "./jwt.js";
import { createUser, findUserByUsername } from "./userRepo.js";

const BCRYPT_ROUNDS = 10;
const USERNAME_REGEX = /^[A-Za-z0-9_]{3,20}$/;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 128;
const BODY_BYTES_LIMIT = 4 * 1024;

interface CredentialsBody {
    u: string;
    p: string;
}

interface AbortGuard {
    aborted: boolean;
}

function sendJson(res: HttpResponse, guard: AbortGuard, status: number, payload: unknown): void {
    if (guard.aborted) return;
    const body = JSON.stringify(payload);
    res.cork(() => {
        res.writeStatus(`${String(status)} ${statusText(status)}`)
            .writeHeader("Content-Type", "application/json; charset=utf-8")
            .end(body);
    });
}

function statusText(status: number): string {
    switch (status) {
        case 200:
            return "OK";
        case 400:
            return "Bad Request";
        case 401:
            return "Unauthorized";
        case 409:
            return "Conflict";
        case 413:
            return "Payload Too Large";
        case 500:
            return "Internal Server Error";
        default:
            return "OK";
    }
}

async function readJsonBody(res: HttpResponse, guard: AbortGuard): Promise<unknown> {
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        let total = 0;
        res.onData((chunk: ArrayBuffer, isLast: boolean) => {
            if (guard.aborted) return;
            total += chunk.byteLength;
            if (total > BODY_BYTES_LIMIT) {
                reject(new Error("BODY_TOO_LARGE"));
                return;
            }
            // uWS 在回调返回后 neuter ArrayBuffer，必须立即拷贝
            chunks.push(Buffer.from(chunk.slice(0)));
            if (isLast) {
                try {
                    const text = Buffer.concat(chunks).toString("utf8");
                    resolve(text.length === 0 ? {} : JSON.parse(text));
                } catch {
                    reject(new Error("INVALID_JSON"));
                }
            }
        });
    });
}

function isCredentialsBody(value: unknown): value is CredentialsBody {
    if (typeof value !== "object" || value === null) return false;
    const obj = value as Record<string, unknown>;
    return typeof obj.u === "string" && typeof obj.p === "string";
}

function validateCredentialsShape(
    body: CredentialsBody,
    res: HttpResponse,
    guard: AbortGuard
): { username: string; password: string } | null {
    const { u: username, p: password } = body;
    if (!USERNAME_REGEX.test(username)) {
        sendJson(res, guard, 400, {
            ok: false,
            error: "INVALID_USERNAME",
            message: "username must be 3-20 chars of [A-Za-z0-9_]"
        });
        return null;
    }
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
        sendJson(res, guard, 400, {
            ok: false,
            error: "INVALID_PASSWORD",
            message: `password length must be in [${String(PASSWORD_MIN)}, ${String(PASSWORD_MAX)}]`
        });
        return null;
    }
    return { username, password };
}

async function parseCredentials(
    res: HttpResponse,
    guard: AbortGuard
): Promise<{ username: string; password: string } | null> {
    let body: unknown;
    try {
        body = await readJsonBody(res, guard);
    } catch (e) {
        const code = e instanceof Error ? e.message : "BAD_REQUEST";
        const status = code === "BODY_TOO_LARGE" ? 413 : 400;
        sendJson(res, guard, status, { ok: false, error: code });
        return null;
    }
    if (guard.aborted) return null;
    if (!isCredentialsBody(body)) {
        sendJson(res, guard, 400, {
            ok: false,
            error: "INVALID_BODY",
            message: "body must be {u,p}"
        });
        return null;
    }
    return validateCredentialsShape(body, res, guard);
}

export function handleRegister(res: HttpResponse, _req: HttpRequest): void {
    const guard: AbortGuard = { aborted: false };
    res.onAborted(() => {
        guard.aborted = true;
    });

    void (async () => {
        const creds = await parseCredentials(res, guard);
        if (creds === null) return;

        if (findUserByUsername(creds.username) !== undefined) {
            sendJson(res, guard, 409, { ok: false, error: "USERNAME_TAKEN" });
            return;
        }

        const pwdHash = await bcrypt.hash(creds.password, BCRYPT_ROUNDS);
        if (guard.aborted) return;

        try {
            const row = createUser(creds.username, pwdHash);
            sendJson(res, guard, 200, { ok: true, id: row.id, username: row.username });
        } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            if (msg.includes("UNIQUE")) {
                sendJson(res, guard, 409, { ok: false, error: "USERNAME_TAKEN" });
                return;
            }
            sendJson(res, guard, 500, { ok: false, error: "INTERNAL", message: msg });
        }
    })();
}

export function handleLogin(res: HttpResponse, _req: HttpRequest): void {
    const guard: AbortGuard = { aborted: false };
    res.onAborted(() => {
        guard.aborted = true;
    });

    void (async () => {
        const creds = await parseCredentials(res, guard);
        if (creds === null) return;

        const user = findUserByUsername(creds.username);
        if (user === undefined) {
            // §4.6 反作弊基线 - 信息泄露最小化：不暴露"用户不存在"vs"密码错误"差异，统一 401
            sendJson(res, guard, 401, { ok: false, error: "INVALID_CREDENTIALS" });
            return;
        }

        const ok = await bcrypt.compare(creds.password, user.pwd_hash);
        if (guard.aborted) return;
        if (!ok) {
            sendJson(res, guard, 401, { ok: false, error: "INVALID_CREDENTIALS" });
            return;
        }

        const token = await signToken({ uid: user.id, username: user.username });
        if (guard.aborted) return;
        sendJson(res, guard, 200, { ok: true, token, uid: user.id, username: user.username });
    })();
}

import type { IncomingMessage, ServerResponse } from "node:http";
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

function isCredentialsBody(value: unknown): value is CredentialsBody {
    if (typeof value !== "object" || value === null) return false;
    const obj = value as Record<string, unknown>;
    return typeof obj.u === "string" && typeof obj.p === "string";
}

function validateCredentialsShape(
    body: CredentialsBody,
    res: ServerResponse,
): { username: string; password: string } | null {
    const { u: username, p: password } = body;
    if (!USERNAME_REGEX.test(username)) {
        sendJson(res, 400, {
            ok: false,
            error: "INVALID_USERNAME",
            message: "username must be 3-20 chars of [A-Za-z0-9_]",
        });
        return null;
    }
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
        sendJson(res, 400, {
            ok: false,
            error: "INVALID_PASSWORD",
            message: `password length must be in [${String(PASSWORD_MIN)}, ${String(PASSWORD_MAX)}]`,
        });
        return null;
    }
    return { username, password };
}

async function parseCredentials(
    req: IncomingMessage,
    res: ServerResponse,
): Promise<{ username: string; password: string } | null> {
    let body: unknown;
    try {
        body = await readJsonBody(req);
    } catch (e) {
        const code = e instanceof Error ? e.message : "BAD_REQUEST";
        sendJson(res, 400, { ok: false, error: code });
        return null;
    }
    if (!isCredentialsBody(body)) {
        sendJson(res, 400, { ok: false, error: "INVALID_BODY", message: "body must be {u,p}" });
        return null;
    }
    return validateCredentialsShape(body, res);
}

export async function handleRegister(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const creds = await parseCredentials(req, res);
    if (creds === null) return;

    if (findUserByUsername(creds.username) !== undefined) {
        sendJson(res, 409, { ok: false, error: "USERNAME_TAKEN" });
        return;
    }

    const pwdHash = await bcrypt.hash(creds.password, BCRYPT_ROUNDS);

    try {
        const row = createUser(creds.username, pwdHash);
        sendJson(res, 200, { ok: true, id: row.id, username: row.username });
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.includes("UNIQUE")) {
            sendJson(res, 409, { ok: false, error: "USERNAME_TAKEN" });
            return;
        }
        sendJson(res, 500, { ok: false, error: "INTERNAL", message: msg });
    }
}

export async function handleLogin(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const creds = await parseCredentials(req, res);
    if (creds === null) return;

    const user = findUserByUsername(creds.username);
    if (user === undefined) {
        // 不暴露"用户不存在"与"密码错误"的差别，统一 401（§4.6 反作弊基线 - 信息泄露最小化）
        sendJson(res, 401, { ok: false, error: "INVALID_CREDENTIALS" });
        return;
    }

    const ok = await bcrypt.compare(creds.password, user.pwd_hash);
    if (!ok) {
        sendJson(res, 401, { ok: false, error: "INVALID_CREDENTIALS" });
        return;
    }

    const token = await signToken({ uid: user.id, username: user.username });
    sendJson(res, 200, { ok: true, token, uid: user.id, username: user.username });
}

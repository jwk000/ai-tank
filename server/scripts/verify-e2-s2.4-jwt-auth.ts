// File: server/scripts/verify-e2-s2.4-jwt-auth.ts
// §9.5 E2-S2.4 验收：JWT WS 鉴权 4 场景自动跑（§4.4.2 + §4.7.1 + ADR-012）
// 运行：pnpm --filter @tank-io/server exec tsx scripts/verify-e2-s2.4-jwt-auth.ts
// 退出：0 = 全部通过；非 0 = 任一场景失败

import { spawn, type ChildProcess } from "node:child_process";
import { SignJWT } from "jose";
import {
    PacketStream,
    PacketType,
    TankIOByteStream,
    type JoinPacketData,
    type JoinedPacketData
} from "@tank-io/common";

const PORT = 18080;
const HOST = `ws://127.0.0.1:${String(PORT)}/ws`;
const JWT_SECRET = "tank-io-test-secret-e2-s2.4";
const SERVER_READY_TIMEOUT_MS = 8000;
const SCENARIO_TIMEOUT_MS = 4000;

interface ScenarioResult {
    name: string;
    pass: boolean;
    detail: string;
}

async function startServer(): Promise<ChildProcess> {
    // 用 tsx 直接吃源码：customConditions 路径解析（§13.C.6.3 amend-1）让 dev/typecheck/test 不依赖 build
    const child = spawn("pnpm", ["exec", "tsx", "src/main.ts"], {
        cwd: new URL("..", import.meta.url).pathname,
        env: {
            ...process.env,
            PORT: String(PORT),
            TANKIO_JWT_SECRET: JWT_SECRET,
            TANKIO_DB_PATH: ":memory:"
        },
        stdio: ["ignore", "pipe", "pipe"]
    });

    await new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => {
            reject(new Error("server start timeout"));
        }, SERVER_READY_TIMEOUT_MS);
        child.stdout?.on("data", (chunk: Buffer) => {
            const text = chunk.toString("utf8");
            process.stdout.write(`[server] ${text}`);
            if (text.includes("listening on http://")) {
                clearTimeout(t);
                resolve();
            }
        });
        child.stderr?.on("data", (chunk: Buffer) => {
            process.stderr.write(`[server-err] ${chunk.toString("utf8")}`);
        });
        child.on("exit", (code) => {
            clearTimeout(t);
            reject(new Error(`server exited with code=${String(code)} before ready`));
        });
    });

    return child;
}

function buildJoinPacket(token: string): ArrayBuffer {
    const buf = new ArrayBuffer(1 + 2 + Buffer.byteLength(token, "utf8") + 16);
    const ps = new PacketStream(new TankIOByteStream(buf));
    const data: JoinPacketData = { type: PacketType.Join, token };
    ps.serialize(data);
    return ps.getBuffer();
}

async function signValidToken(uid: number, username: string): Promise<string> {
    const secret = new TextEncoder().encode(JWT_SECRET);
    return await new SignJWT({ uid, username })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("24h")
        .sign(secret);
}

async function signExpiredToken(uid: number, username: string): Promise<string> {
    const secret = new TextEncoder().encode(JWT_SECRET);
    return await new SignJWT({ uid, username })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt(Math.floor(Date.now() / 1000) - 3600)
        .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
        .sign(secret);
}

interface ConnectionOutcome {
    closed: boolean;
    code: number;
    reason: string;
    joinedReceived: boolean;
    joinedPlayerId: number | null;
}

async function runScenario(
    label: string,
    sendJoin: (ws: WebSocket) => void
): Promise<ConnectionOutcome> {
    const outcome: ConnectionOutcome = {
        closed: false,
        code: 0,
        reason: "",
        joinedReceived: false,
        joinedPlayerId: null
    };
    const ws = new WebSocket(HOST);
    ws.binaryType = "arraybuffer";

    await new Promise<void>((resolve) => {
        const finalize = () => {
            if (ws.readyState !== WebSocket.CLOSED) {
                try {
                    ws.close();
                } catch {
                    // ignore
                }
            }
            resolve();
        };
        const watchdog = setTimeout(finalize, SCENARIO_TIMEOUT_MS);
        ws.addEventListener("open", () => {
            try {
                sendJoin(ws);
            } catch (err) {
                console.error(`[${label}] sendJoin error:`, err);
            }
        });
        ws.addEventListener("message", (ev) => {
            const data = ev.data;
            if (data instanceof ArrayBuffer) {
                try {
                    const ps = new PacketStream(new TankIOByteStream(data.slice(0)));
                    const pkt = ps.deserialize() as
                        | { type?: number; playerId?: number }
                        | undefined;
                    if (pkt?.type === PacketType.Joined) {
                        const j = pkt as JoinedPacketData;
                        outcome.joinedReceived = true;
                        outcome.joinedPlayerId = j.playerId;
                    }
                } catch {
                    // ignore parse error
                }
            }
        });
        ws.addEventListener("close", (ev) => {
            outcome.closed = true;
            outcome.code = ev.code;
            outcome.reason = ev.reason;
            clearTimeout(watchdog);
            finalize();
        });
        ws.addEventListener("error", () => {
            // 通常会跟随 close 事件
        });
    });

    return outcome;
}

async function scenarioValidToken(): Promise<ScenarioResult> {
    const name = "valid token";
    const token = await signValidToken(1001, "alice");
    const outcome = await runScenario(name, (ws) => {
        ws.send(buildJoinPacket(token));
    });
    const pass = outcome.joinedReceived && outcome.joinedPlayerId === 1;
    return {
        name,
        pass,
        detail: `joined=${String(outcome.joinedReceived)} playerId=${String(outcome.joinedPlayerId)} closeCode=${String(outcome.code)}`
    };
}

async function scenarioForgedToken(): Promise<ScenarioResult> {
    const name = "forged token";
    const outcome = await runScenario(name, (ws) => {
        ws.send(buildJoinPacket("this-is-not-a-real-jwt.forged.signature"));
    });
    const pass = outcome.closed && outcome.code === 4001 && !outcome.joinedReceived;
    return {
        name,
        pass,
        detail: `closeCode=${String(outcome.code)} reason="${outcome.reason}" joined=${String(outcome.joinedReceived)}`
    };
}

async function scenarioExpiredToken(): Promise<ScenarioResult> {
    const name = "expired token";
    const token = await signExpiredToken(1002, "bob");
    const outcome = await runScenario(name, (ws) => {
        ws.send(buildJoinPacket(token));
    });
    const pass = outcome.closed && outcome.code === 4001 && !outcome.joinedReceived;
    return {
        name,
        pass,
        detail: `closeCode=${String(outcome.code)} reason="${outcome.reason}" joined=${String(outcome.joinedReceived)}`
    };
}

async function scenarioMissingToken(): Promise<ScenarioResult> {
    const name = "missing token (text frame instead of binary)";
    const outcome = await runScenario(name, (ws) => {
        ws.send("not-a-binary-frame");
    });
    const pass = outcome.closed && outcome.code === 4001 && !outcome.joinedReceived;
    return {
        name,
        pass,
        detail: `closeCode=${String(outcome.code)} reason="${outcome.reason}" joined=${String(outcome.joinedReceived)}`
    };
}

async function main(): Promise<void> {
    const server = await startServer();
    let allPass = true;
    try {
        const results: ScenarioResult[] = [];
        results.push(await scenarioValidToken());
        results.push(await scenarioForgedToken());
        results.push(await scenarioExpiredToken());
        results.push(await scenarioMissingToken());

        console.log("\n=== E2-S2.4 JWT WS 鉴权验收 ===");
        for (const r of results) {
            const tag = r.pass ? "PASS" : "FAIL";
            console.log(`[${tag}] ${r.name} — ${r.detail}`);
            if (!r.pass) allPass = false;
        }
    } finally {
        server.kill("SIGTERM");
        await new Promise<void>((resolve) => {
            server.on("exit", () => {
                resolve();
            });
            setTimeout(() => {
                resolve();
            }, 1000);
        });
    }
    process.exit(allPass ? 0 : 1);
}

await main();

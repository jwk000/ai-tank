// File: server/src/ws/server.ts
// E2-S2.4 JWT WebSocket 鉴权：首包 JoinPacket 携带 JWT 验收闭环
// 契约：§4.4.2 WS 底座装配 + §4.7.1 JoinPacket/JoinedPacket + ADR-012
// 关键约束（§4.4.2）：
//   1. WS upgrade 阶段不验 JWT，open 后启动 3s 超时
//   2. 首个 binary frame 必须是 JoinPacket（type=4），否则 close 4001 "AUTH_FAILED"
//   3. ws.getUserData() 模式承载状态机（AWAITING_AUTH → AUTHED）
//   4. 单账号唯一会话：同 uid 已连 → 老 ws.end(4002, "REPLACED")，新 ws 接管
//   5. ws.send / ws.end 必须 cork

import type { TemplatedApp, WebSocket } from "uWebSockets.js";
import { TankIOByteStream } from "@tank-io/common";
import { PacketStream, PacketType } from "@tank-io/common";
import type { JoinPacketData, JoinedPacketData } from "@tank-io/common";
import { verifyToken } from "../auth/jwt.js";

const AUTH_TIMEOUT_MS = 3000;
const TOKEN_BYTES_LIMIT = 4 * 1024;
const WS_MAX_PAYLOAD = 16 * 1024;
const WS_IDLE_TIMEOUT_S = 120;
const WS_COMPRESSION_DISABLED = 0;

const CLOSE_AUTH_FAILED = 4001;
const CLOSE_REPLACED = 4002;
const REASON_AUTH_FAILED = "AUTH_FAILED";
const REASON_REPLACED = "REPLACED";

export interface AuthState {
    status: "AWAITING_AUTH" | "AUTHED";
    uid: number;
    username: string;
    playerId: number;
    authDeadlineMs: number;
}

const activeSessions = new Map<number, WebSocket<AuthState>>();
let nextPlayerId = 1;

function safeEnd(ws: WebSocket<AuthState>, code: number, reason: string): void {
    // §4.4.2 + uWS upstream #1108/#1063：异步回调（await 之后）调 ws.cork(() => ws.end(...))
    // 会导致 close 帧无法刷出到 client（client readyState=CLOSING 永挂）。
    // 解法：直接 ws.end(code, reason)，message handler 已被 uWS 自动 cork（同步路径）；
    // 异步路径下脱离自动 cork，但 uWS 对 end() 单帧写入足以正确刷出。
    try {
        ws.end(code, reason);
    } catch {
        // ws 已关或在 close callback 中调用，无视
    }
}

function sendJoined(ws: WebSocket<AuthState>, playerId: number, tick: number): void {
    const buf = new ArrayBuffer(1 + 2 + 4);
    const ps = new PacketStream(new TankIOByteStream(buf));
    const data: JoinedPacketData = { type: PacketType.Joined, playerId, tick };
    ps.serialize(data);
    const out = ps.getBuffer();
    ws.cork(() => {
        ws.send(out, true, false);
    });
}

function tryParseJoinPacket(message: ArrayBuffer): JoinPacketData | null {
    if (message.byteLength < 1) return null;
    try {
        const ps = new PacketStream(new TankIOByteStream(message.slice(0)));
        const pkt = ps.deserialize() as { type?: number; token?: string } | undefined;
        if (!pkt || pkt.type !== PacketType.Join) return null;
        if (typeof pkt.token !== "string") return null;
        // §4.7.1 业务上限：JWT 应 <= 4096 字节；超长视为伪造
        if (pkt.token.length === 0 || Buffer.byteLength(pkt.token, "utf8") > TOKEN_BYTES_LIMIT) {
            return null;
        }
        return { type: PacketType.Join, token: pkt.token };
    } catch {
        return null;
    }
}

export function attachWebSocketRoutes(app: TemplatedApp): void {
    app.ws<AuthState>("/ws", {
        maxPayloadLength: WS_MAX_PAYLOAD,
        idleTimeout: WS_IDLE_TIMEOUT_S,
        compression: WS_COMPRESSION_DISABLED,
        upgrade: (res, req, context) => {
            const secKey = req.getHeader("sec-websocket-key");
            const secProto = req.getHeader("sec-websocket-protocol");
            const secExt = req.getHeader("sec-websocket-extensions");
            const initial: AuthState = {
                status: "AWAITING_AUTH",
                uid: 0,
                username: "",
                playerId: 0,
                authDeadlineMs: Date.now() + AUTH_TIMEOUT_MS
            };
            res.cork(() => {
                res.upgrade(initial, secKey, secProto, secExt, context);
            });
        },
        open: (ws) => {
            setTimeout(() => {
                const ud = ws.getUserData();
                if (ud.status === "AWAITING_AUTH" && Date.now() >= ud.authDeadlineMs) {
                    safeEnd(ws, CLOSE_AUTH_FAILED, REASON_AUTH_FAILED);
                }
            }, AUTH_TIMEOUT_MS);
        },
        message: (ws, message, isBinary) => {
            const data = ws.getUserData();

            if (data.status === "AWAITING_AUTH") {
                if (!isBinary) {
                    safeEnd(ws, CLOSE_AUTH_FAILED, REASON_AUTH_FAILED);
                    return;
                }
                const parsed = tryParseJoinPacket(message);
                if (parsed === null) {
                    safeEnd(ws, CLOSE_AUTH_FAILED, REASON_AUTH_FAILED);
                    return;
                }
                void (async () => {
                    const payload = await verifyToken(parsed.token);
                    if (payload === null) {
                        safeEnd(ws, CLOSE_AUTH_FAILED, REASON_AUTH_FAILED);
                        return;
                    }
                    const existing = activeSessions.get(payload.uid);
                    if (existing !== undefined && existing !== ws) {
                        safeEnd(existing, CLOSE_REPLACED, REASON_REPLACED);
                    }
                    data.status = "AUTHED";
                    data.uid = payload.uid;
                    data.username = payload.username;
                    data.playerId = nextPlayerId++;
                    activeSessions.set(payload.uid, ws);
                    sendJoined(ws, data.playerId, 0);
                })();
                return;
            }
        },
        close: (ws) => {
            const data = ws.getUserData();
            if (data.status === "AUTHED" && data.uid > 0) {
                const current = activeSessions.get(data.uid);
                if (current === ws) {
                    activeSessions.delete(data.uid);
                }
            }
        }
    });
}

export function _resetSessionsForTesting(): void {
    activeSessions.clear();
    nextPlayerId = 1;
}

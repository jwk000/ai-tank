// File: server/src/main.ts
// E2-S2.4 重写：从 node:http 迁移到 uWebSockets.js App（单端口 HTTP + WS）
// 契约：§4.4.2 WS 底座装配 + ADR-012

import { App } from "uWebSockets.js";
import { TICK_HZ, PROTOCOL_VERSION } from "@tank-io/common";
import { getDb, getActiveDbPath } from "./db/index.js";
import { handleLogin, handleRegister } from "./auth/routes.js";
import { attachWebSocketRoutes } from "./ws/server.js";

const HTTP_PORT = Number(process.env.PORT ?? 8080);

getDb();
console.log(`[tank-io/server] db ready at ${getActiveDbPath() ?? "(unknown)"}`);

const app = App();

app.get("/health", (res, _req) => {
    let aborted = false;
    res.onAborted(() => {
        aborted = true;
    });
    const body = JSON.stringify({ ok: true, tickHz: TICK_HZ, protocol: PROTOCOL_VERSION });
    if (aborted) return;
    res.cork(() => {
        res.writeStatus("200 OK").writeHeader("Content-Type", "application/json").end(body);
    });
});

app.post("/register", handleRegister);
app.post("/login", handleLogin);

attachWebSocketRoutes(app);

app.any("/*", (res, _req) => {
    let aborted = false;
    res.onAborted(() => {
        aborted = true;
    });
    if (aborted) return;
    res.cork(() => {
        res.writeStatus("404 Not Found").writeHeader("Content-Type", "text/plain").end("Not Found");
    });
});

app.listen(HTTP_PORT, (listenSocket) => {
    if (listenSocket) {
        console.log(
            `[tank-io/server] listening on http://localhost:${String(HTTP_PORT)} (tickHz=${String(TICK_HZ)})`
        );
    } else {
        console.error(`[tank-io/server] failed to listen on port ${String(HTTP_PORT)}`);
        process.exit(1);
    }
});

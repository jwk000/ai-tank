import { createServer } from "node:http";
import { TICK_HZ, PROTOCOL_VERSION } from "@tank-io/common";
import { getDb, getActiveDbPath } from "./db/index.js";
import { handleLogin, handleRegister } from "./auth/routes.js";

const HTTP_PORT = Number(process.env.PORT ?? 8080);

getDb();
console.log(`[tank-io/server] db ready at ${getActiveDbPath() ?? "(unknown)"}`);

const server = createServer((req, res) => {
    const url = req.url ?? "/";
    const method = req.method ?? "GET";

    if (method === "GET" && url === "/health") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, tickHz: TICK_HZ, protocol: PROTOCOL_VERSION }));
        return;
    }

    if (method === "POST" && url === "/register") {
        void handleRegister(req, res);
        return;
    }

    if (method === "POST" && url === "/login") {
        void handleLogin(req, res);
        return;
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not Found");
});

server.listen(HTTP_PORT, () => {
    console.log(`[tank-io/server] listening on http://localhost:${HTTP_PORT} (tickHz=${TICK_HZ})`);
});

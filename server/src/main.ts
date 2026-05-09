import { createServer } from "node:http";
import { TICK_HZ, PROTOCOL_VERSION } from "@tank-io/common";

const HTTP_PORT = Number(process.env.PORT ?? 8080);

const server = createServer((req, res) => {
    if (req.url === "/health") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, tickHz: TICK_HZ, protocol: PROTOCOL_VERSION }));
        return;
    }
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not Found");
});

server.listen(HTTP_PORT, () => {
    console.log(`[tank-io/server] listening on http://localhost:${HTTP_PORT} (tickHz=${TICK_HZ})`);
});

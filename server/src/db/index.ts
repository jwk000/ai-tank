/**
 * SQLite 持久化层（E2-S2.1）
 *
 * 文档依据（AGENTS.md 第 3 条要求代码可追溯到文档）：
 *   - §3.1 持久化（MVP）= SQLite (better-sqlite3@11.x)
 *   - §4.5 数据存储与会话（表结构 users + stats）
 *   - §9.5 E2 / S2.1：启动 server 一次后 `ls server/data/` 出现 `tankio.db`，含 `users` `stats` 表
 */

import Database, { type Database as DatabaseType } from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// __dirname 在 ESM 下不可用，需从 import.meta.url 构造
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DEFAULT_DB_PATH = resolve(__dirname, "..", "..", "data", "tankio.db");

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  pwd_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS stats (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  total_kills INTEGER DEFAULT 0,
  total_games INTEGER DEFAULT 0,
  total_survival_sec INTEGER DEFAULT 0,
  best_level INTEGER DEFAULT 0
);
`;

let _db: DatabaseType | null = null;
let _activePath: string | null = null;

export function getDb(dbPath?: string): DatabaseType {
    const target = dbPath ?? process.env.TANKIO_DB_PATH ?? DEFAULT_DB_PATH;

    if (_db !== null && _activePath === target) {
        return _db;
    }

    if (_db !== null && _activePath !== target) {
        _db.close();
        _db = null;
        _activePath = null;
    }

    if (target !== ":memory:") {
        mkdirSync(dirname(target), { recursive: true });
    }

    const db = new Database(target);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.exec(SCHEMA_SQL);

    _db = db;
    _activePath = target;
    return db;
}

export function closeDb(): void {
    if (_db !== null) {
        _db.close();
        _db = null;
        _activePath = null;
    }
}

export function getActiveDbPath(): string | null {
    return _activePath;
}

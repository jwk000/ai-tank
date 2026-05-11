/**
 * 用户仓储（E2-S2.2）
 *
 * 文档依据：
 *   - §4.3.1 server/src/auth/userRepo.ts（SQLite 操作）
 *   - §4.5 users 表 + stats 表
 *   - §9.5 E2 / S2.2：重复注册返回 409
 */

import { getDb } from "../db/index.js";

export interface UserRow {
    id: number;
    username: string;
    pwd_hash: string;
    created_at: number;
}

export function findUserByUsername(username: string): UserRow | undefined {
    const db = getDb();
    const row = db
        .prepare("SELECT id, username, pwd_hash, created_at FROM users WHERE username = ?")
        .get(username) as UserRow | undefined;
    return row;
}

export function createUser(username: string, pwdHash: string): UserRow {
    const db = getDb();
    const createdAt = Math.floor(Date.now() / 1000);

    // users + stats 双写在同一事务，保证 FK 引用一致（§4.5 stats.user_id REFERENCES users.id）
    const tx = db.transaction((u: string, h: string, ts: number): UserRow => {
        const info = db
            .prepare("INSERT INTO users (username, pwd_hash, created_at) VALUES (?, ?, ?)")
            .run(u, h, ts);
        const id = Number(info.lastInsertRowid);
        db.prepare("INSERT INTO stats (user_id) VALUES (?)").run(id);
        return { id, username: u, pwd_hash: h, created_at: ts };
    });

    return tx(username, pwdHash, createdAt);
}

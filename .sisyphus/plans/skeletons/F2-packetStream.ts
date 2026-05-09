// File: common/src/packets/packetStream.ts
// 改编自 Suroi commit afe53e6e7044953112dcfeb8d7b78c0b7f074829
// 来源：common/src/packets/packetStream.ts (56 行)
// 目标路径：common/src/packets/packetStream.ts
// 用途：网络协议多路复用层 — 一条 WS 消息可包含多个包，减少网络往返
//
// W2 Day 1 任务 E1-S5: paste-suroi-skeletons —— 直接复制本文件到目标路径

import { TankIOByteStream } from "../utils/byteStream";
import { GameOverPacket } from "./gameOverPacket";
import { InputPacket } from "./inputPacket";
import { JoinedPacket } from "./joinedPacket";
import { JoinPacket } from "./joinPacket";
import { KillPacket } from "./killPacket";
import { UpdatePacket } from "./updatePacket";

// 包类型定义（tank-io MVP 只需 6 种）
export enum PacketType {
    GameOver = 1,
    Input = 2,
    Joined = 3,
    Join = 4,
    Kill = 5,
    Update = 6
}

// 包类型注册表（顺序必须与 PacketType 枚举对应）
// 注意：数组是 0-indexed，但 PacketType 是 1-indexed
export const Packets = [
    GameOverPacket,  // 0 (PacketType.GameOver - 1)
    InputPacket,     // 1 (PacketType.Input - 1)
    JoinedPacket,    // 2 (PacketType.Joined - 1)
    JoinPacket,      // 3 (PacketType.Join - 1)
    KillPacket,      // 4 (PacketType.Kill - 1)
    UpdatePacket     // 5 (PacketType.Update - 1)
] as const;

/**
 * 包流多路复用器
 *
 * 用法（服务器发送）：
 *   const stream = new TankIOByteStream(new ArrayBuffer(1024));
 *   const ps = new PacketStream(stream);
 *   ps.serialize({ type: PacketType.Update, ... });
 *   ps.serialize({ type: PacketType.Kill, ... });
 *   const buffer = ps.getBuffer();  // 包含 2 个包
 *   ws.send(buffer);
 *
 * 用法（服务器接收）：
 *   const ps = new PacketStream(new TankIOByteStream(message));
 *   while (true) {
 *       const packet = ps.deserialize();
 *       if (!packet) break;
 *       handlePacket(packet);
 *   }
 */
export class PacketStream {
    readonly stream: TankIOByteStream;

    constructor(source: TankIOByteStream | ArrayBuffer) {
        if (source instanceof ArrayBuffer) {
            this.stream = new TankIOByteStream(source);
        } else {
            this.stream = source;
        }
    }

    /**
     * 序列化一个包到流中
     *
     * 实现：
     * 1. 写入包类型 ID（1 字节）
     * 2. 调用对应包类的 serialize() 静态方法写入有效载荷
     *
     * 来自 Suroi 行 40-44，无改动
     */
    serialize(data: any): void {
        const type = data.type - 1;  // 1-indexed → 0-indexed
        this.stream.writeUint8(type);
        Packets[type].serialize(this.stream, data);
    }

    /**
     * 从流中反序列化一个包
     *
     * 实现：
     * 1. 检查流是否已读完
     * 2. 读取包类型 ID（1 字节）
     * 3. 调用对应包类的 deserialize() 静态方法读取有效载荷
     * 4. 返回类型化的包对象，或 undefined（流已读完）
     *
     * 来自 Suroi 行 46-51，无改动
     */
    deserialize(): any | undefined {
        if (this.stream.buffer.byteLength <= this.stream.index) {
            return undefined;
        }

        const type = this.stream.readUint8();
        return Packets[type].deserialize(this.stream);
    }

    /**
     * 获取已写入部分的缓冲区
     *
     * 返回：从 0 到 stream.index 的 ArrayBuffer 切片
     *
     * 来自 Suroi 行 53-55，无改动
     */
    getBuffer(): ArrayBuffer {
        return this.stream.buffer.slice(0, this.stream.index);
    }
}

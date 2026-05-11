// File: common/src/packets/killPacket.ts (STUB)
// 用途：F2 packetStream 引用的最小占位 stub，将由 E7-S7.X 替换为真实实现
// 替换时机：见 §13.C.4 包类型契约 + ADR-011-amend-2 §13.C.7

import { type TankIOByteStream } from "../utils/byteStream";
import { PacketType } from "./packetStream";

export interface KillPacketData {
    readonly type: PacketType.Kill;
    // 真实字段见 §13.C.4 + E7-S7.X
}

export const KillPacket = {
    serialize(_stream: TankIOByteStream, _data: KillPacketData): void {
        // STUB: 真实实现见 E7-S7.X Story
    },
    deserialize(_stream: TankIOByteStream): KillPacketData {
        // STUB: 真实实现见 E7-S7.X Story
        return { type: PacketType.Kill };
    }
};

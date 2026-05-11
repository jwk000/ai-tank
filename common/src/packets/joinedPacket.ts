// File: common/src/packets/joinedPacket.ts (STUB)
// 用途：F2 packetStream 引用的最小占位 stub，将由 E2-S2.4 替换为真实实现
// 替换时机：见 §13.C.4 包类型契约 + ADR-011-amend-2 §13.C.7

import { type TankIOByteStream } from "../utils/byteStream";
import { PacketType } from "./packetStream";

export interface JoinedPacketData {
    readonly type: PacketType.Joined;
    // 真实字段见 §13.C.4 + E2-S2.4
}

export const JoinedPacket = {
    serialize(_stream: TankIOByteStream, _data: JoinedPacketData): void {
        // STUB: 真实实现见 E2-S2.4 Story
    },
    deserialize(_stream: TankIOByteStream): JoinedPacketData {
        // STUB: 真实实现见 E2-S2.4 Story
        return { type: PacketType.Joined };
    }
};

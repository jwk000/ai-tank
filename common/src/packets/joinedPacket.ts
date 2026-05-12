// File: common/src/packets/joinedPacket.ts
// 用途：JoinedPacket（S→C, PacketType.Joined = 3）— 服务端 JWT 验收通过后下发的握手确认
// 契约：§4.7.1 JoinedPacket 字段表 + §4.4.2 鉴权时序
// stub → real 升级登记：§13.C.7.1 M3 stub 升级路线图（E2-S2.4，仅最小契约 playerId/tick；实体列表由 E5-S5.7 接管）

import { type TankIOByteStream } from "../utils/byteStream";
import { PacketType } from "./packetStream";

export interface JoinedPacketData {
    readonly type: PacketType.Joined;
    /** 服务端分配的玩家实体 ID（客户端用于识别自机） */
    readonly playerId: number;
    /** 当前服务端 tick（客户端用于对齐 §4.4 增量基线；E2-S2.4 占位 0，E5-S5.7 接管真实值） */
    readonly tick: number;
}

export const JoinedPacket = {
    serialize(stream: TankIOByteStream, data: JoinedPacketData): void {
        stream.writeUint16(data.playerId);
        stream.writeUint32(data.tick);
    },
    deserialize(stream: TankIOByteStream): JoinedPacketData {
        const playerId = stream.readUint16();
        const tick = stream.readUint32();
        return { type: PacketType.Joined, playerId, tick };
    }
};

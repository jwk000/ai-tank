// File: common/src/packets/joinPacket.ts
// 用途：JoinPacket（C→S, PacketType.Join = 4）— 客户端 WS upgrade 后首个 binary frame，携带 JWT 完成鉴权
// 契约：§4.7.1 JoinPacket 字段表 + §4.4.2 鉴权时序
// stub → real 升级登记：§13.C.7.1 M3 stub 升级路线图（E2-S2.4）

import { type TankIOByteStream } from "../utils/byteStream";
import { PacketType } from "./packetStream";

export interface JoinPacketData {
    readonly type: PacketType.Join;
    /** jose HS256 JWT；§4.6 BODY_BYTES_LIMIT=4KB 业务上限（F2 writeString u16 prefix 上限 65535，超 4096 字节由业务层校验 → close 4001 AUTH_FAILED） */
    readonly token: string;
}

export const JoinPacket = {
    serialize(stream: TankIOByteStream, data: JoinPacketData): void {
        stream.writeString(data.token);
    },
    deserialize(stream: TankIOByteStream): JoinPacketData {
        const token = stream.readString();
        return { type: PacketType.Join, token };
    }
};

// @tank-io/common 入口
// 共享协议常量、消息类型、量化函数（按 §11.2 共享代码统一放此包）
//
// 当前 W1 阶段：占位入口；W2 起按 §13.C.6 cp 命令清单注入 byteStream/packetStream/baseBullet
// 后续 Epic 引用方式：import { ... } from "@tank-io/common";

export const PACKAGE_NAME = "@tank-io/common";
export const PROTOCOL_VERSION = 1;

/** 服务端模拟频率（Hz），见 ADR-002 / §4.4 */
export const TICK_HZ = 30;

/** 服务端快照下发频率（Hz），见 ADR-002 / §4.4 */
export const SNAPSHOT_HZ = 12;

// 协议层公共导出（§4.7 / §4.7.1 / §13.C.4 包契约，E2-S2.4 起按需追加）
export { TankIOByteStream } from "./utils/byteStream.js";
export { PacketStream, PacketType } from "./packets/packetStream.js";
export type { JoinPacketData } from "./packets/joinPacket.js";
export type { JoinedPacketData } from "./packets/joinedPacket.js";

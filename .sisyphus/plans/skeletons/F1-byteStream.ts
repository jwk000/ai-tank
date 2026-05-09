// File: common/src/utils/byteStream.ts
// 改编自 Suroi commit afe53e6e7044953112dcfeb8d7b78c0b7f074829
// 来源：common/src/utils/suroiByteStream.ts (~200 行)
// 目标路径：common/src/utils/byteStream.ts
// 用途：网络协议二进制读写流（DataView 包装）+ tank-io 游戏量化辅助方法
// 改动：类名 SuroiByteStream → TankIOByteStream；移除 layer 编码、perk 位
//
// W2 Day 1 任务 E1-S5: paste-suroi-skeletons —— 直接复制本文件到目标路径

import { Numeric, τ } from "./math";

/**
 * Base ByteStream class for binary read/write operations
 * Optimized for speed, not readability
 */
export class ByteStream {
    static readonly decoder = new TextDecoder();
    static readonly encoder = new TextEncoder();

    private readonly _view: DataView;
    private readonly _u8Array: Uint8Array;

    get buffer(): ArrayBuffer { return this._view.buffer; }

    index = 0;

    constructor(
        source: ArrayBuffer,
        byteOffset?: number,
        byteLength?: number
    ) {
        this._view = new DataView(source, byteOffset, byteLength);
        this._u8Array = new Uint8Array(source, byteOffset, byteLength);
    }

    readUint8(): number {
        const val = this._view.getUint8(this.index);
        this.index += 1;
        return val;
    }

    writeUint8(value: number): this {
        this._view.setUint8(this.index, value);
        this.index += 1;
        return this;
    }

    readUint16(): number {
        const val = this._view.getUint16(this.index, true);
        this.index += 2;
        return val;
    }

    writeUint16(value: number): this {
        this._view.setUint16(this.index, value, true);
        this.index += 2;
        return this;
    }

    readUint24(): number {
        const val = (this._view.getUint16(this.index, true) << 8) + this._view.getUint8(this.index + 2);
        this.index += 3;
        return val;
    }

    writeUint24(value: number): this {
        this._view.setUint16(this.index, value >> 8, true);
        this.index += 2;
        this._view.setUint8(this.index++, value);
        return this;
    }

    readUint32(): number {
        const val = this._view.getUint32(this.index, true);
        this.index += 4;
        return val;
    }

    writeUint32(value: number): this {
        this._view.setUint32(this.index, value, true);
        this.index += 4;
        return this;
    }

    readUint64(): bigint {
        const val = this._view.getBigUint64(this.index, true);
        this.index += 8;
        return val;
    }

    writeUint64(value: bigint): this {
        this._view.setBigUint64(this.index, value, true);
        this.index += 8;
        return this;
    }

    readInt8(): number {
        const val = this._view.getInt8(this.index);
        this.index += 1;
        return val;
    }

    writeInt8(value: number): this {
        this._view.setInt8(this.index, value);
        this.index += 1;
        return this;
    }

    readInt16(): number {
        const val = this._view.getInt16(this.index, true);
        this.index += 2;
        return val;
    }

    writeInt16(value: number): this {
        this._view.setInt16(this.index, value, true);
        this.index += 2;
        return this;
    }

    readInt32(): number {
        const val = this._view.getInt32(this.index, true);
        this.index += 4;
        return val;
    }

    writeInt32(value: number): this {
        this._view.setInt32(this.index, value, true);
        this.index += 4;
        return this;
    }

    readInt64(): bigint {
        const val = this._view.getBigInt64(this.index, true);
        this.index += 8;
        return val;
    }

    writeInt64(value: bigint): this {
        this._view.setBigInt64(this.index, value, true);
        this.index += 8;
        return this;
    }

    readFloat32(): number {
        const val = this._view.getFloat32(this.index, true);
        this.index += 4;
        return val;
    }

    writeFloat32(value: number): this {
        this._view.setFloat32(this.index, value, true);
        this.index += 4;
        return this;
    }

    readFloat64(): number {
        const val = this._view.getFloat64(this.index, true);
        this.index += 8;
        return val;
    }

    writeFloat64(value: number): this {
        this._view.setFloat64(this.index, value, true);
        this.index += 8;
        return this;
    }

    /**
     * Quantized float: maps a value in [min, max] to an integer in [0, 2^(8*bytes)-1]
     */
    readFloat(min: number, max: number, bytes: 1 | 2 | 3 | 4): number {
        const range = max - min;
        let intVal: number;

        switch (bytes) {
            case 1:
                intVal = this.readUint8();
                break;
            case 2:
                intVal = this.readUint16();
                break;
            case 3:
                intVal = this.readUint24();
                break;
            case 4:
                intVal = this.readUint32();
                break;
        }

        const maxInt = (1 << (8 * bytes)) - 1;
        return min + (intVal / maxInt) * range;
    }

    writeFloat(value: number, min: number, max: number, bytes: 1 | 2 | 3 | 4): this {
        const range = max - min;
        const maxInt = (1 << (8 * bytes)) - 1;
        const intVal = Math.round(((value - min) / range) * maxInt);

        switch (bytes) {
            case 1:
                this.writeUint8(intVal);
                break;
            case 2:
                this.writeUint16(intVal);
                break;
            case 3:
                this.writeUint24(intVal);
                break;
            case 4:
                this.writeUint32(intVal);
                break;
        }

        return this;
    }

    readBoolean(): boolean {
        return this.readUint8() !== 0;
    }

    writeBoolean(value: boolean): this {
        return this.writeUint8(value ? 1 : 0);
    }

    readBooleanGroup(count: number): boolean[] {
        const result: boolean[] = [];
        let byte = this.readUint8();

        for (let i = 0; i < count; i++) {
            result.push((byte & (1 << i)) !== 0);
        }

        return result;
    }

    writeBooleanGroup(...values: boolean[]): this {
        let byte = 0;

        for (let i = 0; i < values.length; i++) {
            if (values[i]) {
                byte |= 1 << i;
            }
        }

        return this.writeUint8(byte);
    }

    readBooleanGroup2(): boolean[] {
        const result: boolean[] = [];
        let byte = this.readUint8();

        for (let i = 0; i < 8; i++) {
            result.push((byte & (1 << i)) !== 0);
        }

        return result;
    }

    writeBooleanGroup2(...values: boolean[]): this {
        let byte = 0;

        for (let i = 0; i < Math.min(values.length, 8); i++) {
            if (values[i]) {
                byte |= 1 << i;
            }
        }

        return this.writeUint8(byte);
    }

    readString(): string {
        const length = this.readUint16();
        const bytes = this._u8Array.slice(this.index, this.index + length);
        this.index += length;
        return ByteStream.decoder.decode(bytes);
    }

    writeString(value: string): this {
        const encoded = ByteStream.encoder.encode(value);
        this.writeUint16(encoded.length);
        this._u8Array.set(encoded, this.index);
        this.index += encoded.length;
        return this;
    }

    readRotation(): number {
        return (this.readUint16() / 65535) * τ;
    }

    writeRotation(value: number): this {
        return this.writeUint16((value / τ) * 65535);
    }

    readRotation2(): number {
        return (this.readUint8() / 255) * τ;
    }

    writeRotation2(value: number): this {
        return this.writeUint8((value / τ) * 255);
    }
}

/**
 * Tank-io ByteStream: extends ByteStream with game-specific quantization helpers
 * Simplified from Suroi's SuroiByteStream (no layer system, no perk fields)
 */
export class TankIOByteStream extends ByteStream {
    /**
     * Writes a position to the stream using GameConstants.maxPosition as upper bound
     * Optimized: 2 bytes per axis (uint16)
     */
    writePosition(vector: { x: number; y: number }, maxPosition: number = 2048): this {
        this.writeUint16((vector.x / maxPosition) * 65535 + 0.5);
        this.writeUint16((vector.y / maxPosition) * 65535 + 0.5);
        return this;
    }

    readPosition(maxPosition: number = 2048): { x: number; y: number } {
        return {
            x: maxPosition * this.readUint16() / 65535,
            y: maxPosition * this.readUint16() / 65535
        };
    }

    /**
     * Writes a vector with custom bounds
     */
    writeVector(
        vector: { x: number; y: number },
        minX: number,
        minY: number,
        maxX: number,
        maxY: number,
        bytes: 1 | 2 | 3 | 4
    ): this {
        this.writeFloat(vector.x, minX, maxX, bytes);
        this.writeFloat(vector.y, minY, maxY, bytes);
        return this;
    }

    readVector(
        minX: number,
        minY: number,
        maxX: number,
        maxY: number,
        bytes: 1 | 2 | 3 | 4
    ): { x: number; y: number } {
        return {
            x: this.readFloat(minX, maxX, bytes),
            y: this.readFloat(minY, maxY, bytes)
        };
    }

    /**
     * Writes an object category (tank, bullet, wall, etc.)
     */
    writeObjectType(type: number): this {
        return this.writeUint8(type);
    }

    readObjectType(): number {
        return this.readUint8();
    }

    /**
     * Writes an object ID (uint16, supports up to 65535 objects)
     */
    writeObjectId(id: number): this {
        return this.writeUint16(id);
    }

    readObjectId(): number {
        return this.readUint16();
    }

    /**
     * Writes a scale (tank/obstacle size) quantized to [minScale, maxScale] in 1 byte
     */
    writeScale(scale: number, minScale: number = 0.5, maxScale: number = 2.0): this {
        const range = maxScale - minScale;
        this.writeUint8(((scale - minScale) / range) * 255 + 0.5);
        return this;
    }

    readScale(minScale: number = 0.5, maxScale: number = 2.0): number {
        const range = maxScale - minScale;
        return minScale + range * this.readUint8() / 255;
    }

    /**
     * Writes a player name (fixed-length UTF-8 encoding)
     */
    writePlayerName(name: string, maxLength: number = 16): this {
        const byteArray = ByteStream.encoder.encode(name);

        for (let i = 0; i < maxLength; i++) {
            const val = byteArray[i] ?? 0;
            this.writeUint8(val);

            if (val === 0) break;
        }

        return this;
    }

    readPlayerName(maxLength: number = 16): string {
        const chars: number[] = [];
        let c: number;
        let i = 0;

        do {
            if ((c = this.readUint8()) === 0) {
                break;
            }

            chars[i++] = c;
        } while (i < maxLength);

        return ByteStream.decoder.decode(new Uint8Array(chars));
    }
}

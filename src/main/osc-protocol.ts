import { Buffer } from "node:buffer";

function padString(s: string): Buffer {
  const buf = Buffer.from(s + "\0");
  const padLen = 4 - (buf.length % 4);
  return padLen < 4 ? Buffer.concat([buf, Buffer.alloc(padLen)]) : buf;
}

export function encodeOSCMessage(address: string, value: number): Buffer {
  const addressBuf = padString(address);
  const typeBuf = padString(",f");
  const valueBuf = Buffer.alloc(4);
  valueBuf.writeFloatBE(value, 0);
  return Buffer.concat([addressBuf, typeBuf, valueBuf]);
}

export function decodeOSCMessage(
  buf: Buffer
): { address: string; args: number[] } | null {
  try {
    // Read address (null-terminated, padded to 4 bytes)
    let i = 0;
    const nullIdx = buf.indexOf(0, i);
    if (nullIdx < 0) return null;
    const address = buf.toString("ascii", i, nullIdx);
    i = nullIdx + 1;
    i = Math.ceil(i / 4) * 4; // align to 4-byte boundary

    // Read type tag string
    if (i >= buf.length || buf[i] !== 0x2c /* ',' */) return null;
    const typeNullIdx = buf.indexOf(0, i);
    if (typeNullIdx < 0) return null;
    const typeTag = buf.toString("ascii", i + 1, typeNullIdx); // skip ','
    i = typeNullIdx + 1;
    i = Math.ceil(i / 4) * 4;

    // Parse arguments
    const args: number[] = [];
    for (const t of typeTag) {
      if (t === "f" && i + 4 <= buf.length) {
        args.push(buf.readFloatBE(i));
        i += 4;
      } else if (t === "i" && i + 4 <= buf.length) {
        args.push(buf.readInt32BE(i));
        i += 4;
      }
    }

    return { address, args };
  } catch {
    return null;
  }
}

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { convertBuffer } from '../../electron/convert.js';

// Generate a valid 1x1 red PNG using Node's built-in zlib
function makePng() {
  // PNG signature
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  // IHDR chunk: width=1, height=1, bit_depth=8, color_type=2(RGB), compression=0, filter=0, interlace=0
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(1, 0);   // width
  ihdrData.writeUInt32BE(1, 4);   // height
  ihdrData.writeUInt8(8, 8);      // bit depth
  ihdrData.writeUInt8(2, 9);      // color type (RGB)
  ihdrData.writeUInt8(0, 10);     // compression
  ihdrData.writeUInt8(0, 11);     // filter
  ihdrData.writeUInt8(0, 12);     // interlace

  function crc(buf, start, end) {
    // CRC32 implementation
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    let crc = 0xFFFFFFFF;
    for (let i = start; i < end; i++) {
      crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcVal = crc(Buffer.concat([typeBuf, data]), 0, typeBuf.length + data.length);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crcVal, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdrChunk = chunk('IHDR', ihdrData);

  // IDAT: filter byte (0x00) + RGB pixel (255, 0, 0), deflate compressed
  const raw = Buffer.from([0x00, 0xFF, 0x00, 0x00]);
  const compressed = zlib.deflateSync(raw);
  const idatChunk = chunk('IDAT', compressed);

  // IEND chunk
  const iendChunk = chunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

const pngBuffer = makePng();

describe('convertBuffer', () => {
  it('converts PNG buffer to JPEG', async () => {
    const result = await convertBuffer(pngBuffer, 'jpg', 80);
    assert.ok(Buffer.isBuffer(result), 'result should be a Buffer');
    assert.ok(result.length > 0, 'result should be non-empty');
    assert.strictEqual(result[0], 0xFF, 'JPEG magic byte 0');
    assert.strictEqual(result[1], 0xD8, 'JPEG magic byte 1');
  });

  it('invalid buffer throws clear error', async () => {
    await assert.rejects(
      () => convertBuffer(Buffer.from('not an image'), 'jpg', 80),
      /invalid input|failed to decode|failed to encode|sharp/
    );
  });

  it('unsupported format throws clear error', async () => {
    await assert.rejects(
      () => convertBuffer(pngBuffer, 'xyz', 80),
      /unsupported format/
    );
  });
});

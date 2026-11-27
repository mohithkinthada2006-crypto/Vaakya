/**
 * extension/tools/make-icons.js
 * Dependency-free script to generate valid PNG icon files for Chrome Extension.
 * Uses only built-in Node.js 'zlib', 'fs', and 'Buffer'.
 * Implements standard PNG chunk creation and CRC32 calculation.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Precomputed CRC32 lookup table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function createChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = data.length;
  const chunk = Buffer.alloc(8 + len + 4);
  chunk.writeUInt32BE(len, 0);
  typeBuf.copy(chunk, 4);
  data.copy(chunk, 8);
  const crcTarget = Buffer.concat([typeBuf, data]);
  chunk.writeUInt32BE(crc32(crcTarget), 8 + len);
  return chunk;
}

/**
 * Generate a PNG Buffer with solid blue tile and white microphone
 * @param {number} size - width and height in pixels
 * @returns {Buffer} PNG file buffer
 */
function generateIconPNG(size) {
  const width = size;
  const height = size;

  // Allocate raw scanlines: each row has 1 filter byte (0) + width * 4 bytes (RGBA)
  const rowLength = 1 + width * 4;
  const scanlines = Buffer.alloc(height * rowLength);

  const cornerRadius = Math.max(2, Math.floor(size * 0.22));

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowLength;
    scanlines[rowOffset] = 0; // Filter method 0 (None)

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;

      // Check rounded corner transparency
      let inTile = true;
      if (x < cornerRadius && y < cornerRadius) {
        const dx = cornerRadius - x;
        const dy = cornerRadius - y;
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inTile = false;
      } else if (x >= width - cornerRadius && y < cornerRadius) {
        const dx = x - (width - 1 - cornerRadius);
        const dy = cornerRadius - y;
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inTile = false;
      } else if (x < cornerRadius && y >= height - cornerRadius) {
        const dx = cornerRadius - x;
        const dy = y - (height - 1 - cornerRadius);
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inTile = false;
      } else if (x >= width - cornerRadius && y >= height - cornerRadius) {
        const dx = x - (width - 1 - cornerRadius);
        const dy = y - (height - 1 - cornerRadius);
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inTile = false;
      }

      if (!inTile) {
        // Transparent
        scanlines[pixelOffset] = 0;
        scanlines[pixelOffset + 1] = 0;
        scanlines[pixelOffset + 2] = 0;
        scanlines[pixelOffset + 3] = 0;
        continue;
      }

      // Check if pixel is part of the white microphone icon
      const u = (x + 0.5) / width;
      const v = (y + 0.5) / height;

      let isMic = false;

      // 1. Microphone Capsule (center x = 0.5, width radius = 0.12)
      const capRadius = 0.12;
      const capTop = 0.28;
      const capBottom = 0.46;

      if (v < capTop) {
        // Top semicircle cap
        const dx = u - 0.5;
        const dy = v - capTop;
        if (dx * dx + dy * dy <= capRadius * capRadius) isMic = true;
      } else if (v > capBottom && v <= capBottom + capRadius) {
        // Bottom semicircle cap
        const dx = u - 0.5;
        const dy = v - capBottom;
        if (dx * dx + dy * dy <= capRadius * capRadius) isMic = true;
      } else if (v >= capTop && v <= capBottom) {
        // Body of capsule
        if (Math.abs(u - 0.5) <= capRadius) isMic = true;
      }

      // 2. Microphone Cradle / Arc (U-shape around capsule)
      const arcCenterY = capBottom;
      const arcOuterR = 0.21;
      const arcInnerR = 0.15;
      const distFromCenter = Math.sqrt((u - 0.5) * (u - 0.5) + (v - arcCenterY) * (v - arcCenterY));

      if (distFromCenter >= arcInnerR && distFromCenter <= arcOuterR) {
        // Bottom arc
        if (v >= arcCenterY && v <= 0.68) {
          isMic = true;
        } else if (v >= 0.35 && v < arcCenterY && Math.abs(u - 0.5) >= arcInnerR * 0.9) {
          // Upright prongs of cradle
          isMic = true;
        }
      }

      // 3. Stem (vertical line below arc)
      const stemWidth = Math.max(0.04, 1.2 / size);
      if (v >= 0.67 && v <= 0.77 && Math.abs(u - 0.5) <= stemWidth) {
        isMic = true;
      }

      // 4. Base (horizontal bar)
      const baseHeight = Math.max(0.05, 1.5 / size);
      if (v >= 0.77 && v <= 0.77 + baseHeight && Math.abs(u - 0.5) <= 0.18) {
        isMic = true;
      }

      if (isMic) {
        // White microphone
        scanlines[pixelOffset] = 255;
        scanlines[pixelOffset + 1] = 255;
        scanlines[pixelOffset + 2] = 255;
        scanlines[pixelOffset + 3] = 255;
      } else {
        // Blue tile #0b4f8a (RGB: 11, 79, 138)
        scanlines[pixelOffset] = 11;
        scanlines[pixelOffset + 1] = 79;
        scanlines[pixelOffset + 2] = 138;
        scanlines[pixelOffset + 3] = 255;
      }
    }
  }

  // PNG Signature: 89 50 4E 47 0D 0A 1A 0A
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  // IHDR Chunk: 13 bytes
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8 bits per channel
  ihdr[9] = 6; // RGBA color type
  ihdr[10] = 0; // Deflate compression
  ihdr[11] = 0; // Filter method
  ihdr[12] = 0; // Non-interlaced
  const ihdrChunk = createChunk('IHDR', ihdr);

  // IDAT Chunk: compressed scanlines
  const compressedData = zlib.deflateSync(scanlines, { level: 9 });
  const idatChunk = createChunk('IDAT', compressedData);

  // IEND Chunk: empty
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function main() {
  const outputDir = path.join(__dirname, '..', 'icons');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const sizes = [16, 32, 48, 128];
  for (const size of sizes) {
    const pngBuffer = generateIconPNG(size);
    const destPath = path.join(outputDir, `icon${size}.png`);
    fs.writeFileSync(destPath, pngBuffer);
    console.log(`Generated ${destPath} (${pngBuffer.length} bytes, ${size}x${size})`);
  }
}

if (require.main === module) {
  main();
}

module.exports = { generateIconPNG };

// Image Converter — Electron convert logic (pure, testable without Electron)

const sharp = require('sharp');

const SUPPORTED_FORMATS = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'bmp', 'tiff'];

/**
 * Convert an image buffer to the target format.
 * @param {Buffer} buffer - input image buffer
 * @param {string} format - target format (png, jpg, webp, avif, gif, bmp, tiff)
 * @param {number} quality - quality 0-100
 * @returns {Promise<Buffer>} converted image buffer
 * @throws {Error} on invalid input or unsupported format
 */
async function convertBuffer(buffer, format, quality) {
  const f = String(format).toLowerCase().trim();
  if (!SUPPORTED_FORMATS.includes(f)) {
    throw new Error(`unsupported format: ${f}`);
  }

  const normalized = f === 'jpeg' ? 'jpg' : f;

  let instance;
  try {
    instance = sharp(buffer);
  } catch (err) {
    throw new Error(`failed to decode image: ${err.message}`);
  }

  try {
    switch (normalized) {
      case 'png':
        return await instance.png().toBuffer();
      case 'jpg':
        return await instance.jpeg({ quality }).toBuffer();
      case 'webp':
        return await instance.webp({ quality }).toBuffer();
      case 'avif':
        return await instance.avif({ quality }).toBuffer();
      case 'gif':
        return await instance.gif().toBuffer();
      case 'bmp':
        return await instance.bmp().toBuffer();
      case 'tiff':
        return await instance.tiff().toBuffer();
      default:
        throw new Error(`unsupported format: ${normalized}`);
    }
  } catch (err) {
    throw new Error(`failed to encode image: ${err.message}`);
  }
}

module.exports = { convertBuffer, SUPPORTED_FORMATS };

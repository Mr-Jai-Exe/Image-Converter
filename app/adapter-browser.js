// Image Converter — browser fallback adapter

const BROWSER_FORMATS = ['png', 'jpg', 'jpeg', 'webp'];

/** Convert a file using the browser's built-in image codecs. */
export async function convert(file, format, quality) {
  const f = String(format).toLowerCase().trim();
  if (!BROWSER_FORMATS.includes(f)) {
    throw new Error(`format ${format} not supported in browser`);
  }

  const bitmap = await createImageBitmap(file);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0);

  const mime = f === 'jpg' ? 'image/jpeg' : `image/${f}`;
  const options = { type: mime };
  if (f !== 'png') options.quality = quality / 100;

  const blob = await canvas.convertToBlob(options);
  return blob;
}

// Image Converter — Electron adapter

/** Read a File as an ArrayBuffer. */
function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

/** Convert a file using the Electron main-process handler. */
export async function convert(file, format, quality) {
  if (!window.convertImageAPI) {
    throw new Error('Electron API not available — are you running in Electron?');
  }

  const arrayBuffer = await readAsArrayBuffer(file);
  const result = await window.convertImageAPI.convert({
    buffer: arrayBuffer,
    format,
    quality,
  });

  if (!result.ok) {
    throw new Error(result.error || 'conversion failed');
  }

  const bytes = new Uint8Array(result.data);
  return new Blob([bytes], { type: `image/${format}` });
}

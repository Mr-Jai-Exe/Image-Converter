// Image Converter — Tauri adapter

/** Read a File as an ArrayBuffer. */
function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

/** Convert a file using the Tauri core command. */
export async function convert(file, format, quality) {
  if (typeof window === 'undefined' || !window.__TAURI__) {
    throw new Error('Tauri API not available — are you running in Tauri?');
  }

  const { invoke } = window.__TAURI__.__tauri__;

  const arrayBuffer = await readAsArrayBuffer(file);
  const bytes = new Uint8Array(arrayBuffer);

  const result = await invoke('convert_image', {
    bytes: Array.from(bytes),
    format,
    quality,
  });

  if (result === null || result === undefined) {
    throw new Error('conversion failed: empty response from Tauri');
  }

  // invoke returns Uint8Array from Rust Vec<u8>
  const responseBytes = new Uint8Array(result);
  return new Blob([responseBytes], { type: `image/${format}` });
}

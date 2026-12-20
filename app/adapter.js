// Image Converter — adapter selector

// Detects the host environment at load time.
export function detectEnvironment() {
  if (typeof window !== 'undefined') {
    if (window.__TAURI__) {
      return 'tauri';
    }
    if (window.convertImageAPI) {
      return 'electron';
    }
  }
  if (typeof process !== 'undefined' && process.versions && process.versions.electron) {
    return 'electron';
  }
  return 'browser';
}

/** Returns the adapter key for the given environment (defaults to detected). */
export function selectAdapter(env = detectEnvironment()) {
  return env;
}

/** Resolves the adapter module for the given environment. */
export async function resolveAdapter(env = detectEnvironment()) {
  switch (env) {
    case 'tauri':
      return await import('./adapter-tauri.js');
    case 'electron':
      return await import('./adapter-electron.js');
    case 'browser':
    default:
      return await import('./adapter-browser.js');
  }
}

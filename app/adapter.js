// Image Converter — adapter selector

// Detects the host environment at load time.
export function detectEnvironment() {
  if (typeof window !== 'undefined' && window.__TAURI__) {
    return 'tauri';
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

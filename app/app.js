// Image Converter — shared frontend core

/** Clamp a quality value to the inclusive range 0-100. */
export function clampQuality(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return 80;
  return Math.min(100, Math.max(0, Math.round(n)));
}

/** Normalize a format string to the canonical lowercase form used by backends. */
export function normalizeFormat(format) {
  const f = String(format).toLowerCase().trim();
  if (f === 'jpeg') return 'jpg';
  return f;
}

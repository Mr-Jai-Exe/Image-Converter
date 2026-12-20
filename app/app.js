// Image Converter — shared frontend core

import { resolveAdapter } from './adapter.js';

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

// Browser-only UI wiring. Skipped in non-DOM environments (e.g. tests).
if (typeof document !== 'undefined') {
  // DOM elements
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const formatSelect = document.getElementById('format-select');
  const qualitySlider = document.getElementById('quality-slider');
  const qualityValue = document.getElementById('quality-value');
  const convertBtn = document.getElementById('convert-btn');
  const downloadBtn = document.getElementById('download-btn');
  const previewOriginal = document.getElementById('preview-original');
  const previewResult = document.getElementById('preview-result');
  const fileMeta = document.getElementById('file-meta');
  const resultMeta = document.getElementById('result-meta');
  const messageEl = document.getElementById('message');

  // State
  let sourceFile = null;
  let resultBlob = null;
  let adapter = null;

  // Messages
  function showMessage(text, type) {
    messageEl.textContent = text;
    messageEl.className = `message message--${type}`;
    messageEl.style.display = text ? 'block' : 'none';
  }

  function setConverting(isConverting) {
    convertBtn.disabled = isConverting || !sourceFile;
    downloadBtn.disabled = !resultBlob;
    dropZone.classList.toggle('converting', isConverting);
  }

  function showPreview(fileOrBlob, container) {
    container.innerHTML = '';
    const img = document.createElement('img');
    img.src = URL.createObjectURL(fileOrBlob);
    img.alt = 'Preview';
    container.appendChild(img);
    container.setAttribute('aria-hidden', 'false');
    return img.src;
  }

  function revokePreview(container) {
    const img = container.querySelector('img');
    if (img) {
      URL.revokeObjectURL(img.src);
      container.innerHTML = '';
      container.setAttribute('aria-hidden', 'true');
    }
  }

  // File handling
  async function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showMessage('Please select a valid image file.', 'error');
      return;
    }

    sourceFile = file;
    fileMeta.textContent = `${file.name} • ${(file.size / 1024).toFixed(1)} KB`;
    revokePreview(previewResult);
    resultBlob = null;
    downloadBtn.disabled = true;
    showPreview(file, previewOriginal);
    previewOriginal.setAttribute('aria-hidden', 'false');
    showMessage('', 'error');
    setConverting(false);
  }

  dropZone.addEventListener('click', () => fileInput.click());

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
  });

  // Format / quality
  qualitySlider.addEventListener('input', (e) => {
    qualityValue.textContent = e.target.value;
  });

  // Convert
  convertBtn.addEventListener('click', async () => {
    if (!sourceFile || !adapter) return;

    const format = normalizeFormat(formatSelect.value);
    const quality = clampQuality(qualitySlider.value);

    setConverting(true);
    showMessage('', 'error');

    try {
      resultBlob = await adapter.convert(sourceFile, format, quality);
      showPreview(resultBlob, previewResult);
      resultMeta.textContent = `Converted to ${format.toUpperCase()}`;
      previewResult.setAttribute('aria-hidden', 'false');
      downloadBtn.disabled = false;
      showMessage('Conversion complete.', 'success');
    } catch (err) {
      showMessage(err.message || 'Conversion failed.', 'error');
      revokePreview(previewResult);
      resultBlob = null;
      downloadBtn.disabled = true;
    } finally {
      setConverting(false);
    }
  });

  // Download
  downloadBtn.addEventListener('click', () => {
    if (!resultBlob) return;
    const url = URL.createObjectURL(resultBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `converted.${formatSelect.value}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Initialize adapter
  (async () => {
    try {
      const mod = await resolveAdapter();
      adapter = mod;
      convertBtn.disabled = false;
    } catch (err) {
      showMessage(`Failed to load converter: ${err.message}`, 'error');
      convertBtn.disabled = true;
    }
  })();
}

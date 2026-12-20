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

/** Format bytes into a human-readable string. */
export function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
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
  const sourceBadge = document.getElementById('source-badge');
  const resultBadge = document.getElementById('result-badge');
  const sourceInfo = document.getElementById('source-info');
  const resultInfo = document.getElementById('result-info');
  const messageEl = document.getElementById('app-message');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');

  // State
  let sourceFile = null;
  let resultBlob = null;
  let adapter = null;

  // Messages
  function showMessage(text, type = 'info') {
    messageEl.textContent = text;
    messageEl.className = `message message--${type}`;
    messageEl.style.display = text ? 'block' : 'none';
  }

  function setStatus(text, online = true) {
    if (statusText) statusText.textContent = text;
    if (statusDot) {
      statusDot.className = 'status-dot';
      if (online) statusDot.classList.add('status-dot--online');
    }
  }

  function setConverting(isConverting) {
    convertBtn.disabled = isConverting || !sourceFile;
    downloadBtn.disabled = !resultBlob;
    dropZone.classList.toggle('converting', isConverting);

    if (isConverting) {
      convertBtn.classList.add('btn-converting');
      convertBtn.querySelector('.btn-icon').innerHTML = '';
    } else {
      convertBtn.classList.remove('btn-converting');
      convertBtn.querySelector('.btn-icon').innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 19H19"></path>
          <path d="M12 5L19 12M12 5L5 12M19 12L12 19M5 12L12 19"></path>
        </svg>
      `;
    }
  }

  function showEmptyPreview(container) {
    container.innerHTML = `
      <div class="preview-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M8.5 8.5l5 5"></path>
        </svg>
        <p>No image</p>
      </div>
    `;
    container.setAttribute('aria-hidden', 'true');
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
    }
    showEmptyPreview(container);
  }

  function updateFileInfo(container, file, label) {
    if (!container) return;
    const size = formatBytes(file.size);
    container.innerHTML = `
      <div class="file-info-row">
        <span class="file-info-label">${label}</span>
        <span class="file-info-value">${size}</span>
      </div>
    `;
    container.setAttribute('aria-hidden', 'false');
  }

  function hideFileInfo(container) {
    if (!container) return;
    container.innerHTML = '';
    container.setAttribute('aria-hidden', 'true');
  }

  // File handling
  async function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showMessage('Please select a valid image file.', 'error');
      return;
    }

    sourceFile = file;
    sourceBadge.textContent = file.type.split('/')[1].toUpperCase();
    updateFileInfo(sourceInfo, file, 'Original size');
    revokePreview(previewResult);
    resultBlob = null;
    resultBadge.textContent = '—';
    hideFileInfo(resultInfo);
    downloadBtn.disabled = true;
    showPreview(file, previewOriginal);
    showMessage('', 'error');
    setConverting(false);
    setStatus('Image loaded', true);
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
    setStatus('Converting…', true);

    try {
      const start = performance.now();
      resultBlob = await adapter.convert(sourceFile, format, quality);
      const elapsed = ((performance.now() - start) / 1000).toFixed(2);

      showPreview(resultBlob, previewResult);
      resultBadge.textContent = format.toUpperCase();
      updateFileInfo(resultInfo, resultBlob, 'Converted size');
      previewResult.setAttribute('aria-hidden', 'false');
      downloadBtn.disabled = false;
      showMessage(`Conversion complete in ${elapsed}s.`, 'success');
      setStatus('Ready', true);
    } catch (err) {
      showMessage(err.message || 'Conversion failed.', 'error');
      revokePreview(previewResult);
      resultBlob = null;
      resultBadge.textContent = '—';
      hideFileInfo(resultInfo);
      downloadBtn.disabled = true;
      setStatus('Error', false);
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
    const ext = normalizeFormat(formatSelect.value);
    a.download = `converted.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showMessage('Downloaded.', 'success');
  });

  // Initialize adapter
  (async () => {
    try {
      const mod = await resolveAdapter();
      adapter = mod;
      convertBtn.disabled = false;
      setStatus('Ready', true);
    } catch (err) {
      showMessage(`Failed to load converter: ${err.message}`, 'error');
      convertBtn.disabled = true;
      setStatus('Error', false);
    }
  })();

  // Initialize empty previews
  showEmptyPreview(previewOriginal);
  showEmptyPreview(previewResult);
}

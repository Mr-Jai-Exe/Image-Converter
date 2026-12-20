import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { clampQuality, normalizeFormat } from '../../app/app.js';
import { selectAdapter } from '../../app/adapter.js';

describe('clampQuality', () => {
  it('clamps 0 to 0', () => {
    assert.strictEqual(clampQuality(0), 0);
  });

  it('clamps 100 to 100', () => {
    assert.strictEqual(clampQuality(100), 100);
  });

  it('clamps 150 to 100', () => {
    assert.strictEqual(clampQuality(150), 100);
  });

  it('clamps -10 to 0', () => {
    assert.strictEqual(clampQuality(-10), 0);
  });

  it('returns 80 unchanged', () => {
    assert.strictEqual(clampQuality(80), 80);
  });
});

describe('normalizeFormat', () => {
  it('normalizes jpeg to jpg', () => {
    assert.strictEqual(normalizeFormat('jpeg'), 'jpg');
  });

  it('normalizes JPG to jpg', () => {
    assert.strictEqual(normalizeFormat('JPG'), 'jpg');
  });

  it('keeps png unchanged', () => {
    assert.strictEqual(normalizeFormat('png'), 'png');
  });

  it('keeps webp unchanged', () => {
    assert.strictEqual(normalizeFormat('webp'), 'webp');
  });
});

describe('selectAdapter', () => {
  it('returns tauri when env is tauri', () => {
    assert.strictEqual(selectAdapter('tauri'), 'tauri');
  });

  it('returns electron when env is electron', () => {
    assert.strictEqual(selectAdapter('electron'), 'electron');
  });

  it('returns browser when env is browser', () => {
    assert.strictEqual(selectAdapter('browser'), 'browser');
  });

  it('detects browser by default in Node', () => {
    assert.strictEqual(selectAdapter(), 'browser');
  });
});

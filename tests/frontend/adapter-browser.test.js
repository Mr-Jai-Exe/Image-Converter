import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// Mock browser APIs before importing the adapter
global.createImageBitmap = async () => ({
  width: 10,
  height: 10,
});

class MockCanvas {
  constructor() {
    this.width = 0;
    this.height = 0;
  }
  getContext() {
    return {
      drawImage: () => {},
      canvas: this,
    };
  }
  convertToBlob(options) {
    return Promise.resolve(
      new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: options.type })
    );
  }
}

global.OffscreenCanvas = MockCanvas;

import { convert } from '../../app/adapter-browser.js';

describe('convert (browser fallback)', () => {
  it('converts to JPEG', async () => {
    const file = new File([new Uint8Array([0, 0, 0, 0])], 'test.png', {
      type: 'image/png',
    });
    const result = await convert(file, 'jpg', 80);
    assert.ok(result instanceof Blob, 'result should be a Blob');
    assert.ok(result.size > 0, 'result should be non-empty');
  });

  it('converts to WebP', async () => {
    const file = new File([new Uint8Array([0, 0, 0, 0])], 'test.png', {
      type: 'image/png',
    });
    const result = await convert(file, 'webp', 80);
    assert.ok(result instanceof Blob, 'result should be a Blob');
  });

  it('throws for unsupported format AVIF', async () => {
    const file = new File([new Uint8Array([0, 0, 0, 0])], 'test.png', {
      type: 'image/png',
    });
    await assert.rejects(() => convert(file, 'avif', 80), /not supported in browser/);
  });

  it('throws for unsupported format GIF', async () => {
    const file = new File([new Uint8Array([0, 0, 0, 0])], 'test.png', {
      type: 'image/png',
    });
    await assert.rejects(() => convert(file, 'gif', 80), /not supported in browser/);
  });
});

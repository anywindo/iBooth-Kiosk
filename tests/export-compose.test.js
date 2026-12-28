import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveActiveExportSettings,
  resolveBleedPixels,
  resolveExportPixelSize,
} from '../src/core/exportCompose.js';

test('2mm bleed at 300 PPI adds pixels on every edge', () => {
  assert.equal(resolveBleedPixels({ includeBleed: true, bleedMm: 2, ppi: 300 }), 24);
  assert.equal(resolveBleedPixels({ includeBleed: false, bleedMm: 2, ppi: 300 }), 0);
});

test('20mm bleed at 300 PPI is large enough to show on a test print', () => {
  assert.equal(resolveBleedPixels({ includeBleed: true, bleedMm: 20, ppi: 300 }), 236);
});

test('export size grows by bleed on both axes', () => {
  const size = resolveExportPixelSize({
    width: 1200,
    height: 1800,
    dpi: 300,
    ppi: 300,
    includeBleed: true,
    bleedMm: 2,
  });
  assert.equal(size.imageWidth, 1200);
  assert.equal(size.imageHeight, 1800);
  assert.equal(size.bleedPixels, 24);
  assert.equal(size.exportWidth, 1248);
  assert.equal(size.exportHeight, 1848);
});

test('kiosk print settings keep Dash bleed instead of falling back to off', () => {
  const resolved = resolveActiveExportSettings(
    { includeBleed: true, bleed: 2, bleedColor: '#ffffff', ppi: 300, format: 'png', colorMode: 'rgb' },
    { includeBleed: false, bleed: 2 }
  );
  assert.equal(resolved.includeBleed, true);
  assert.equal(resolved.bleed, 2);
  assert.equal(resolved.ppi, 300);
});

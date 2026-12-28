import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveRendererStaticPath } from '../electron/services/rendererStaticPath.js';

function makeFixture(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'ibooth-static-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const root = path.join(base, 'renderer');
  fs.mkdirSync(path.join(root, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(root, 'index.html'), '<html></html>');
  fs.writeFileSync(path.join(root, 'assets', 'SHUTTER BEEP-abc.mp3'), 'audio');
  fs.writeFileSync(path.join(base, 'outside.txt'), 'outside');
  return root;
}

test('serves assets whose names contain spaces', (t) => {
  const root = makeFixture(t);
  const { pathname } = new URL('SHUTTER BEEP-abc.mp3', 'http://127.0.0.1/assets/index.js');
  assert.equal(resolveRendererStaticPath(root, pathname), path.join(root, 'assets', 'SHUTTER BEEP-abc.mp3'));
});

test('falls back to index.html for routes and invalid paths', (t) => {
  const root = makeFixture(t);
  const index = path.join(root, 'index.html');
  for (const pathname of ['/', '/catalog', '/assets', '/%E0%A4%A', '/a%00b', '/..%2Foutside.txt']) {
    assert.equal(resolveRendererStaticPath(root, pathname), index, pathname);
  }
});

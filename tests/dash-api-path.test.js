import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDashApiUrl } from '../electron/services/dashApiPath.js';

const origin = 'https://dash.ibooth.arwndoprtma.space';

test('Dash proxy accepts normalized /api paths and query strings', () => {
  assert.equal(
    resolveDashApiUrl(origin, '/api/qris/status?transactionId=abc'),
    `${origin}/api/qris/status?transactionId=abc`
  );
  assert.equal(
    resolveDashApiUrl(origin, '/api/./booth-pass/issue'),
    `${origin}/api/booth-pass/issue`
  );
});

test('Dash proxy rejects path traversal that only matched the /api/ prefix', () => {
  assert.equal(resolveDashApiUrl(origin, '/api/../admin'), null);
  assert.equal(resolveDashApiUrl(origin, '/api/%2e%2e/admin'), null);
  assert.equal(resolveDashApiUrl(origin, '/api/%2e%2e%2fadmin'), null);
  assert.equal(resolveDashApiUrl(origin, '/api/..%2fadmin'), null);
  assert.equal(resolveDashApiUrl(origin, '/api/foo/../../login'), null);
  assert.equal(resolveDashApiUrl(origin, '/api\\..\\admin'), null);
  assert.equal(resolveDashApiUrl(origin, '//evil.example/api/qris'), null);
});

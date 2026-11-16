import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabaseReady } from '../middlewares/databaseReady.js';

test('offline/connecting database rejects immediately without executing a query; reconnect restores access', () => {
  let state = 0;
  const databaseReady = createDatabaseReady(() => state);
  let calls = 0;
  const headers = {};
  const res = {
    set(key, value) { headers[key] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  for (state of [0, 2, 3]) {
    databaseReady({}, res, () => calls++);
    assert.equal(calls, 0);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.code, 'DATABASE_UNAVAILABLE');
    assert.equal(headers['Retry-After'], '5');
    assert.equal(headers['Cache-Control'], 'no-store');
  }
  state = 1;
  databaseReady({}, res, () => calls++);
  assert.equal(calls, 1);
});

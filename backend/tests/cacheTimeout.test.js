import test from 'node:test';
import assert from 'node:assert/strict';
import { createAsyncCache } from '../utils/asyncCache.js';

test('hung shared load times out; retry succeeds and late result cannot replace it', async () => {
  const cache = createAsyncCache({ loadTimeoutMs: 20 });
  let finish, calls = 0;
  const stuck = () => { calls++; return new Promise(resolve => { finish = resolve; }); };
  const results = await Promise.allSettled([cache('map', stuck), cache('map', stuck)]);
  assert.equal(calls, 1);
  for (const result of results) {
    assert.equal(result.status, 'rejected');
    assert.equal(result.reason.code, 'CACHE_LOAD_TIMEOUT');
  }
  assert.equal(await cache('map', async () => 'new'), 'new');
  finish('old');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(await cache('map', async () => 'unexpected'), 'new');
});

test('failed background refresh preserves fresh data without extending freshness', async () => {
  let time = 0;
  const cache = createAsyncCache({ ttl: 100, now: () => time, loadTimeoutMs: 20 });
  await cache('map', async () => 'snapshot');
  const refreshing = cache('map', () => new Promise(() => {}), { refresh: true });
  assert.equal(await cache('map', async () => 'unexpected'), 'snapshot');
  await assert.rejects(refreshing, { code: 'CACHE_LOAD_TIMEOUT' });
  assert.equal(await cache('map', async () => 'unexpected'), 'snapshot');
  time = 101;
  assert.equal(await cache('map', async () => 'updated'), 'updated');
});

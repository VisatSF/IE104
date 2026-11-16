import test from 'node:test';
import assert from 'node:assert/strict';
import { createAsyncCache } from '../utils/asyncCache.js';

test('slow background refresh does not block fresh readers and shares refresh work', async () => {
  let time = 0, finish, calls = 0;
  const cache = createAsyncCache({ttl: 60000, now: () => time});
  await cache('map', async () => 'original');
  time = 20000;
  const load = () => { calls++; return new Promise(resolve => { finish = resolve; }); };
  const pending = cache('map', load, {refresh:true});
  const shared = cache('map', load, {refresh:true});
  assert.equal(await cache('map', load), 'original');
  assert.equal(calls, 1);
  finish('updated');
  assert.deepEqual(await Promise.all([pending, shared]), ['updated', 'updated']);
  assert.equal(await cache('map', load), 'updated');
});

test('failed refresh retains fresh data but never extends its original expiry', async () => {
  let time = 0;
  const cache = createAsyncCache({ttl: 60, now: () => time});
  await cache('map', async () => 'original');
  time = 20;
  await assert.rejects(cache('map', async () => { throw Error('offline'); }, {refresh:true}));
  assert.equal(await cache('map', async () => 'wrong'), 'original');
  time = 61;
  assert.equal(await cache('map', async () => 'updated'), 'updated');
});

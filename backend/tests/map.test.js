import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { gunzipSync } from 'node:zlib';
import { createAsyncCache } from '../utils/asyncCache.js';
import Restaurant from '../models/Restaurant.js';
import { getMapRestaurants } from '../controllers/restaurantController.js';

test('cache shares concurrent loads, expires, separates keys and retries failures', async () => {
  let time = 0, calls = 0;
  const cache = createAsyncCache({ttl: 10, now: () => time});
  const load = async () => ++calls;
  assert.deepEqual(await Promise.all([cache('a', load), cache('a', load)]), [1, 1]);
  assert.equal(await cache('b', load), 2);
  assert.equal(await cache('a', load), 1);
  time = 11;
  assert.equal(await cache('a', load), 3);
  await assert.rejects(cache('bad', () => { throw Error('offline'); }));
  assert.equal(await cache('bad', load), 4);
});

test('map preserves all records, compresses, reuses queries and serves conditional requests', async t => {
  const records = Array.from({length: 6791}, (_, i) => ({_id: String(i), name: `Restaurant ${i}`, location: {coordinates: [106.7, 10.7]}}));
  let queries = 0;
  t.mock.method(Restaurant, 'find', () => {
    queries++;
    return {limit(n) {assert.equal(n, 0); return this;}, maxTimeMS(ms) {assert.equal(ms, 20000); return this;}, setOptions(options) {assert.equal(options.timeoutMS, 25000); return this;}, lean: async () => records};
  });
  const app = express();
  app.get('/map', getMapRestaurants);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => server.close());
  const request = (headers, path = '/map') => new Promise((resolve, reject) => {
    http.get({hostname: '127.0.0.1', port: server.address().port, path, headers}, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks)}));
    }).on('error', reject);
  });
  const [first, second] = await Promise.all([request({'Accept-Encoding': 'gzip'}), request({'Accept-Encoding': 'gzip'})]);
  assert.equal(queries, 1);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(first.headers['content-encoding'], 'gzip');
  const decoded = gunzipSync(first.body);
  assert.equal(JSON.parse(decoded).count, 6791);
  assert.deepEqual(JSON.parse(decoded).restaurants, records);
  assert.ok(first.body.length < decoded.length / 2);
  const conditional = await request({'Accept-Encoding':'gzip', 'If-None-Match':first.headers.etag});
  assert.equal(conditional.status, 304);
  assert.equal(queries, 1);
  const plain = await request({'Accept-Encoding':'identity'});
  assert.deepEqual(JSON.parse(plain.body).restaurants, records);
  const plainConditional = await request({"Accept-Encoding":"identity", "If-None-Match":plain.headers.etag});
  assert.equal(plainConditional.status, 304);
  assert.equal(plain.headers['content-encoding'], undefined);
  await request({}, '/map?q=coffee');
  await request({}, '/map?q=noodles');
  assert.equal(queries, 4, 'two map queries plus one shared fuzzy-search index load');
});


test('refreshing an expired key does not evict a different live entry', async () => {
  let time = 0;
  const cache = createAsyncCache({ ttl: 10, maxEntries: 2, now: () => time });
  await cache('old', async () => 1);
  time = 5;
  await cache('live', async () => 2);
  time = 11;
  await cache('old', async () => 3);
  assert.equal(await cache('live', async () => 99), 2);
});

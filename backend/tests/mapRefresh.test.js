import test from 'node:test';
import assert from 'node:assert/strict';
import { startRefreshLoop } from '../utils/refreshLoop.js';
import { withTimeout } from '../utils/withTimeout.js';
import { createAsyncCache } from '../utils/asyncCache.js';
const flush = () => new Promise(resolve => setImmediate(resolve));

test('request timeout does not discard shared background result', async () => {
  const cache = createAsyncCache({ loadTimeoutMs: 1000 });
  let finish, calls = 0;
  const load = () => { calls++; return new Promise(resolve => { finish = resolve; }); };
  const background = cache('map', load);
  await assert.rejects(withTimeout(cache('map', load), 10), { code: 'CACHE_LOAD_TIMEOUT' });
  finish('complete map');
  await background;
  assert.equal(await cache('map', load), 'complete map');
  assert.equal(calls, 1);
});

test('refresh waits for completion, backs off errors, resets after recovery and stops', async () => {
  let finish, calls = 0, fail = true, scheduled, cancelled;
  const errors = [];
  const stop = startRefreshLoop({
    isReady: () => true,
    load: async () => { calls++; await new Promise(resolve => { finish = resolve; }); if (fail) throw Error('socket read timeout'); },
    onError: (e, delay) => errors.push([e.message, delay]),
    schedule: (fn, ms) => { scheduled = { fn, ms }; return scheduled; },
    cancel: timer => { cancelled = timer; },
  });
  assert.equal(scheduled, undefined, 'no overlapping refresh while load is pending');
  finish(); await flush();
  assert.deepEqual(errors, [['socket read timeout', 40000]]);
  scheduled.fn(); finish(); await flush();
  assert.equal(scheduled.ms, 80000);
  fail = false;
  scheduled.fn(); finish(); await flush();
  assert.equal(scheduled.ms, 20000);
  assert.equal(calls, 3);
  stop(); assert.equal(cancelled, scheduled);
});

test('offline refresh skips database queries and stop during a load prevents rescheduling', async () => {
  let ready = false, calls = 0, scheduled, finish;
  const stop = startRefreshLoop({
    isReady: () => ready,
    load: () => { calls++; return new Promise(resolve => { finish = resolve; }); },
    onError: assert.fail,
    schedule: (fn, ms) => { scheduled = { fn, ms }; return scheduled; },
    cancel: () => {},
  });
  assert.equal(calls, 0);
  ready = true; scheduled.fn();
  const previous = scheduled;
  stop(); finish(); await flush();
  assert.equal(calls, 1);
  assert.equal(scheduled, previous);
});

export function startRefreshLoop({ load, isReady, onError, interval = 20000,
  maxDelay = 120000, schedule = setTimeout, cancel = clearTimeout }) {
  let stopped = false, timer, failures = 0;
  async function tick() {
    let delay = interval;
    try {
      if (isReady()) {
        await load();
        failures = 0;
      }
    } catch (error) {
      delay = Math.min(maxDelay, interval * 2 ** Math.min(++failures, 3));
      onError(error, delay);
    } finally {
      if (!stopped) {
        timer = schedule(() => { void tick(); }, delay);
        timer?.unref?.();
      }
    }
  }
  void tick();
  return () => { stopped = true; cancel(timer); };
}

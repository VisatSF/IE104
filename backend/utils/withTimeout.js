// Limit a caller's wait without cancelling shared work needed by other callers.
export async function withTimeout(work, ms) {
  let timer;
  try {
    return await Promise.race([work, new Promise((_, reject) => {
      timer = setTimeout(() => {
        const error = new Error('Map response wait timed out');
        error.code = 'CACHE_LOAD_TIMEOUT';
        reject(error);
      }, ms);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

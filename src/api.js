// Telegram authenticates the current Mini App session. Never forward raw initData.
export async function api(path, { method = 'GET', body = {}, signal, timeout = 30000 } = {}) {
  const service = window.Telegram?.WebApp?.Serverless;
  if (!service?.call) throw new Error('Открой приложение в обновлённом Telegram.');
  if (!path.startsWith('/api/')) throw new Error('Invalid API path');
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const { initData, ...input } = body;
  return new Promise((resolve, reject) => {
    let finished = false;
    function finish(error, reply) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      if (error) return reject(error);
      if (!Number.isInteger(reply?.status) || !reply.body || typeof reply.body !== 'object') {
        return reject(new Error('Некорректный ответ сервера.'));
      }
      resolve({ status: reply.status, ok: reply.status >= 200 && reply.status < 300, body: reply.body });
    }
    // The SDK can't cancel a dispatched request. Ignore its late callback.
    const abort = () => finish(new DOMException('Aborted', 'AbortError'));
    const timer = setTimeout(() => finish(new DOMException('Timeout', 'TimeoutError')), timeout);
    signal?.addEventListener('abort', abort, { once: true });
    try {
      service.call('api', { method, path, body: input }, finish);
    } catch (error) {
      finish(error);
    }
  });
}

export async function postApi(path, body = {}, signal) {
  return (await api(path, { method: 'POST', body, signal })).body;
}

export function requestId() {
  return crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('');
}

// Only the first call includes the photo. Polling a job never spends another try.
export async function tryOnJob(path, body) {
  const deadline = Date.now() + 300000;
  const input = { ...body, requestId: requestId() };
  const submit = () => postApi(path, input);
  let result;
  try {
    result = await submit();
  } catch (error) {
    // The first acknowledgement may have been lost. Reuse its idempotency key.
    if (error.name !== 'TimeoutError' && error.status !== 0) throw error;
    result = await submit();
  }
  const jobId = result.jobId;
  let failures = 0;
  while (result.success && result.pending) {
    if (!jobId) throw new Error('Сервер не вернул номер примерки.');
    await new Promise(resolve => setTimeout(resolve, 3000));
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new DOMException('Timeout', 'TimeoutError');
    try {
      const response = await api('/api/tryon-status', {
        method: 'POST', body: { jobId }, timeout: Math.min(15000, remaining),
      });
      if (response.status >= 500) throw new Error('Ошибка проверки примерки');
      result = response.body;
      failures = 0;
    } catch (error) {
      if (++failures >= 3 || Date.now() >= deadline) throw error;
    }
  }
  return result;
}

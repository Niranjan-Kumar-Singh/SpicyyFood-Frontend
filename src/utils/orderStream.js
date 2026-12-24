const API_ORIGIN =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? 'https://spicyyfood-backend.onrender.com'
    : 'http://localhost:5000');

const STREAM_URL = `${API_ORIGIN.replace(/\/+$/, '')}/api/orders/stream`;

/**
 * Subscribe to live order SSE updates using fetch() streaming so the JWT stays in headers
 * (never exposed in query strings). Automatically reconnects with exponential backoff.
 */
export function subscribeOrderStream({ onOrderEvent, onStatusChange } = {}) {
  let closed = false;
  let controller = null;
  let retryTimer = null;
  let retryDelay = 2000;

  const parseChunk = (buffer) => {
    const blocks = buffer.split('\n\n');
    const remainder = blocks.pop() || '';
    for (const block of blocks) {
      let eventType = 'message';
      const dataLines = [];
      for (const line of block.split('\n')) {
        if (!line || line.startsWith(':')) continue;
        if (line.startsWith('event:')) {
          eventType = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trim());
        }
      }
      if (dataLines.length === 0) continue;
      try {
        const parsed = JSON.parse(dataLines.join('\n'));
        if (eventType === 'order' && typeof onOrderEvent === 'function') {
          onOrderEvent(parsed);
        }
      } catch {
        // Ignore malformed frame
      }
    }
    return remainder;
  };

  const connect = async () => {
    if (closed) return;
    const token = localStorage.getItem('token');
    if (!token) {
      onStatusChange?.('offline');
      return;
    }

    controller = new AbortController();
    try {
      const response = await fetch(STREAM_URL, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
        },
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`SSE status ${response.status}`);
      }

      retryDelay = 2000;
      onStatusChange?.('live');

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (!closed) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        buffer = parseChunk(buffer);
      }
    } catch {
      if (closed) return;
    }

    if (!closed) {
      onStatusChange?.('reconnecting');
      const delay = retryDelay;
      retryDelay = Math.min(retryDelay * 2, 15000);
      retryTimer = setTimeout(connect, delay);
    }
  };

  connect();

  return () => {
    closed = true;
    if (retryTimer) clearTimeout(retryTimer);
    if (controller) controller.abort();
  };
}

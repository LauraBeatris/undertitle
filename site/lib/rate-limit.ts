type Window = { count: number; resetAt: number };

const MAX_KEYS = 5000;

/**
 * A fixed-window counter: `limit` hits per `windowMs` for each key. The returned function counts a hit and says
 * whether it is still allowed. It lives in the server's memory, so each running instance keeps its own count;
 * that is enough to stop one source hammering the form, not a substitute for a firewall rule.
 */
export function createLimiter(limit: number, windowMs: number) {
  const windows = new Map<string, Window>();

  return function allow(key: string, now = Date.now()): boolean {
    if (windows.size >= MAX_KEYS) {
      for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
      // Still full of live keys: refuse new ones instead of growing without bound.
      if (windows.size >= MAX_KEYS && !windows.has(key)) return false;
    }

    const current = windows.get(key);
    if (!current || current.resetAt <= now) {
      windows.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    current.count += 1;
    return current.count <= limit;
  };
}

// Fixed-window, bounded, process-local rate limiter for a single instance.
export function createRateLimit({ windowMs, max, message, maxKeys = 10000 }) {
  const clients = new Map();
  let nextSweep = 0;
  return (req, res, next) => {
    if (req.method === "OPTIONS") return next();
    const now = Date.now();
    if (now >= nextSweep) {
      for (const [key, entry] of clients) {
        if (entry.until <= now) clients.delete(key);
      }
      nextSweep = now + Math.min(windowMs, 60000);
    }
    // Group IPv6 addresses by /64, including compressed notation.
    const key = ipKey(req.ip || req.socket.remoteAddress || "unknown");
    let entry = clients.get(key);
    if (entry && entry.until <= now) {
      clients.delete(key);
      entry = undefined;
    }
    if (!entry && clients.size < maxKeys) {
      entry = { count: 0, until: now + windowMs };
      clients.set(key, entry);
    }
    if (!entry || entry.count >= max) {
      res.set(
        "Retry-After",
        String(
          Math.max(1, Math.ceil((entry ? entry.until - now : 60000) / 1000)),
        ),
      );
      return res.status(429).json({ message });
    }
    entry.count++;
    next();
  };
}

function ipKey(ip) {
  if (ip.startsWith("::ffff:") && ip.includes(".")) return ip.slice(7);
  if (!ip.includes(":")) return ip;
  const [left, right] = ip.toLowerCase().split("::");
  const a = left ? left.split(":") : [];
  const b = right ? right.split(":") : [];
  const parts =
    right === undefined
      ? a
      : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
  return parts
    .slice(0, 4)
    .map((x) => x.padStart(4, "0"))
    .join(":");
}

export const apiLimit = createRateLimit({
  windowMs: 60000,
  max: 300,
  message: "Too many requests. Please try again shortly.",
});
export const loginLimit = createRateLimit({
  windowMs: 15 * 60000,
  max: 15,
  message: "Too many login attempts. Please try again later.",
});
export const enquiryLimit = createRateLimit({
  windowMs: 15 * 60000,
  max: 5,
  message: "Too many enquiries. Please try again later.",
});
export const uploadLimit = createRateLimit({
  windowMs: 60000,
  max: 10,
  message: "Too many uploads. Please try again shortly.",
});

export const accountLimit = createRateLimit({
  windowMs: 15 * 60000,
  max: 10,
  message: "Too many account update attempts. Please try again later.",
});

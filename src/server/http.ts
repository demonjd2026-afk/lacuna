export const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

/** Same-origin JSON only, and never more than a few KB. */
export async function body(request: Request, most = 2048): Promise<Record<string, unknown> | null> {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return null;
  if (!request.headers.get('content-type')?.startsWith('application/json')) return null;
  const text = await request.text();
  if (text.length > most) return null;
  try { const v = JSON.parse(text); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}
export const cleanEmail = (v: unknown) => { const s = typeof v === 'string' ? v.trim().toLowerCase() : ''; return s.length <= 254 && /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/.test(s) ? s : null; };

/** One of 65,536 buckets for the day. Enough to share a limit fairly, too coarse to point back to a person. */
export async function bucket(ip: string, day: string) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day}|${ip}`)));
  return ((h[0] << 8) | h[1]).toString(36);
}
/** Exact daily allowance, counted in the database. The edge rate limiter is only approximate, so it cannot do this job. */
export async function allow(db: D1Database, name: string, ip: string, most: number) {
  const day = new Date().toISOString().slice(0, 10), event = `${name}:${await bucket(ip, day)}`;
  const [row] = await db.batch<{ n: number }>([
    db.prepare('INSERT INTO daily (day, event, n) VALUES (?1, ?2, 1) ON CONFLICT (day, event) DO UPDATE SET n = n + 1 RETURNING n').bind(day, event),
    db.prepare("DELETE FROM daily WHERE day < ?1 AND event LIKE '%:%'").bind(day),
  ]);
  return (row.results[0]?.n ?? most + 1) <= most;
}

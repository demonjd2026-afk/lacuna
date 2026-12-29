import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { body, json } from '../../server/http';
export const prerender = false;
const EVENTS = new Set(['check']);

/** Adds one to a daily total. No visitor details are kept. */
export const POST: APIRoute = async ({ request }) => {
  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  if (!(await env.LIMIT.limit({ key: `count:${ip}` })).success) return json(429, {});
  const event = String((await body(request))?.event ?? '');
  if (!EVENTS.has(event)) return json(400, {});
  await env.DB.prepare("INSERT INTO daily (day, event, n) VALUES (date('now'), ?1, 1) ON CONFLICT (day, event) DO UPDATE SET n = n + 1").bind(event).run();
  return json(200, {});
};

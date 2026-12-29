import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { allow, body, cleanEmail, json } from '../../server/http';
import issuers from '../../data/issuers.json';
export const prerender = false;
const known = new Set(issuers.map((i) => i.id));

export const POST: APIRoute = async ({ request }) => {
  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  if (!(await env.LIMIT.limit({ key: `watch:${ip}` })).success) return json(429, { message: 'Too many tries. Wait a minute, then try again.' });
  const b = await body(request);
  if (!b) return json(400, { message: 'That did not go through. Reload the page and try again.' });
  if (b.website) return json(200, { message: 'You are on the list.' });
  const email = cleanEmail(b.email), issuer = String(b.issuer ?? '');
  if (!email) return json(400, { message: 'Enter an email address like you@example.com.' });
  if (!known.has(issuer)) return json(400, { message: 'Choose an issuer from the scoreboard first.' });
  if (!(await allow(env.DB, 'watch', ip, 12))) return json(429, { message: 'That is a lot of sign-ups for one day. Try again tomorrow.' });
  await env.DB.prepare('INSERT INTO watchers (email, issuer) VALUES (?1, ?2) ON CONFLICT DO NOTHING').bind(email, issuer).run();
  return json(200, { message: 'You are on the list.' });
};

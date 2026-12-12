/* POST /api/contact: check the message, block spam, save it, email it. */
import { getStore } from '@netlify/blobs';

const LIMITS = { name: 100, email: 200, message: 5000 };
const MAX_BODY = 20_000;

const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

const sameSite = (request) => {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
};

export const handle = async (request, { saveMessage, sendEmail }) => {
  if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' });
  if (!sameSite(request)) return reply(403, { ok: false, error: 'origin' });
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415, { ok: false, error: 'type' });

  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(413, { ok: false, error: 'size' });

  let input;
  try { input = JSON.parse(raw); } catch { return reply(400, { ok: false, error: 'json' }); }

  /* a hidden field people never see: only bots fill it in, so pretend it worked */
  if (input?.company) return reply(200, { ok: true });

  const entry = {};
  for (const [field, limit] of Object.entries(LIMITS)) {
    const value = typeof input?.[field] === 'string' ? input[field].trim() : '';
    if (!value || value.length > limit) return reply(400, { ok: false, error: field });
    entry[field] = value;
  }
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(entry.email)) return reply(400, { ok: false, error: 'email' });
  entry.name = entry.name.replace(/\s+/g, ' ');
  entry.receivedAt = new Date().toISOString();

  /* either one is enough for the message not to be lost */
  const results = await Promise.allSettled([saveMessage(entry), sendEmail(entry)]);
  results.filter((r) => r.status === 'rejected').forEach((r) => console.error('contact:', r.reason?.message));
  const [saved, sent] = results.map((r) => r.status === 'fulfilled' && r.value !== false);
  return saved || sent ? reply(200, { ok: true }) : reply(502, { ok: false, error: 'delivery' });
};

const saveMessage = (entry) => getStore('contact-messages').setJSON(`${entry.receivedAt}-${crypto.randomUUID().slice(0, 8)}`, entry);

/* returns false while no email key is set up, so messages are only saved */
export const sendEmail = async (entry, env = process.env, send = fetch) => {
  if (!env.RESEND_API_KEY) return false;
  const response = await send('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>',
      to: [env.CONTACT_TO || 'khadijaceo90@gmail.com'],
      reply_to: entry.email,
      subject: `Portfolio message from ${entry.name}`,
      text: `${entry.message}\n\nFrom: ${entry.name} <${entry.email}>\nSent: ${entry.receivedAt}`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`email service answered ${response.status}`);
  return true;
};

export default (request) => handle(request, { saveMessage, sendEmail: (entry) => sendEmail(entry) });

export const config = {
  path: '/api/contact',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

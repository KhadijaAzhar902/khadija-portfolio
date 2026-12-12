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
  if (input?.hp_check) {
    console.warn('contact: hidden spam field was filled, message dropped');
    return reply(200, { ok: true });
  }

  const entry = {};
  for (const [field, limit] of Object.entries(LIMITS)) {
    const value = typeof input?.[field] === 'string' ? input[field].trim() : '';
    if (!value || value.length > limit) return reply(400, { ok: false, error: field });
    entry[field] = value;
  }
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(entry.email)) return reply(400, { ok: false, error: 'email' });
  entry.name = entry.name.replace(/\s+/g, ' ');
  entry.receivedAt = new Date().toISOString();

  /* keep a copy first, but only report success once the email service has accepted the message */
  try {
    await saveMessage(entry);
  } catch (error) {
    console.error('contact: could not save the message:', error?.message);
  }
  try {
    const id = await sendEmail(entry);
    console.log(`contact: email accepted, id ${id}`);
    return reply(200, { ok: true, id });
  } catch (error) {
    console.error('contact: email not sent:', error?.message);
    return reply(502, { ok: false, error: error?.code || 'delivery' });
  }
};

const saveMessage = (entry) => getStore('contact-messages').setJSON(`${entry.receivedAt}-${crypto.randomUUID().slice(0, 8)}`, entry);

const problem = (code, message) => Object.assign(new Error(message), { code });

/* resolves to Resend's message id, and throws for every other outcome */
export const sendEmail = async (entry, env = process.env, send = fetch) => {
  /* the variable is named "resend" on Netlify */
  const key = (env.RESEND_API_KEY || env.resend)?.trim();
  if (!key) {
    /* names only, never values: helps spot a misspelled variable */
    const similar = Object.keys(env).filter((name) => /resend/i.test(name));
    throw problem('not-configured', `RESEND_API_KEY is not available to the function (similar names: ${similar.join(', ') || 'none'})`);
  }
  const response = await send('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM?.trim() || 'Portfolio <onboarding@resend.dev>',
      to: [env.CONTACT_TO?.trim() || 'khadijaceo90@gmail.com'],
      reply_to: entry.email,
      subject: `Portfolio message from ${entry.name}`,
      text: `${entry.message}\n\nFrom: ${entry.name} <${entry.email}>\nSent: ${entry.receivedAt}`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw problem(`resend-${response.status}`, `Resend answered ${response.status} ${result.name || ''}: ${result.message || 'no details'}`);
  if (!result.id) throw problem('resend-no-id', `Resend answered ${response.status} without a message id`);
  return result.id;
};

export default (request) => handle(request, { saveMessage, sendEmail: (entry) => sendEmail(entry) });

export const config = {
  path: '/api/contact',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

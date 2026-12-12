import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, sendEmail } from '../netlify/functions/contact.mjs';

const good = { name: 'Sam', email: 'sam@example.com', message: 'Hello' };
const post = (body, headers = {}) => new Request('https://site.test/api/contact', {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: 'https://site.test', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});
const deps = (over = {}) => {
  const saved = [];
  return { saved, saveMessage: async (e) => { saved.push(e); }, sendEmail: async () => 'id-1', ...over };
};
const fail = async () => { throw new Error('down'); };

test('saves a valid message', async () => {
  const d = deps();
  assert.equal((await handle(post(good), d)).status, 200);
  assert.equal(d.saved[0].email, good.email);
});

test('rejects bad requests without saving', async () => {
  const cases = [
    [post({ ...good, name: '  ' }), 400], [post({ ...good, email: 'nope' }), 400],
    [post({ ...good, message: 'x'.repeat(5001) }), 400], [post('{oops'), 400], [post('null'), 400],
    [post('x'.repeat(20001)), 413], [post(good, { origin: 'https://evil.test' }), 403],
    [post(good, { 'content-type': 'text/plain' }), 415], [new Request('https://site.test/api/contact'), 405],
  ];
  for (const [request, status] of cases) {
    const d = deps();
    assert.equal((await handle(request, d)).status, status);
    assert.equal(d.saved.length, 0);
  }
});

test('silently drops bots that fill the hidden field', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const d = deps();
  assert.equal((await handle(post({ ...good, hp_check: 'spam' }), d)).status, 200);
  assert.equal(d.saved.length, 0);
});

test('a company field filled by autofill does not drop the message', async (t) => {
  t.mock.method(console, 'log', () => {});
  const d = deps();
  assert.deepEqual(await (await handle(post({ ...good, company: 'Acme' }), d)).json(), { ok: true, id: 'id-1' });
  assert.equal(d.saved.length, 1);
});

test('reports success only when the email is accepted', async (t) => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(console, 'log', () => {});
  assert.equal((await handle(post(good), deps({ saveMessage: fail }))).status, 200);
  const d = deps({ sendEmail: (entry) => sendEmail(entry, {}) });
  const response = await handle(post(good), d);
  assert.equal(response.status, 502);
  assert.equal((await response.json()).error, 'not-configured');
  assert.equal(d.saved.length, 1);
});

test('returns the Resend id and rejects every other answer without leaking the key', async () => {
  const entry = { ...good, receivedAt: 'now' };
  const answer = (ok, status, body) => async () => ({ ok, status, json: async () => body });
  let request;
  assert.equal(await sendEmail(entry, { RESEND_API_KEY: ' re_secret\n' }, async (url, options) => { request = options; return { ok: true, status: 200, json: async () => ({ id: 'abc' }) }; }), 'abc');
  assert.equal(request.headers.Authorization, 'Bearer re_secret');
  assert.equal(JSON.parse(request.body).reply_to, good.email);
  await assert.rejects(sendEmail(entry, { RESEND_API_KEY: 're_secret' }, answer(false, 401, { name: 'validation_error' })), (e) => e.code === 'resend-401' && !e.message.includes('re_secret'));
  await assert.rejects(sendEmail(entry, { RESEND_API_KEY: 're_secret' }, answer(true, 200, {})), { code: 'resend-no-id' });
});

test('also accepts the key from the variable named resend', async () => {
  const send = async (url, options) => ({ ok: true, status: 200, json: async () => ({ id: options.headers.Authorization }) });
  const entry = { ...good, receivedAt: 'now' };
  assert.equal(await sendEmail(entry, { resend: 're_b' }, send), 'Bearer re_b');
  assert.equal(await sendEmail(entry, { RESEND_API_KEY: 're_a', resend: 're_b' }, send), 'Bearer re_a');
});

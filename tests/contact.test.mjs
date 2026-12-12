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
  return { saved, saveMessage: async (e) => { saved.push(e); }, sendEmail: async () => true, ...over };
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

test('silently drops bots that fill the hidden field', async () => {
  const d = deps();
  assert.equal((await handle(post({ ...good, company: 'spam' }), d)).status, 200);
  assert.equal(d.saved.length, 0);
});

test('succeeds if either saving or email works, fails if neither does', async (t) => {
  t.mock.method(console, 'error', () => {});
  assert.equal((await handle(post(good), deps({ sendEmail: fail }))).status, 200);
  assert.equal((await handle(post(good), deps({ saveMessage: fail }))).status, 200);
  assert.equal((await handle(post(good), deps({ saveMessage: fail, sendEmail: fail }))).status, 502);
  assert.equal((await handle(post(good), deps({ saveMessage: fail, sendEmail: async () => false }))).status, 502);
});

test('email is skipped without a key and reports service errors', async () => {
  const entry = { ...good, receivedAt: 'now' };
  assert.equal(await sendEmail(entry, {}), false);
  let sent;
  assert.equal(await sendEmail(entry, { RESEND_API_KEY: 'k' }, async (url, options) => { sent = JSON.parse(options.body); return { ok: true }; }), true);
  assert.equal(sent.reply_to, good.email);
  await assert.rejects(sendEmail(entry, { RESEND_API_KEY: 'k' }, async () => ({ ok: false, status: 401 })));
});

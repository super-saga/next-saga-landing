import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { isValidEmail, isValidPhone } from '../src/lib/contact.ts';
import { deliverLead } from '../src/lib/leads.ts';

const lead = { nama: 'Budi', whatsapp: '081200000000', email: 'budi@example.com', sumber: 'Waitlist landing' };
const config = {
  slackWebhookUrl: 'https://hooks.slack.com/services/test',
  sheetWebhookUrl: 'https://script.google.com/macros/s/test/exec',
  sheetWebhookToken: 'secret',
};
const realFetch = globalThis.fetch;
const realError = console.error;
let calls;

function mockFetch({ slack = 200, sheet = { ok: true } }) {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return url.includes('slack') ? new Response('ok', { status: slack }) : Response.json(sheet);
  };
}

beforeEach(() => {
  calls = [];
  console.error = () => {};
});
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});

test('phone and email rules', () => {
  for (const ok of ['081200000000', '+62 812-0000-0000', '(021) 555 1234']) assert.ok(isValidPhone(ok), ok);
  for (const bad of ['', '-------', '0812', '08123456789012345', '0812abc00000']) assert.ok(!isValidPhone(bad), bad);
  assert.ok(isValidEmail('budi@example.com'));
  for (const bad of ['', '-', 'budi', 'budi@example', 'bu di@example.com']) assert.ok(!isValidEmail(bad), bad);
});

test('lead goes to Slack and the sheet', async () => {
  mockFetch({});
  assert.equal(await deliverLead(lead, { text: 'hi' }, config), 'delivered');
  assert.equal(calls.length, 2);
  const sheetCall = calls.find((call) => call.url.includes('script.google.com'));
  assert.equal(sheetCall.body.token, 'secret');
  assert.equal(sheetCall.body.lead.whatsapp, lead.whatsapp);
  assert.equal(sheetCall.body.lead.email, lead.email);
  assert.ok(!Number.isNaN(Date.parse(sheetCall.body.lead.waktu)));
});

test('one failing destination does not lose the lead', async () => {
  mockFetch({ slack: 500 });
  assert.equal(await deliverLead(lead, {}, config), 'delivered');
  mockFetch({ sheet: { ok: false, error: 'unauthorized' } });
  assert.equal(await deliverLead(lead, {}, config), 'delivered');
});

test('reports failure when every destination fails, and when none is set', async () => {
  mockFetch({ slack: 500, sheet: { ok: false } });
  assert.equal(await deliverLead(lead, {}, config), 'failed');
  assert.equal(await deliverLead(lead, {}, {}), 'not-configured');
});

test('never sends lead data to an unexpected host', async () => {
  mockFetch({});
  const outcome = await deliverLead(lead, {}, {
    slackWebhookUrl: 'https://example.com/a',
    sheetWebhookUrl: 'https://example.com/b',
    sheetWebhookToken: 'secret',
  });
  assert.equal(outcome, 'failed');
  assert.equal(calls.length, 0);
});

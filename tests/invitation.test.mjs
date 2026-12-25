import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { afterEach, test } from 'node:test';
import { appUrl, lookupInvitation, normalizeCode, playStoreUrl } from '../src/lib/invitation.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('only plausible codes reach the server', () => {
  assert.equal(normalizeCode(' k7mq2xpa '), 'K7MQ2XPA');
  for (const bad of [undefined, '', 'abc', '../v1/me', 'K7MQ2XPA?x=1', '<script>', 'A'.repeat(33)]) {
    assert.equal(normalizeCode(bad), null, String(bad));
  }
});

test('the code survives the Play install as the referrer', () => {
  const url = new URL(playStoreUrl('K7MQ2XPA'));
  assert.equal(url.searchParams.get('id'), 'co.id.saga.sahabat_warga');
  assert.equal(new URLSearchParams(url.searchParams.get('referrer')).get('invite'), 'K7MQ2XPA');
  assert.equal(appUrl('K7MQ2XPA'), 'sahabatwarga://gabung/K7MQ2XPA');
});

test('a valid code names the community and nothing personal', async () => {
  let asked;
  globalThis.fetch = async (url) => {
    asked = url;
    return Response.json({ data: { organization_name: ' RT 09 Anggrek ', location: 'Bekasi', requires_approval: true, admin_name: 'Budi' }, meta: {}, error: null });
  };
  assert.deepEqual(await lookupInvitation('K7MQ2XPA'), {
    state: 'valid',
    community: { name: 'RT 09 Anggrek', location: 'Bekasi', needsApproval: true },
  });
  assert.equal(asked, 'https://api.saga.co.id/v1/invitations/K7MQ2XPA');
});

test('an ended code differs from a server that does not answer', async () => {
  globalThis.fetch = async () => new Response('{}', { status: 404 });
  assert.equal((await lookupInvitation('K7MQ2XPA')).state, 'gone');
  globalThis.fetch = async () => new Response('oops', { status: 502 });
  assert.equal((await lookupInvitation('K7MQ2XPA')).state, 'unknown');
  globalThis.fetch = async () => new Response('not json');
  assert.equal((await lookupInvitation('K7MQ2XPA')).state, 'unknown');
  globalThis.fetch = async () => {
    throw new TypeError('network');
  };
  assert.equal((await lookupInvitation('K7MQ2XPA')).state, 'unknown');
});

test('assetlinks.json lets the Android app open invitation links', async () => {
  const [link] = JSON.parse(await readFile(new URL('../public/.well-known/assetlinks.json', import.meta.url), 'utf8'));
  assert.deepEqual(link.relation, ['delegate_permission/common.handle_all_urls']);
  assert.equal(link.target.package_name, 'co.id.saga.sahabat_warga');
  for (const print of link.target.sha256_cert_fingerprints) assert.match(print, /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
});

// /api/sobi/session — collects the lead identity that gates the Sobi chat.
// On success: forwards the lead to Slack and the leads sheet (same as waitlist) and returns a signed
// session token the client must send on every /api/sobi/chat request.
import type { APIRoute } from 'astro';
import { isValidEmail, isValidPhone } from '../../../lib/contact';
import { deliverLead } from '../../../lib/leads';
import { signSession, sessionConfigured } from '../../../lib/sobi-session';

export const prerender = false;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[*_~`]/g, '');
}

function randomId(): string {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export const POST: APIRoute = async ({ request }) => {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json({ ok: false, error: 'Format tidak valid.' }, 400);
  }

  const raw = await request.text();
  if (raw.length > 4096) return json({ ok: false, error: 'Permintaan terlalu besar.' }, 413);

  let body: { nama?: unknown; whatsapp?: unknown; email?: unknown; peran?: unknown; website?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'Format tidak valid.' }, 400);
  }

  // Honeypot: accept silently so bots think they succeeded, but issue nothing usable.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return json({ ok: false, error: 'Gagal memverifikasi.' }, 400);
  }

  const nama = (typeof body.nama === 'string' ? body.nama : '').trim().slice(0, 80);
  const whatsapp = (typeof body.whatsapp === 'string' ? body.whatsapp : '').trim().slice(0, 25);
  const email = (typeof body.email === 'string' ? body.email : '').trim();
  const peran = body.peran === 'Pengurus' || body.peran === 'Warga' ? body.peran : undefined;

  if (nama.length < 2) return json({ ok: false, error: 'Nama wajib diisi.' }, 400);
  if (!isValidPhone(whatsapp)) return json({ ok: false, error: 'Nomor WhatsApp tidak valid.' }, 400);
  if (!isValidEmail(email)) return json({ ok: false, error: 'Email wajib diisi dengan format yang benar.' }, 400);

  // Best-effort: a delivery failure is logged and never blocks the chat token.
  await deliverLead(
    { nama, whatsapp, email, peran, sumber: 'Tanya Sobi' },
    {
      text: `*Lead Tanya Sobi*\n• Nama: ${esc(nama)}\n• WhatsApp: ${esc(whatsapp)}\n• Email: ${esc(email)}${peran ? `\n• Peran: ${esc(peran)}` : ''}`,
    },
    {
      slackWebhookUrl: import.meta.env.SLACK_WEBHOOK_URL,
      sheetWebhookUrl: import.meta.env.LEADS_SHEET_WEBHOOK_URL,
      sheetWebhookToken: import.meta.env.LEADS_SHEET_WEBHOOK_TOKEN,
    },
  );

  // Lead captured. Issue a chat token only when signing is configured; while the
  // AI is off (lead-hook phase) the client just needs ok=true, no token.
  const token = sessionConfigured ? await signSession({ id: randomId(), nama }) : null;
  return json({ ok: true, token, nama });
};

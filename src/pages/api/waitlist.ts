export const prerender = false;

import type { APIRoute } from 'astro';
import { isValidEmail, isValidPhone } from '../../lib/contact';
import { deliverLead, type Lead } from '../../lib/leads';

const VALID_PERAN = ['Pengurus', 'Warga'] as const;
type Peran = (typeof VALID_PERAN)[number];

function isValidPeran(value: unknown): value is Peran {
  return VALID_PERAN.includes(value as Peran);
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Escape Slack mrkdwn / Block Kit text fields.
 * Required escapes per Slack docs: & < >
 * Also strips/neutralizes formatting characters that could alter message rendering.
 */
function escapeSlack(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/[*_~`]/g, '');
}

export const POST: APIRoute = async ({ request }) => {
  // Reject non-JSON content types.
  const ct = request.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) {
    return json({ ok: false, error: 'Content-Type must be application/json' }, 400);
  }

  // Cap body size at 8 KB.
  const raw = await request.text();
  if (raw.length > 8192) {
    return json({ ok: false, error: 'Request body too large' }, 400);
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'Invalid JSON' }, 400);
  }

  const { nama, whatsapp, peran, email, komunitas, website } = body as {
    nama?: string;
    whatsapp?: string;
    peran?: string;
    email?: string;
    komunitas?: string;
    website?: string; // honeypot
  };

  // Honeypot: bots fill this field, humans leave it empty.
  if (website) {
    return json({ ok: true });
  }

  // Server-side validation.
  if (!nama || String(nama).trim() === '') {
    return json({ ok: false, error: 'Nama wajib diisi' }, 400);
  }
  if (!whatsapp || String(whatsapp).trim() === '') {
    return json({ ok: false, error: 'WhatsApp wajib diisi' }, 400);
  }
  if (!isValidPhone(String(whatsapp).trim())) {
    return json({ ok: false, error: 'Nomor WhatsApp tidak valid' }, 400);
  }
  if (!email || String(email).trim() === '') {
    return json({ ok: false, error: 'Email wajib diisi' }, 400);
  }
  if (!isValidEmail(String(email).trim())) {
    return json({ ok: false, error: 'Format email tidak valid' }, 400);
  }
  if (!isValidPeran(peran)) {
    return json({ ok: false, error: 'Peran tidak valid' }, 400);
  }

  const lead: Lead = {
    nama: String(nama).trim(),
    whatsapp: String(whatsapp).trim(),
    email: String(email).trim(),
    peran,
    komunitas: komunitas ? String(komunitas).trim() : undefined,
    sumber: 'Waitlist landing',
  };

  const ts = new Date().toISOString();
  // C2: Escape all free-text user fields before interpolating into mrkdwn.
  const namaEsc = escapeSlack(lead.nama);
  const whatsappEsc = escapeSlack(lead.whatsapp);
  const emailEsc = escapeSlack(lead.email);
  const komunitasDisplay = lead.komunitas ? escapeSlack(lead.komunitas) : '-';

  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: 'Daftar Tunggu Baru: Sahabat Warga',
        emoji: false,
      },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Nama*\n${namaEsc}` },
        { type: 'mrkdwn', text: `*WhatsApp*\n${whatsappEsc}` },
        { type: 'mrkdwn', text: `*Peran*\n${peran}` },
        { type: 'mrkdwn', text: `*Email*\n${emailEsc}` },
        { type: 'mrkdwn', text: `*Nama Komunitas*\n${komunitasDisplay}` },
      ],
    },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `Source: Sahabat Warga Landing - Waitlist | ${ts}`,
        },
      ],
    },
  ];

  const outcome = await deliverLead(lead, { blocks }, {
    slackWebhookUrl: import.meta.env.SLACK_WEBHOOK_URL,
    sheetWebhookUrl: import.meta.env.LEADS_SHEET_WEBHOOK_URL,
    sheetWebhookToken: import.meta.env.LEADS_SHEET_WEBHOOK_TOKEN,
  });
  if (outcome === 'failed') {
    return json({ ok: false, error: 'Gagal mengirim data, silakan coba lagi' }, 502);
  }
  if (outcome === 'not-configured') {
    console.warn('[waitlist] no lead destination configured, lead was not stored');
    return json({ ok: true, note: 'no lead destination configured' });
  }

  return json({ ok: true });
};

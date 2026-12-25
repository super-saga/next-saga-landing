// Delivers a landing page lead to every configured destination (Slack, Google Sheet).

export interface Lead {
  nama: string;
  whatsapp: string;
  email: string;
  peran?: string;
  komunitas?: string;
  sumber: 'Waitlist landing' | 'Tanya Sobi';
}

export interface LeadConfig {
  slackWebhookUrl?: string;
  sheetWebhookUrl?: string;
  sheetWebhookToken?: string;
}

const TIMEOUT_MS = 8000;

async function sendToSlack(url: string, message: unknown): Promise<void> {
  if (!url.startsWith('https://hooks.slack.com/')) {
    throw new Error('SLACK_WEBHOOK_URL does not point to hooks.slack.com');
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Slack returned ${res.status}`);
}

async function sendToSheet(url: string, token: string | undefined, lead: Lead): Promise<void> {
  if (!url.startsWith('https://script.google.com/')) {
    throw new Error('LEADS_SHEET_WEBHOOK_URL does not point to script.google.com');
  }
  if (!token) throw new Error('LEADS_SHEET_WEBHOOK_TOKEN is not set');

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, lead: { ...lead, waktu: new Date().toISOString() } }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // Apps Script answers 200 even when the script rejects the request, so the
  // JSON body is what tells whether the row was written.
  const result = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!res.ok || !result?.ok) {
    throw new Error(`Google Sheet rejected the lead: ${result?.error ?? res.status}`);
  }
}

/**
 * Sends the lead everywhere at once. One failing destination is logged and does
 * not lose the lead: only when all of them fail does this return 'failed'.
 */
export async function deliverLead(
  lead: Lead,
  slackMessage: unknown,
  config: LeadConfig,
): Promise<'delivered' | 'failed' | 'not-configured'> {
  const deliveries: Promise<void>[] = [];
  if (config.slackWebhookUrl) deliveries.push(sendToSlack(config.slackWebhookUrl, slackMessage));
  if (config.sheetWebhookUrl) {
    deliveries.push(sendToSheet(config.sheetWebhookUrl, config.sheetWebhookToken, lead));
  }
  if (deliveries.length === 0) return 'not-configured';

  const results = await Promise.allSettled(deliveries);
  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('[leads]', result.reason instanceof Error ? result.reason.message : 'delivery failed');
    }
  }
  return results.some((result) => result.status === 'fulfilled') ? 'delivered' : 'failed';
}

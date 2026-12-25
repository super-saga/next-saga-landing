// Community invitations shared from the app: saga.co.id/gabung/{code}.

const API = 'https://api.saga.co.id';
const PACKAGE = 'co.id.saga.sahabat_warga';
const CODE = /^[A-Z0-9]{6,32}$/;

export interface Community {
  name: string;
  location: string;
  needsApproval: boolean;
}

/** `gone`: the code is unknown, expired or replaced. `unknown`: the server did not answer. */
export type Invitation =
  | { state: 'valid'; community: Community }
  | { state: 'gone' }
  | { state: 'unknown' };

export function normalizeCode(raw: string | undefined): string | null {
  const code = (raw ?? '').trim().toUpperCase();
  return CODE.test(code) ? code : null;
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export async function lookupInvitation(code: string): Promise<Invitation> {
  try {
    const res = await fetch(`${API}/v1/invitations/${code}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 404) return { state: 'gone' };
    if (!res.ok) return { state: 'unknown' };
    const body = (await res.json())?.data;
    const name = text(body?.organization_name);
    if (!name) return { state: 'unknown' };
    return {
      state: 'valid',
      community: { name, location: text(body?.location), needsApproval: body?.requires_approval === true },
    };
  } catch {
    return { state: 'unknown' };
  }
}

/** Google Play hands `referrer` to the app on its first start, so the code survives the install. */
export function playStoreUrl(code: string): string {
  return `https://play.google.com/store/apps/details?id=${PACKAGE}&referrer=${encodeURIComponent(`invite=${code}`)}`;
}

/** Opens the invitation in an installed app. */
export function appUrl(code: string): string {
  return `sahabatwarga://gabung/${code}`;
}

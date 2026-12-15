// Ghost Content API client for the Sahabat Warga blog (https://saga.co.id/blog).
// Credentials come from server-side env. In dev we fall back to Ghost's public
// demo so the blog is browsable without secrets. In PRODUCTION we never fall back
// to demo content: if GHOST_CONTENT_API_KEY is missing, the blog renders empty
// (and logs a warning) rather than showing someone else's posts.
import GhostContentAPI, { type PostOrPage, type Params } from '@tryghost/content-api';

const envUrl = import.meta.env.GHOST_API_URL;
const envKey = import.meta.env.GHOST_CONTENT_API_KEY;

// Demo fallback is dev-only.
const DEMO_URL = 'https://demo.ghost.io';
const DEMO_KEY = '22444f78447824223cefc48062';

const url = envUrl || (import.meta.env.DEV ? DEMO_URL : '');
const key = envKey || (import.meta.env.DEV ? DEMO_KEY : '');

const configured = Boolean(url && key);

if (!configured) {
  console.warn(
    '[ghost] GHOST_API_URL / GHOST_CONTENT_API_KEY not set. Blog will render empty. ' +
      'Set them in the environment to load real posts.',
  );
}

export const ghost = configured
  ? new GhostContentAPI({ url, key, version: 'v5.0' })
  : null;

export type GhostPost = PostOrPage;

// Ghost caps every Content API browse at 100 items, even with limit: 'all'
// (Ghost 6). browseAll walks the pages so lists, tag archives and the sitemap
// see every published post, not just the newest 100.
const GHOST_MAX_PAGE = 100;

type Browsable<T> = {
  browse: (options?: Params) => Promise<T[] & { meta?: { pagination?: { next?: number | null } } }>;
};

async function browseAll<T>(resource: Browsable<T>, options: Params): Promise<T[]> {
  const items: T[] = [];
  let page: number | null | undefined = 1;
  while (page) {
    const batch = await resource.browse({ ...options, limit: GHOST_MAX_PAGE, page } as Params);
    items.push(...batch);
    page = batch.meta?.pagination?.next;
  }
  return items;
}

// ── URL helpers: mirror Ghost's public pattern (trailing slash) so existing
// indexed URLs keep resolving and canonicals match. ──────────────────────────
export const postUrl = (slug?: string) => `/blog/${slug ?? ''}/`;
export const tagUrl = (slug?: string) => `/blog/tag/${slug ?? ''}/`;
export const pageUrl = (n: number) => (n <= 1 ? '/blog/' : `/blog/page/${n}/`);
export const BLOG_PAGE_SIZE = 12;

/** Latest posts for the landing teaser / blog index. */
export async function getPosts(limit: number | 'all' = 'all'): Promise<GhostPost[]> {
  if (!ghost) return [];
  try {
    const options = { include: ['tags', 'authors'] } as Params;
    if (limit === 'all' || limit > GHOST_MAX_PAGE) {
      const all = await browseAll<GhostPost>(ghost.posts as unknown as Browsable<GhostPost>, options);
      return limit === 'all' ? all : all.slice(0, limit);
    }
    return await ghost.posts.browse({ ...options, limit } as Params);
  } catch (error) {
    console.error('Ghost API Error (getPosts):', error);
    return [];
  }
}

/** Posts filtered by tag slug, for /blog/tag/[slug]/. */
export async function getPostsByTag(tagSlug: string): Promise<GhostPost[]> {
  if (!ghost) return [];
  try {
    return await browseAll<GhostPost>(ghost.posts as unknown as Browsable<GhostPost>, {
      include: ['tags', 'authors'],
      filter: `tag:${tagSlug}`,
    } as Params);
  } catch (error) {
    console.error('Ghost API Error (getPostsByTag):', error);
    return [];
  }
}

/** A single tag by slug (for tag archive headers). */
export async function getTag(tagSlug: string) {
  if (!ghost) return null;
  try {
    return await ghost.tags.read({ slug: tagSlug });
  } catch (error) {
    console.error('Ghost API Error (getTag):', error);
    return null;
  }
}

/** All public tags that have at least one post (for sitemap). */
export async function getTags() {
  if (!ghost) return [];
  try {
    return await browseAll(ghost.tags as unknown as Browsable<Awaited<ReturnType<typeof ghost.tags.read>>>, { filter: 'visibility:public' } as Params);
  } catch (error) {
    console.error('Ghost API Error (getTags):', error);
    return [];
  }
}

/** A single post by slug for /blog/[slug]. */
export async function getSinglePost(slug: string): Promise<GhostPost | null> {
  if (!ghost) return null;
  try {
    return await ghost.posts.read({ slug }, { include: ['tags', 'authors'] } as Params);
  } catch (error) {
    console.error('Ghost API Error (getSinglePost):', error);
    return null;
  }
}

/** Format an ISO date as Indonesian long date, e.g. "12 Oktober 2026". */
export function formatTanggal(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

/** Rough reading-time label in Bahasa, from reading_time or word count fallback. */
export function readingTime(post: GhostPost): string {
  const mins = (post as GhostPost & { reading_time?: number }).reading_time;
  if (mins && mins > 0) return `${mins} menit baca`;
  return '';
}

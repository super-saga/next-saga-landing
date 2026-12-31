// Blog covers are uploaded at full size (often 5 to 6 MB). Ghost serves resized
// WebP copies when a size segment follows /content/images/, so ask for those.
const GHOST_IMAGE = /^(.*\/content\/images\/)(?!size\/)(.+\.(?:png|jpe?g|webp))$/i;

/** Resized WebP copy of a Ghost image. Any other URL is returned unchanged. */
export function coverUrl(url: string, width: 600 | 1200): string {
  const match = GHOST_IMAGE.exec(url);
  return match ? `${match[1]}size/w${width}/format/webp/${match[2]}` : url;
}

/** src / srcset / sizes for a cover <img>. `sizes` is its rendered width. */
export function coverAttrs(url: string, sizes: string) {
  const small = coverUrl(url, 600);
  if (small === url) return { src: url };
  return { src: small, srcset: `${small} 600w, ${coverUrl(url, 1200)} 1200w`, sizes };
}

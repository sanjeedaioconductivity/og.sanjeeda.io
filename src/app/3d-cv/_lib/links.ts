/**
 * A candidate's extra links (GitHub, websites, portfolios) on the basic profile.
 *
 * They are stored in the profile's existing "portfolio" text, one link per line as
 * "Type|address", so no saved profile needs to change: an old value that is just an
 * address ("github.com/jane") still reads fine, its type guessed from the address.
 */

export const LINK_TYPES = ['GitHub', 'Website', 'Portfolio', 'Behance', 'Blog', 'Other'] as const;
export type LinkType = (typeof LINK_TYPES)[number];
export type LinkItem = { type: LinkType; url: string };

export const MAX_LINKS = 6;

/** Guess the type of a bare address. */
export function guessLinkType(url: string): LinkType {
  if (/github\.com/i.test(url)) return 'GitHub';
  if (/behance\.net/i.test(url)) return 'Behance';
  return 'Website';
}

const isType = (s: string): s is LinkType => (LINK_TYPES as readonly string[]).includes(s);

/** "GitHub|github.com/jane\nWebsite|jane.dev" (or a bare address) → a list of links. */
export function parseLinks(raw: string): LinkItem[] {
  return raw
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const bar = line.indexOf('|');
      const head = bar > 0 ? line.slice(0, bar).trim() : '';
      if (isType(head)) return { type: head, url: line.slice(bar + 1).trim() };
      return { type: guessLinkType(line), url: line };
    })
    .filter((l) => l.url);
}

/** The reverse of parseLinks. */
export function formatLinks(links: LinkItem[]): string {
  return links
    .filter((l) => l.url.trim())
    .map((l) => `${l.type}|${l.url.trim()}`)
    .join('\n');
}

/** Just the addresses, for the CV header. */
export function linkUrls(raw: string): string[] {
  return parseLinks(raw).map((l) => l.url);
}

/** Does this look like a web address? (A dot, no spaces. We do not check that it exists.) */
export function looksLikeAddress(url: string): boolean {
  const u = url.trim();
  return u.length >= 4 && !/\s/.test(u) && /\.[a-z]{2,}/i.test(u);
}

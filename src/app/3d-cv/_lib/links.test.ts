import { describe, expect, it } from 'vitest';
import { contactLines } from './cv';
import { formatLinks, guessLinkType, linkUrls, looksLikeAddress, parseLinks } from './links';

describe('links', () => {
  it('reads an old single address and guesses its type', () => {
    expect(parseLinks('github.com/jane')).toEqual([{ type: 'GitHub', url: 'github.com/jane' }]);
    expect(parseLinks('jane.dev')).toEqual([{ type: 'Website', url: 'jane.dev' }]);
    expect(guessLinkType('www.behance.net/jane')).toBe('Behance');
  });

  it('round-trips typed links, one per line', () => {
    const links = [
      { type: 'GitHub' as const, url: 'github.com/jane' },
      { type: 'Portfolio' as const, url: 'jane.design' },
    ];
    const text = formatLinks(links);
    expect(text).toBe('GitHub|github.com/jane\nPortfolio|jane.design');
    expect(parseLinks(text)).toEqual(links);
  });

  it('ignores blank lines and keeps a pipe that is not a known type', () => {
    expect(parseLinks('\n  \nWebsite|a.com\n')).toEqual([{ type: 'Website', url: 'a.com' }]);
    expect(parseLinks('weird|thing.com')).toEqual([{ type: 'Website', url: 'weird|thing.com' }]);
  });

  it('gives just the addresses for the CV header', () => {
    expect(linkUrls('GitHub|github.com/jane\nWebsite|jane.dev')).toEqual(['github.com/jane', 'jane.dev']);
    expect(linkUrls('')).toEqual([]);
  });

  it('accepts web-looking addresses only', () => {
    expect(looksLikeAddress('github.com/jane')).toBe(true);
    expect(looksLikeAddress('https://jane.dev')).toBe(true);
    expect(looksLikeAddress('jane')).toBe(false);
    expect(looksLikeAddress('my site.com')).toBe(false);
  });

  it('puts every link on the CV links line', () => {
    const urls = linkUrls('GitHub|github.com/jane\nWebsite|jane.dev');
    const { details, links } = contactLines(['jane@x.com', '0300', 'Karachi', 'linkedin.com/in/jane', ...urls]);
    expect(details).toBe('jane@x.com  |  0300  |  Karachi');
    expect(links).toContain('github.com/jane');
  });
});

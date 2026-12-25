import { describe, it, expect } from 'vitest';
import {
  formatNumber,
  stripMarkdownPreview,
  getReadableTextColor,
  parseRepoSlug,
} from '../utils/format.js';

describe('format utilities', () => {
  it('formats large numbers compactly', () => {
    expect(formatNumber(42)).toBe('42');
    expect(formatNumber(1250)).toBe('1.3k');
    expect(formatNumber(2400000)).toBe('2.4M');
    expect(formatNumber(null)).toBe('—');
  });

  it('strips markdown syntax and HTML safely for previews', () => {
    const raw = '## Bug\nSee **[docs](https://example.com)** and <script>alert(1)</script> details.';
    const preview = stripMarkdownPreview(raw, 120);
    expect(preview).toContain('docs');
    expect(preview).not.toContain('<script>');
    expect(preview).not.toContain('##');
  });

  it('returns high-contrast readable label text colors', () => {
    expect(getReadableTextColor('ffffff')).toBe('#0d1117');
    expect(getReadableTextColor('000000')).toBe('#f0f6fc');
  });

  it('parses GitHub repository slugs and URLs', () => {
    expect(parseRepoSlug('facebook/react')).toEqual({ owner: 'facebook', repo: 'react' });
    expect(parseRepoSlug('https://github.com/vercel/next.js')).toEqual({
      owner: 'vercel',
      repo: 'next.js',
    });
    expect(parseRepoSlug('invalid slug')).toBeNull();
  });
});

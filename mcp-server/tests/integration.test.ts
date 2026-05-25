import { describe, it, expect } from 'vitest';
import { loadAllDocs } from '../src/parser.js';
import { fetchRokuDoc } from '../src/fetcher.js';

const docs = loadAllDocs();

describe('parser', () => {
  it('loads more than 100 docs from both reference files', () => {
    expect(docs.length).toBeGreaterThan(100);
  });

  it('includes expected slugs', () => {
    const slugs = docs.map(d => d.slug);
    expect(slugs).toContain('video');
    expect(slugs).toContain('rourltransfer');
    expect(slugs).toContain('label');
  });

  it('assigns non-empty categories', () => {
    const missing = docs.filter(d => !d.category);
    expect(missing).toHaveLength(0);
  });

  it('includes docs from ROKU_KNOWLEDGE_REFERENCE.md', () => {
    const slugs = docs.map(d => d.slug);
    expect(slugs).toContain('coordinate-systems');
    expect(slugs).toContain('socket-based-debugger');
  });
});

describe('fetcher', () => {
  it('fetches label doc and returns non-empty markdown', async () => {
    const result = await fetchRokuDoc('label');
    expect(result).not.toMatch(/^Error:/);
    expect(result.length).toBeGreaterThan(100);
  }, 10000);

  it('returns error message for unknown slug', async () => {
    const result = await fetchRokuDoc('this-slug-does-not-exist-xyz-abc');
    expect(result).toMatch(/^Error:/);
  }, 10000);
});

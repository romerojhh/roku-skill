import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../..');

export interface DocEntry {
  slug: string;
  url: string;
  category: string;
  title: string;
}

function slugToTitle(slug: string): string {
  return slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function headingToCategory(heading: string): string {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function parseReferenceFile(filePath: string, defaultCategory: string): DocEntry[] {
  const content = readFileSync(filePath, 'utf-8');
  const entries: DocEntry[] = [];
  let currentCategory = defaultCategory;

  for (const line of content.split('\n')) {
    const h2Match = line.match(/^##\s+\[?([^\]]+)\]?/);
    if (h2Match) {
      currentCategory = headingToCategory(h2Match[1]);
      continue;
    }
    const h1Match = line.match(/^#\s+\[?([^\]]+)\]?/);
    if (h1Match) {
      currentCategory = headingToCategory(h1Match[1]);
      continue;
    }
    const urlMatch = line.match(/^\d+\.\s+(https:\/\/developer\.roku\.com\/dev\/docs\/([^\s]+))/);
    if (urlMatch) {
      const url = urlMatch[1];
      const slug = urlMatch[2];
      entries.push({ slug, url, category: currentCategory, title: slugToTitle(slug) });
    }
  }

  return entries;
}

export function loadAllDocs(): DocEntry[] {
  return [
    ...parseReferenceFile(resolve(REPO_ROOT, 'ROKU_API_REFERENCE.md'), 'api'),
    ...parseReferenceFile(resolve(REPO_ROOT, 'ROKU_KNOWLEDGE_REFERENCE.md'), 'concepts'),
  ];
}

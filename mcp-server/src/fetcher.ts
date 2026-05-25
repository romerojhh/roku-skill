import { parse } from 'node-html-parser';
import TurndownService from 'turndown';

const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });

const CONTENT_SELECTORS = ['#main-content', '.content-body', 'main', 'article'];
const REMOVE_SELECTORS = ['nav', 'header', 'footer', 'script', 'style', '.sidebar', '.navigation'];

export async function fetchRokuDoc(slug: string): Promise<string> {
  const url = `https://developer.roku.com/dev/docs/${slug}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  let html: string;
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      if (response.status === 404) {
        return `Error: Doc not found for slug "${slug}". Use list_roku_docs to browse available docs.`;
      }
      return `Error: HTTP ${response.status} fetching ${url}`;
    }
    html = await response.text();
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      return `Error: Timeout fetching "${slug}" (5s limit exceeded)`;
    }
    return `Error: ${(err as Error).message}`;
  } finally {
    clearTimeout(timeout);
  }

  try {
    const root = parse(html);
    for (const sel of REMOVE_SELECTORS) {
      root.querySelectorAll(sel).forEach(el => el.remove());
    }
    let contentEl = null;
    for (const sel of CONTENT_SELECTORS) {
      contentEl = root.querySelector(sel);
      if (contentEl) break;
    }
    const contentHtml = (contentEl ?? root.querySelector('body') ?? root).innerHTML;
    return turndown.turndown(contentHtml);
  } catch {
    return turndown.turndown(html);
  }
}

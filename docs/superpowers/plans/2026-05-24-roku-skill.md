# Roku Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Claude Code skill + local MCP server that fetches Roku API docs on-demand so Claude can write correct BrightScript/SceneGraph code.

**Architecture:** A TypeScript MCP server runs as a local stdio subprocess. It parses `ROKU_API_REFERENCE.md` and `ROKU_KNOWLEDGE_REFERENCE.md` to build a doc index, then exposes three tools: `list_roku_docs`, `search_roku_docs`, and `fetch_roku_doc`. A `skill.md` file tells Claude when and how to use these tools.

**Tech Stack:** Node.js 18+, TypeScript, `@modelcontextprotocol/sdk`, `node-html-parser`, `turndown`, `tsx` (runtime), `vitest` (tests)

---

## File Map

| File | Responsibility |
|------|---------------|
| `mcp-server/package.json` | Dependencies + scripts |
| `mcp-server/tsconfig.json` | TypeScript config |
| `mcp-server/src/parser.ts` | Parse reference .md files → `DocEntry[]` |
| `mcp-server/src/fetcher.ts` | Fetch a Roku doc page → clean markdown |
| `mcp-server/src/index.ts` | MCP server: register + dispatch tools |
| `mcp-server/tests/integration.test.ts` | Integration tests for parser + fetcher |
| `skill.md` | Claude Code skill: trigger + workflow |
| `README.md` | Setup instructions for GitHub users |

---

## Task 1: Git init + scaffold directories

**Files:**
- Create: `mcp-server/src/` (directory)
- Create: `mcp-server/tests/` (directory)

- [ ] **Step 1: Initialize git repo**

```bash
cd /home/romero/CodingProjects/roku-skill
git init
```

Expected output: `Initialized empty Git repository in .../roku-skill/.git/`

- [ ] **Step 2: Create directory structure**

```bash
mkdir -p mcp-server/src mcp-server/tests
```

- [ ] **Step 3: Create .gitignore**

```bash
cat > .gitignore << 'EOF'
node_modules/
dist/
*.js.map
EOF
```

- [ ] **Step 4: Verify structure**

```bash
find . -not -path './.git/*' -not -path './node_modules/*' | sort
```

Expected output includes `mcp-server/src/` and `mcp-server/tests/`.

- [ ] **Step 5: Initial commit**

```bash
git add .gitignore ROKU_API_REFERENCE.md ROKU_KNOWLEDGE_REFERENCE.md docs/
git commit -m "chore: init repo with reference files and design docs"
```

---

## Task 2: MCP server package setup

**Files:**
- Create: `mcp-server/package.json`
- Create: `mcp-server/tsconfig.json`

- [ ] **Step 1: Create package.json**

```bash
cat > mcp-server/package.json << 'EOF'
{
  "name": "roku-docs-mcp",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "tsx src/index.ts",
    "test": "vitest run tests/"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.0.0",
    "node-html-parser": "^6.1.0",
    "turndown": "^7.2.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/turndown": "^5.0.4",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0",
    "vitest": "^1.0.0"
  }
}
EOF
```

- [ ] **Step 2: Create tsconfig.json**

```bash
cat > mcp-server/tsconfig.json << 'EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "outDir": "dist"
  },
  "include": ["src", "tests"]
}
EOF
```

- [ ] **Step 3: Install dependencies**

```bash
cd mcp-server && npm install
```

Expected: `node_modules/` created, no errors.

- [ ] **Step 4: Commit**

```bash
cd /home/romero/CodingProjects/roku-skill
git add mcp-server/package.json mcp-server/tsconfig.json mcp-server/package-lock.json
git commit -m "chore: add mcp-server package setup"
```

---

## Task 3: Reference parser

**Files:**
- Create: `mcp-server/src/parser.ts`

- [ ] **Step 1: Create parser.ts**

```typescript
// mcp-server/src/parser.ts
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../../..');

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
```

- [ ] **Step 2: Verify it compiles**

```bash
cd mcp-server && npx tsx src/parser.ts
```

Expected: no output, no errors (module exports only, no top-level side effects).

- [ ] **Step 3: Commit**

```bash
cd /home/romero/CodingProjects/roku-skill
git add mcp-server/src/parser.ts
git commit -m "feat: add reference file parser"
```

---

## Task 4: Doc fetcher

**Files:**
- Create: `mcp-server/src/fetcher.ts`

- [ ] **Step 1: Create fetcher.ts**

```typescript
// mcp-server/src/fetcher.ts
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
```

- [ ] **Step 2: Verify it compiles**

```bash
cd mcp-server && npx tsx -e "import('./src/fetcher.js').then(() => console.log('ok'))"
```

Expected: `ok`

- [ ] **Step 3: Commit**

```bash
cd /home/romero/CodingProjects/roku-skill
git add mcp-server/src/fetcher.ts
git commit -m "feat: add doc fetcher with HTML-to-markdown conversion"
```

---

## Task 5: MCP server wiring

**Files:**
- Create: `mcp-server/src/index.ts`

- [ ] **Step 1: Create index.ts**

```typescript
// mcp-server/src/index.ts
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { loadAllDocs, DocEntry } from './parser.js';
import { fetchRokuDoc } from './fetcher.js';

const docs: DocEntry[] = loadAllDocs();

const server = new Server(
  { name: 'roku-docs', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'fetch_roku_doc',
      description: 'Fetch full API reference for a Roku doc by slug. Returns cleaned markdown with fields, methods, and code examples. Call this before writing code that uses a specific Roku node or component.',
      inputSchema: {
        type: 'object',
        properties: {
          slug: { type: 'string', description: 'Doc slug, e.g. "video", "label", "rourltransfer"' }
        },
        required: ['slug']
      }
    },
    {
      name: 'search_roku_docs',
      description: 'Search for Roku docs by keyword. Returns matching doc entries with slug, URL, and category. Call this when you need to find which docs cover a topic.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query, e.g. "audio playback", "keyboard input"' }
        },
        required: ['query']
      }
    },
    {
      name: 'list_roku_docs',
      description: 'List all known Roku docs, optionally filtered by category. Use this to browse what is available.',
      inputSchema: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            description: 'Optional category filter derived from doc headings, e.g. "media-playback-nodes", "brightscript-overview", "concepts"'
          }
        }
      }
    }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === 'fetch_roku_doc') {
      const { slug } = args as { slug: string };
      const result = await fetchRokuDoc(slug);
      return { content: [{ type: 'text', text: result }] };
    }

    if (name === 'search_roku_docs') {
      const { query } = args as { query: string };
      const terms = query.toLowerCase().split(/\s+/);
      const matches = docs.filter(doc =>
        terms.some(t => doc.slug.includes(t) || doc.title.toLowerCase().includes(t) || doc.category.includes(t))
      );
      if (matches.length === 0) {
        return { content: [{ type: 'text', text: 'No matches found. Try list_roku_docs to browse all available docs.' }] };
      }
      const text = matches.map(d => `${d.slug} (${d.category}) — ${d.url}`).join('\n');
      return { content: [{ type: 'text', text }] };
    }

    if (name === 'list_roku_docs') {
      const { category } = ((args ?? {}) as { category?: string });
      const filtered = category
        ? docs.filter(d => d.category.includes(category.toLowerCase()))
        : docs;
      const text = filtered.map(d => `${d.slug} (${d.category}) — ${d.url}`).join('\n');
      return { content: [{ type: 'text', text: text || 'No docs found for that category.' }] };
    }

    return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
  } catch (err) {
    return { content: [{ type: 'text', text: `Error: ${(err as Error).message}` }], isError: true };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
```

- [ ] **Step 2: Start server to verify it launches**

```bash
cd mcp-server && npx tsx src/index.ts &
sleep 1 && kill %1
```

Expected: starts without error, killed cleanly.

- [ ] **Step 3: Commit**

```bash
cd /home/romero/CodingProjects/roku-skill
git add mcp-server/src/index.ts
git commit -m "feat: wire up MCP server with all three tools"
```

---

## Task 6: Integration tests

**Files:**
- Create: `mcp-server/tests/integration.test.ts`

- [ ] **Step 1: Create integration.test.ts**

```typescript
// mcp-server/tests/integration.test.ts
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

  it('includes concept docs from ROKU_KNOWLEDGE_REFERENCE.md', () => {
    const conceptDocs = docs.filter(d => d.category === 'concepts');
    expect(conceptDocs.length).toBeGreaterThan(0);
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
```

- [ ] **Step 2: Run tests**

```bash
cd mcp-server && npm test
```

Expected: all tests pass. If `fetcher` tests fail due to Roku HTML structure changes (different content selectors), update `CONTENT_SELECTORS` in `fetcher.ts` to match the actual selector on `developer.roku.com/dev/docs/label`.

- [ ] **Step 3: Commit**

```bash
cd /home/romero/CodingProjects/roku-skill
git add mcp-server/tests/integration.test.ts
git commit -m "test: add integration tests for parser and fetcher"
```

---

## Task 7: skill.md

**Files:**
- Create: `skill.md`

- [ ] **Step 1: Create skill.md**

```markdown
---
name: roku-dev
description: Use when the user asks to build a Roku channel, write BrightScript, implement SceneGraph components, or work with any Roku SDK API. Triggers on: "build a Roku", "write BrightScript", "SceneGraph", "Roku channel", roUrlTransfer, ContentNode, Task node, or any mention of Roku development.
---

# Roku Development

## Workflow

Before writing any Roku code:

1. Call `search_roku_docs` with the topic (e.g. "video playback", "keyboard input", "http request")
2. Call `fetch_roku_doc` on the 2-3 most relevant slugs from the results
3. Write code using the fetched API reference as ground truth — do not guess field names or method signatures

## Roku Architecture: What Claude Must Know

### Threading
- **UI/render thread**: runs the SceneGraph scene and component `init()` functions. Never do network or blocking I/O here.
- **Task thread**: created via `<Task>` node. The only place to do network requests (`roUrlTransfer`), file I/O, or long computation. Communicate back to UI via node fields with observers.

### SceneGraph XML structure
Every component is an XML file in `components/`:
```xml
<?xml version="1.0" encoding="utf-8" ?>
<component name="MyComponent" extends="Group">
  <interface>
    <field id="myField" type="string" onChange="onMyFieldChange" />
  </interface>
  <script type="text/brightscript" uri="pkg:/components/MyComponent.brs" />
  <children>
    <!-- child nodes here -->
  </children>
</component>
```

### BrightScript gotchas
- Variables are case-insensitive: `myVar`, `MYVAR`, and `MyVar` are the same
- Arrays are 0-indexed. Use `roArray` methods: `Push()`, `Pop()`, `Count()`
- No null — use `Invalid` to represent absence
- String concatenation: `"hello " + name` (not template literals)
- Function return: `return value` — functions without return return `Invalid`
- `m` is the component's self-reference (like `this`)

### Manifest file (required at `pkg:/manifest`)
```
title=My Channel
major_version=1
minor_version=0
build_version=0
mm_icon_focus_hd=pkg:/images/channel-poster_hd.png
splash_screen_hd=pkg:/images/splash_hd.jpg
```

### HTTP requests (Task thread only)
```brightscript
url = CreateObject("roUrlTransfer")
url.SetUrl("https://api.example.com/data")
url.SetCertificatesFile("common:/certs/ca-bundle.crt")
url.AddHeader("Content-Type", "application/json")
response = url.GetToString()
```

### Typical app structure
```
pkg:/
  manifest
  source/
    main.brs          ' app entry point, launches Scene
  components/
    MainScene.xml     ' root Scene component
    MainScene.brs
    HomeScreen.xml    ' child components
    HomeScreen.brs
  images/
```
```

- [ ] **Step 2: Commit**

```bash
cd /home/romero/CodingProjects/roku-skill
git add skill.md
git commit -m "feat: add skill.md with Roku dev workflow and architecture notes"
```

---

## Task 8: README.md

**Files:**
- Create: `README.md`

- [ ] **Step 1: Create README.md**

```markdown
# Roku Skill for Claude Code

A Claude Code skill + local MCP server that fetches Roku API documentation on demand, enabling Claude to write correct BrightScript and SceneGraph code.

## Prerequisites

- Node.js 18+
- Claude Code

## Installation

**1. Clone the repo**

```bash
git clone https://github.com/YOUR_USERNAME/roku-skill.git
cd roku-skill
```

**2. Install MCP server dependencies**

```bash
cd mcp-server && npm install
```

**3. Add the MCP server to Claude Code settings**

Add this to `~/.claude/settings.json` (replace the path with your actual clone location):

```json
{
  "mcpServers": {
    "roku-docs": {
      "command": "npx",
      "args": ["--yes", "tsx", "/absolute/path/to/roku-skill/mcp-server/src/index.ts"]
    }
  }
}
```

**4. Install the skill**

Copy `skill.md` to your Claude Code skills directory:

```bash
mkdir -p ~/.claude/plugins/roku-dev/skills
cp skill.md ~/.claude/plugins/roku-dev/skills/roku-dev.md
```

Or use it as a project-level skill by placing it in `.claude/skills/roku-dev.md` inside any Roku project.

## Available MCP Tools

| Tool | Description |
|------|-------------|
| `fetch_roku_doc(slug)` | Fetch full API reference for a slug, e.g. `"video"`, `"label"`, `"rourltransfer"` |
| `search_roku_docs(query)` | Find relevant docs by keyword |
| `list_roku_docs(category?)` | Browse all docs, optionally filtered by category |

## Running Tests

```bash
cd mcp-server && npm test
```
```

- [ ] **Step 2: Commit**

```bash
cd /home/romero/CodingProjects/roku-skill
git add README.md
git commit -m "docs: add README with installation instructions"
```

---

## Self-Review

**Spec coverage check:**
- ✅ Architecture: Tasks 1–2 (scaffold + package setup)
- ✅ `fetch_roku_doc` tool: Tasks 4–5
- ✅ `search_roku_docs` tool: Task 5
- ✅ `list_roku_docs` tool: Task 5
- ✅ HTML stripping + markdown conversion: Task 4
- ✅ Error handling (404, timeout, parse failure): Task 4
- ✅ Reference file parsing: Task 3
- ✅ Integration tests: Task 6
- ✅ skill.md: Task 7
- ✅ README: Task 8

**Placeholder scan:** None found.

**Type consistency:** `DocEntry` defined in `parser.ts` Task 3, imported in `index.ts` Task 5. `fetchRokuDoc` defined in `fetcher.ts` Task 4, imported in `index.ts` Task 5. All consistent.

# Roku Skill Design

**Date:** 2026-05-24  
**Status:** Approved

## Overview

A Claude Code skill + local MCP server that helps Claude implement Roku applications. The skill triggers on Roku/BrightScript/SceneGraph tasks and instructs Claude to fetch relevant API docs on-demand before writing code.

## Architecture

```
roku-skill/
├── ROKU_API_REFERENCE.md        # existing — BrightScript + SceneGraph doc links
├── ROKU_KNOWLEDGE_REFERENCE.md  # existing — architecture/concept guide links
├── skill.md                     # Claude Code skill: trigger + workflow instructions
├── mcp-server/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       └── index.ts             # MCP server entry point
└── README.md                    # setup instructions for GitHub users
```

Users clone the repo, run `npm install` in `mcp-server/`, add one entry to `~/.claude/settings.json`. No hosting required — the server runs as a local stdio subprocess spawned by Claude Code.

## MCP Tools

### `fetch_roku_doc(slug: string)`
Fetches a single doc page from `developer.roku.com/dev/docs/{slug}`. Strips HTML navigation/footer, returns clean markdown with fields, method signatures, and code examples.

### `search_roku_docs(query: string)`
Scans `ROKU_API_REFERENCE.md` and `ROKU_KNOWLEDGE_REFERENCE.md` for slugs matching the query. Returns matching doc URLs with their category (SceneGraph node, BrightScript component, interface, event, language, concept).

### `list_roku_docs(category?: string)`
Lists all known docs, optionally filtered by category. Categories: `scenegraph-nodes`, `brightscript-components`, `brightscript-interfaces`, `brightscript-events`, `language`, `concepts`.

## Skill File (`skill.md`)

**Trigger:** user asks to build/fix a Roku app, write BrightScript, or work with SceneGraph.

**Workflow Claude follows:**
1. Call `search_roku_docs` or `list_roku_docs` to identify relevant APIs
2. Call `fetch_roku_doc` on the 2-3 most relevant slugs
3. Write code using fetched API reference as ground truth

**Static content in skill.md:** Roku-specific context not in any single doc — threading rules (UI thread vs Task thread), SceneGraph XML structure, BrightScript gotchas, manifest requirements.

## Data Flow

```
User: "build a video player screen"
         │
         ▼
    skill.md triggers
         │
         ▼
Claude calls search_roku_docs("video player")
         │
         ▼
MCP server scans reference .md files
returns: ["video", "rourltransfer", "contentnode", "task"]
         │
         ▼
Claude calls fetch_roku_doc("video")
         fetch_roku_doc("contentnode")
         fetch_roku_doc("task")
         │
         ▼
MCP server fetches developer.roku.com/dev/docs/{slug}
strips HTML → returns clean markdown
         │
         ▼
Claude has full API reference in context → writes code
```

## Error Handling

**`fetch_roku_doc`:**
- 404 → return error with slug; Claude falls back to `list_roku_docs`
- Network timeout → fail fast at 5s, return error, Claude proceeds without that doc
- HTML parse failure → return raw text as fallback

**`search_roku_docs`:**
- No matches → return empty list with suggestion to try `list_roku_docs`
- Reference `.md` files missing → return clear error: "ROKU_API_REFERENCE.md not found — is the skill installed correctly?"

**General:** All tools catch and return structured errors. Server never crashes on bad input. No retries — stateless server, Claude handles retry logic if needed.

## Testing

Integration tests only — one test per tool calling live Roku docs (or recorded fixtures):
- `fetch_roku_doc("label")` → returns expected markdown shape
- `search_roku_docs("video")` → returns Video node + related slugs
- `list_roku_docs("scenegraph-nodes")` → returns full node list

No unit tests.

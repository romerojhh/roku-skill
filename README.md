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

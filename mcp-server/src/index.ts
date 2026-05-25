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

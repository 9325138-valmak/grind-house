// Serves the Grind House pages and the cafe's MCP server at /api/mcp, from one Node process.
// Pattern adapted from the AI Connect web-components example (github.com/tensorpass/aiconnect, Apache-2.0).
// The MCP server answers statelessly over Streamable HTTP: one server and transport per request.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { TOOLS, getHoursAndLocation, getMenu, validateOrder } from './cafe.mjs';
import { saveOrder } from './orders.mjs';

const PORT = Number(process.env.PORT) || 8080;
// Other sites that may call /api/mcp from the browser, comma separated. Empty: only this site's own pages.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGIN ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAX_BODY_BYTES = 64 * 1024;
const REQUESTS_PER_MINUTE = 120;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json',
};
// Only the site's own pages and assets are served, never the server code or the docs.
const PUBLIC = /^\/(?:[\w-]+\.html|css\/[\w.-]+|js\/[\w.-]+|assets\/[\w.-]+|favicon\.svg|robots\.txt|\.well-known\/tensorpass-site\.txt)$/;

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
};

const visitorOf = (request) =>
  String(request.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || request.socket.remoteAddress || 'unknown';

const hits = new Map();
function rateLimited(visitor) {
  const minute = Math.floor(Date.now() / 60_000);
  const entry = hits.get(visitor);
  if (!entry || entry.minute !== minute) {
    hits.set(visitor, { minute, count: 1 });
    if (hits.size > 10_000) hits.clear();
    return false;
  }
  entry.count += 1;
  return entry.count > REQUESTS_PER_MINUTE;
}

const text = (value) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }] });
const failure = (message) => ({ isError: true, ...text(message) });

function cafeServer(visitor) {
  const server = new Server({ name: 'grind-house', version: '1.0.0' }, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const args = params.arguments ?? {};
    switch (params.name) {
      case 'get_menu': {
        const result = getMenu(args);
        return 'error' in result ? failure(result.error) : text(result);
      }
      case 'get_hours_and_location':
        return text(getHoursAndLocation());
      case 'place_pickup_order': {
        const checked = validateOrder(args);
        if ('error' in checked) return failure(checked.error);
        const stored = saveOrder(checked.order, visitor);
        if ('error' in stored) return failure(stored.error);
        const { createdAt, ...order } = stored.saved;
        return text({ status: 'sent to the cafe', ...order });
      }
      default:
        return failure(`Unknown tool ${params.name}.`);
    }
  });
  return server;
}

function originAllowed(request) {
  const origin = request.headers.origin;
  if (!origin) return true;
  if (request.headers['sec-fetch-site'] === 'same-origin') return true;
  try {
    if (new URL(origin).host === request.headers.host) return true;
  } catch {
    return false;
  }
  return ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin);
}

async function handleMcp(request, response) {
  if (!originAllowed(request)) {
    response.writeHead(403).end();
    return;
  }
  const origin = request.headers.origin;
  if (origin && ALLOWED_ORIGINS.length && (ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin))) {
    response.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGINS.includes('*') ? '*' : origin);
    response.setHeader('Vary', 'Origin');
    response.setHeader('Access-Control-Allow-Methods', 'POST');
    response.setHeader('Access-Control-Expose-Headers', 'mcp-session-id');
    if (request.headers['access-control-request-headers']) {
      response.setHeader('Access-Control-Allow-Headers', request.headers['access-control-request-headers']);
    }
    response.setHeader('Access-Control-Max-Age', '600');
  }
  if (request.method === 'OPTIONS') {
    response.writeHead(204).end();
    return;
  }
  if (request.method !== 'POST') {
    response.writeHead(405, { Allow: 'POST, OPTIONS' }).end();
    return;
  }
  const visitor = visitorOf(request);
  if (rateLimited(visitor)) {
    response.writeHead(429, { 'Retry-After': '60' }).end();
    return;
  }
  if (Number(request.headers['content-length'] ?? 0) > MAX_BODY_BYTES) {
    response.writeHead(413).end();
    return;
  }
  const server = cafeServer(visitor);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  response.on('close', () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(request, response);
}

async function handleStatic(pathname, response) {
  const path = pathname === '/' ? '/index.html' : pathname;
  if (!PUBLIC.test(path)) {
    const page = await readFile(join(ROOT, '404.html')).catch(() => 'Not found');
    response.writeHead(404, { 'content-type': 'text/html; charset=utf-8', ...SECURITY_HEADERS }).end(page);
    return;
  }
  const file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(file);
    const cache = /\.(jpg|jpeg|png|webp|svg)$/.test(file) ? 'public, max-age=86400' : 'no-cache';
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': cache, ...SECURITY_HEADERS }).end(body);
  } catch {
    response.writeHead(404, SECURITY_HEADERS).end('Not found');
  }
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const handled = pathname === '/api/mcp' ? handleMcp(request, response) : handleStatic(decodeURIComponent(pathname), response);
  handled.catch((error) => {
    console.error(error);
    if (!response.headersSent) response.writeHead(500);
    response.end();
  });
}).listen(PORT, () => console.log(`Grind House on http://localhost:${PORT}`));

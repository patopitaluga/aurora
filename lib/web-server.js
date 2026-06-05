import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runAurora } from './orchestrator.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = join(__dirname, '..', 'web');

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function normalizeApprovalDecisions(raw) {
  if (!Array.isArray(raw)) {
    return null;
  }

  return raw.map((item) => ({
    approved: Boolean(item?.approved),
    message: typeof item?.message === 'string' ? item.message : undefined,
  }));
}

async function handleQuery(req, res) {
  let payload;

  try {
    payload = JSON.parse(await readBody(req));
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON body.' });
    return;
  }

  const query = String(payload.query ?? '').trim();
  if (!query) {
    sendJson(res, 400, { error: 'Query is required.' });
    return;
  }

  try {
    const result = await runAurora(query);
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, 500, {
      error: error instanceof Error ? error.message : 'Unknown error.',
    });
  }
}

async function handleApprove(req, res) {
  let payload;

  try {
    payload = JSON.parse(await readBody(req));
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON body.' });
    return;
  }

  const topicId = String(payload.topicId ?? '').trim();
  const runState = String(payload.runState ?? '').trim();
  const approvalDecisions = normalizeApprovalDecisions(payload.approvalDecisions);

  if (!topicId || !runState || !approvalDecisions?.length) {
    sendJson(res, 400, {
      error: 'topicId, runState, and approvalDecisions are required.',
    });
    return;
  }

  try {
    const result = await runAurora(null, {
      topicId,
      serializedRunState: runState,
      approvalDecisions,
    });
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, 500, {
      error: error instanceof Error ? error.message : 'Unknown error.',
    });
  }
}

async function serveStatic(pathname, res) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const filePath = join(WEB_ROOT, safePath);

  if (!filePath.startsWith(WEB_ROOT)) {
    sendJson(res, 403, { error: 'Forbidden.' });
    return;
  }

  try {
    const data = await readFile(filePath);
    const ext = extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    sendJson(res, 404, { error: 'Not found.' });
  }
}

function createWebServer() {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    if (req.method === 'POST' && url.pathname === '/api/query') {
      await handleQuery(req, res);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/approve') {
      await handleApprove(req, res);
      return;
    }

    if (req.method === 'GET') {
      await serveStatic(url.pathname, res);
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed.' });
  });
}

export function startWebServer(port = 3000) {
  const server = createWebServer();

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => {
      resolve({ server, port, url: `http://127.0.0.1:${port}` });
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.AURORA_PORT) || 3000;
  const { url } = await startWebServer(port);
  console.log(`Aurora web UI running at ${url}`);
}

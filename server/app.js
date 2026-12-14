import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getProvider, providerInfo } from './data/index.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(currentDir, '../public');
const MATCH_CACHE_MS = 10_000;
const DETAIL_CACHE_MS = 10_000;
const REFRESH_INTERVAL_SECONDS = 30;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function shanghaiDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

function json(res, status, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders
  });
  res.end(payload);
}

function securityHeaders() {
  return {
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'self'"
  };
}

function createCache() {
  const entries = new Map();
  return {
    async get(key, ttl, loader) {
      const now = Date.now();
      const cached = entries.get(key);
      if (cached?.value && now - cached.createdAt < ttl) {
        return { value: cached.value, cached: true };
      }
      if (cached?.pending) {
        return { value: await cached.pending, cached: true };
      }

      const pending = Promise.resolve().then(loader);
      entries.set(key, { value: null, createdAt: now, pending });
      try {
        const value = await pending;
        entries.set(key, { value, createdAt: Date.now(), pending: null });
        return { value, cached: false };
      } catch (error) {
        entries.delete(key);
        throw error;
      }
    },
    clear() {
      entries.clear();
    }
  };
}

function validateDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) {
    const error = new Error('日期格式应为 YYYY-MM-DD');
    error.status = 400;
    throw error;
  }
  const parsed = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    const error = new Error('日期无效');
    error.status = 400;
    throw error;
  }
  return value;
}

async function serveStatic(res, pathname) {
  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.resolve(publicDir, relativePath);
  if (!filePath.startsWith(`${publicDir}${path.sep}`)) {
    json(res, 403, { error: '禁止访问' });
    return;
  }

  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) {
      throw new Error('不是文件');
    }
    const content = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': path.extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=3600',
      ...securityHeaders()
    });
    res.end(content);
  } catch {
    json(res, 404, { error: '页面不存在' });
  }
}

export function createApp(options = {}) {
  const provider = options.provider || getProvider();
  const cache = createCache();

  const handler = async (req, res) => {
    const requestUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (req.method !== 'GET') {
      json(res, 405, { error: '仅支持 GET 请求' }, { Allow: 'GET' });
      return;
    }

    try {
      if (requestUrl.pathname === '/api/health') {
        json(res, 200, {
          ok: true,
          provider: providerInfo(provider),
          serverTime: new Date().toISOString(),
          today: shanghaiDate()
        });
        return;
      }

      if (requestUrl.pathname === '/api/meta') {
        json(res, 200, {
          today: shanghaiDate(),
          timezone: 'Asia/Shanghai',
          refreshIntervalSeconds: REFRESH_INTERVAL_SECONDS,
          provider: providerInfo(provider)
        });
        return;
      }

      if (requestUrl.pathname === '/api/matches') {
        const date = validateDate(requestUrl.searchParams.get('date') || shanghaiDate());
        const result = await cache.get(`matches:${date}`, MATCH_CACHE_MS, () => provider.getMatches(date));
        json(res, 200, {
          date,
          updatedAt: new Date().toISOString(),
          cached: result.cached,
          source: providerInfo(provider),
          matches: result.value
        });
        return;
      }

      const detailMatch = requestUrl.pathname.match(/^\/api\/matches\/(\d{4}-\d{2}-\d{2})\/([^/]+)$/);
      if (detailMatch) {
        const date = validateDate(detailMatch[1]);
        const id = decodeURIComponent(detailMatch[2]);
        const result = await cache.get(`detail:${date}:${id}`, DETAIL_CACHE_MS, () => provider.getDetail(date, id));
        json(res, 200, {
          date,
          id,
          updatedAt: new Date().toISOString(),
          cached: result.cached,
          source: providerInfo(provider),
          ...result.value
        });
        return;
      }

      if (requestUrl.pathname.startsWith('/api/')) {
        json(res, 404, { error: '接口不存在' });
        return;
      }

      await serveStatic(res, requestUrl.pathname);
    } catch (error) {
      const status = error.status || (error.code === 'NOT_FOUND' ? 404 : 502);
      json(res, status, {
        error: status === 404 ? '未找到对应的比赛' : '数据源暂时不可用，请稍后重试',
        detail: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  };

  const server = http.createServer(handler);

  return { server, handler, cache, provider };
}

export function startServer({ port = Number(process.env.PORT) || 3000, host = '0.0.0.0' } = {}) {
  const app = createApp();
  app.server.listen(port, host, () => {
    console.log(`Whistle Web 已启动：http://localhost:${port}`);
    console.log(`数据源：${app.provider.name}（${app.provider.label}）`);
  });
  return app;
}

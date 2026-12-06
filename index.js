/**
 * Host 半：按方向选择抓取 arXiv，结果暂存在内存，导出时才写笔记目录。
 */
import os from 'node:os';
import path from 'node:path';
import { dayKey, fetchSearch, resolveWindow } from './lib/arxiv.js';
import { CATALOG, FACET_COUNT } from './lib/catalog.js';
import { buildQuery, rankPapers, selectedFacets } from './lib/query.js';
import {
  exportedIds,
  exportedSummary,
  listDays,
  loadConfig,
  saveConfig,
  selectionLabel,
  sortLabel,
  writeExport,
} from './lib/store.js';

export const inject = ['webServer'];

const API_PREFIX = '/arxiv-digest/api';
const DEFAULT_NOTES_ROOT = path.join(os.homedir(), 'arXiv日报');

let staged = null;
let running = false;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new Error('请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

function statePayload(notesRoot) {
  const config = loadConfig(notesRoot);
  const today = dayKey();
  return {
    ok: true,
    notesRoot,
    catalog: CATALOG,
    facetCount: FACET_COUNT,
    config,
    day: today,
    days: listDays(notesRoot).slice(0, 30),
    today: exportedSummary(notesRoot, today),
    staged,
  };
}

async function runRefresh(notesRoot) {
  if (running) throw new Error('上一次抓取还没结束，等它完成再点');
  running = true;
  const startedAt = Date.now();
  try {
    const config = loadConfig(notesRoot);
    const now = new Date();
    const day = dayKey(now);
    const window = resolveWindow(config.window, now);

    const facets = selectedFacets(config.selection);
    if (facets.length === 0) throw new Error('先在「方向设置」里选至少一个方向');

    const built = buildQuery(config.selection, window);
    if (!built) throw new Error('所选方向还没有关键词，先补关键词');

    const papers = await fetchSearch(built.query, { maxResults: config.scanPerRequest });
    const ranked = rankPapers(papers, config.selection, {
      minScore: config.minScore,
      sort: config.sort,
      maxItems: config.maxItems,
      now,
    });

    const seen = exportedIds(notesRoot, config.dedupeDays);
    const fresh = ranked.filter((paper) => !seen.has(paper.id));
    const latestPublished = papers.reduce(
      (latest, paper) => (!latest || new Date(paper.published) > new Date(latest) ? paper.published : latest),
      null,
    );

    staged = {
      id: `${Date.now().toString(36)}`,
      day,
      window,
      fetchedAt: new Date(),
      papers: fresh,
      selection: config.selection,
      sort: config.sort,
      stats: {
        scanned: papers.length,
        kept: fresh.length,
        ranked: ranked.length,
        alreadyExported: ranked.length - fresh.length,
        latestPublished,
        durationMs: Date.now() - startedAt,
        query: built.query,
        selectionLabel: selectionLabel(config.selection),
        sortLabel: sortLabel(config.sort),
      },
    };
    return staged;
  } finally {
    running = false;
  }
}

export function apply(ctx, config) {
  const notesRoot = path.resolve(
    config?.notesRoot && String(config.notesRoot).trim() ? String(config.notesRoot) : DEFAULT_NOTES_ROOT,
  );

  try {
    loadConfig(notesRoot);
  } catch (error) {
    ctx.logger?.warn?.(`[arxiv-digest] 初始化笔记目录失败：${error?.message ?? error}`);
  }

  const dispose = ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1');
        const route = url.pathname.slice(API_PREFIX.length).replace(/\/+$/, '') || '/';
        const method = (req.method ?? 'GET').toUpperCase();

        if (method === 'GET' && (route === '/state' || route === '/')) {
          sendJson(res, 200, statePayload(notesRoot));
          return;
        }

        if (method === 'POST' && route === '/refresh') {
          await readBody(req);
          await runRefresh(notesRoot);
          sendJson(res, 200, statePayload(notesRoot));
          return;
        }

        if (method === 'POST' && route === '/export') {
          await readBody(req);
          if (!staged) {
            sendJson(res, 409, { ok: false, error: { message: '还没有暂存结果，先点「抓取」' } });
            return;
          }
          const files = writeExport(notesRoot, staged);
          staged = { ...staged, exportedAt: new Date(), exported: files };
          sendJson(res, 200, { ...statePayload(notesRoot), files });
          return;
        }

        if (method === 'POST' && route === '/discard') {
          await readBody(req);
          staged = null;
          sendJson(res, 200, statePayload(notesRoot));
          return;
        }

        if (method === 'POST' && route === '/config') {
          const body = await readBody(req);
          if (!body || typeof body.config !== 'object' || body.config === null) {
            sendJson(res, 400, { ok: false, error: { message: '缺少 config' } });
            return;
          }
          const current = loadConfig(notesRoot);
          const saved = saveConfig(notesRoot, { ...current, ...body.config });
          sendJson(res, 200, { ok: true, config: saved, catalog: CATALOG });
          return;
        }

        if (method === 'GET' && route === '/health') {
          sendJson(res, 200, { ok: true, notesRoot, today: dayKey(), staged: Boolean(staged), facets: FACET_COUNT });
          return;
        }

        sendJson(res, 404, { ok: false, error: { message: `未知接口 ${method} ${route}` } });
      } catch (error) {
        sendJson(res, 500, { ok: false, error: { message: String(error?.message ?? error) } });
      }
    },
  });

  ctx.effect(() => dispose);
}

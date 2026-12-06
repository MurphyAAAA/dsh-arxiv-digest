/**
 * Host 半：arXiv 抓取、筛选、落盘，并通过本地 HTTP 路由给面板提供数据。
 * 安装型插件的浏览器半只能走 HTTP 与 Host 通信（host.call 仅动态插件可用）。
 */
import path from 'node:path';
import os from 'node:os';
import {
  dayKey,
  fetchTopic,
  resolveWindow,
  sleep,
  startOfToday,
} from './lib/arxiv.js';
import { TAXONOMY } from './lib/taxonomy.js';
import {
  groupPapers,
  listDays,
  loadConfig,
  persistRun,
  readCandidates,
  saveConfig,
  seenIds,
} from './lib/store.js';

export const inject = ['webServer'];

const API_PREFIX = '/arxiv-digest/api';
const DEFAULT_NOTES_ROOT = path.join(os.homedir(), 'arXiv日报');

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

function statePayload(notesRoot, day, extra = {}) {
  const config = loadConfig(notesRoot);
  const saved = readCandidates(notesRoot, day);
  return {
    ok: true,
    notesRoot,
    taxonomy: TAXONOMY,
    config,
    day,
    days: listDays(notesRoot),
    saved: saved
      ? {
          day: saved.day,
          generatedAt: saved.generatedAt,
          window: saved.window,
          stats: saved.stats,
          groups: saved.groups,
        }
      : null,
    ...extra,
  };
}

async function runRefresh(notesRoot, requestedDay) {
  if (running) throw new Error('已经有一次抓取在进行中，请稍后再试');
  running = true;
  const startedAt = Date.now();
  try {
    const config = loadConfig(notesRoot);
    const now = new Date();
    const day = requestedDay || dayKey(now);
    const window = resolveWindow(config.window, now);

    const fetched = new Map();
    const failed = [];
    let latestPublished = null;
    for (const topic of config.topics) {
      try {
        const papers = await fetchTopic(topic, {
          maxResults: Math.max(config.scanPerTopic, config.maxPerTopic * 4),
        });
        fetched.set(topic.id, papers);
        for (const paper of papers) {
          if (!latestPublished || new Date(paper.published) > new Date(latestPublished)) {
            latestPublished = paper.published;
          }
        }
      } catch (error) {
        fetched.set(topic.id, []);
        failed.push({ topicId: topic.id, topicName: topic.name, message: String(error?.message ?? error) });
      }
      await sleep(3000);
    }

    const seen = seenIds(notesRoot, config.dedupeDays, { skipDay: day });
    const { groups, stats } = groupPapers(config, fetched, { start: window.start, seen });
    const payload = {
      day,
      window,
      fetchedAt: new Date(),
      stats: { ...stats, durationMs: Date.now() - startedAt, failed, latestPublished },
      groups,
    };
    const files = persistRun(notesRoot, payload);
    return {
      day,
      groups,
      stats: payload.stats,
      window,
      files,
    };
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
          const day = url.searchParams.get('day') || dayKey();
          sendJson(res, 200, statePayload(notesRoot, day));
          return;
        }

        if (method === 'POST' && route === '/refresh') {
          const body = await readBody(req);
          const result = await runRefresh(notesRoot, body.day);
          sendJson(res, 200, statePayload(notesRoot, result.day, { result }));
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
          sendJson(res, 200, { ok: true, config: saved, taxonomy: TAXONOMY });
          return;
        }

        if (method === 'GET' && route === '/health') {
          sendJson(res, 200, { ok: true, notesRoot, today: startOfToday().toISOString() });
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

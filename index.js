/**
 * Host 半：arXiv 抓取、筛选（暂存在内存），导出时才写笔记目录。
 * 安装型插件的浏览器半只能走 HTTP 与 Host 通信（host.call 仅动态插件可用）。
 */
import os from 'node:os';
import path from 'node:path';
import { dayKey, fetchTopic, resolveWindow, sleep } from './lib/arxiv.js';
import { TOPIC_DOMAINS } from './lib/topics.js';
import {
  dayKey as dayKeyOf,
  groupPapers,
  listDays,
  loadConfig,
  readCandidates,
  saveConfig,
  seenIds,
  writeExport,
} from './lib/store.js';

export const inject = ['webServer'];

const API_PREFIX = '/arxiv-digest/api';
const DEFAULT_NOTES_ROOT = path.join(os.homedir(), 'arXiv日报');

/** 最近一次抓取结果，只存在内存里；页面刷新后仍在，DSH 重启即丢。 */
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

function statePayload(notesRoot, day) {
  const config = loadConfig(notesRoot);
  const saved = readCandidates(notesRoot, day);
  return {
    ok: true,
    notesRoot,
    domains: TOPIC_DOMAINS,
    config,
    day,
    days: listDays(notesRoot),
    staged,
    saved: saved
      ? {
          day: saved.day,
          exportedAt: saved.exportedAt ?? null,
          window: saved.window,
          stats: saved.stats,
          groups: saved.groups,
        }
      : null,
  };
}

async function runRefresh(notesRoot) {
  if (running) throw new Error('上一次抓取还没结束，等它完成再点');
  running = true;
  const startedAt = Date.now();
  try {
    const config = loadConfig(notesRoot);
    const now = new Date();
    const day = dayKeyOf(now);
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
        failed.push({
          topicId: topic.id,
          topicName: topic.name,
          message: String(error?.message ?? error),
        });
      }
      await sleep(3000);
    }

    const seen = seenIds(notesRoot, config.dedupeDays);
    const { groups, stats } = groupPapers(config, fetched, { start: window.start });
    const alreadyExported = groups.reduce(
      (sum, group) => sum + group.papers.filter((paper) => seen.has(paper.id)).length,
      0,
    );
    const kept = groups.map((group) => ({
      ...group,
      papers: group.papers.filter((paper) => !seen.has(paper.id)),
    }));
    const keptCount = kept.reduce((sum, group) => sum + group.papers.length, 0);

    staged = {
      id: `${Date.now().toString(36)}`,
      day,
      window,
      fetchedAt: new Date(),
      groups: kept,
      stats: {
        ...stats,
        kept: keptCount,
        alreadyExported,
        latestPublished,
        durationMs: Date.now() - startedAt,
        failed,
      },
      selectedIds: kept.flatMap((group) => group.papers.map((paper) => paper.id)),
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
          const day = url.searchParams.get('day') || dayKey();
          sendJson(res, 200, statePayload(notesRoot, day));
          return;
        }

        if (method === 'POST' && route === '/refresh') {
          await readBody(req);
          const result = await runRefresh(notesRoot);
          sendJson(res, 200, statePayload(notesRoot, result.day));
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
          sendJson(res, 200, { ...statePayload(notesRoot, dayKey()), files });
          return;
        }

        if (method === 'POST' && route === '/discard') {
          await readBody(req);
          staged = null;
          sendJson(res, 200, statePayload(notesRoot, dayKey()));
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
          sendJson(res, 200, { ok: true, config: saved, domains: TOPIC_DOMAINS });
          return;
        }

        if (method === 'GET' && route === '/health') {
          sendJson(res, 200, { ok: true, notesRoot, today: dayKey(), staged: Boolean(staged) });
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

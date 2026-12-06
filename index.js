/**
 * Host 半：按任意层级的选择抓取 arXiv（每个节点单独查询再合并），
 * 结果暂存在内存，导出时才写笔记目录。抓取是后台任务，前端轮询 /state 看进度。
 */
import os from 'node:os';
import path from 'node:path';
import { dayKey, fetchSearch, resolveWindow, sleep } from './lib/arxiv.js';
import { CATALOG, FACET_COUNT } from './lib/catalog.js';
import { queriesForSelection, rankPapers, resolveSelection } from './lib/query.js';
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

function facetView(facet) {
  return {
    id: facet.id,
    name: facet.name,
    intro: facet.intro,
    keywords: facet.keywords ?? {},
  };
}

const TREE = CATALOG.map((discipline) => {
  // 只有一个领域时，把方向直接挂到学科下，避免「物理 → 物理」这种空转层级
  if (discipline.areas.length === 1) {
    return {
      id: `d:${discipline.id}`,
      name: discipline.name,
      facets: discipline.areas[0].facets.map(facetView),
      areas: [],
    };
  }
  return {
    id: `d:${discipline.id}`,
    name: discipline.name,
    facets: null,
    areas: discipline.areas.map((area) => ({
      id: `a:${area.id}`,
      name: area.name,
      facets: area.facets.map(facetView),
    })),
  };
});

let staged = null;
let job = { state: 'idle', phase: '', startedAt: 0, finishedAt: 0, error: null };
let current = null;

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

function jobView() {
  const now = Date.now();
  return {
    state: job.state,
    phase: job.phase,
    error: job.error,
    elapsedMs: job.startedAt ? (job.finishedAt || now) - job.startedAt : 0,
  };
}

function statePayload(notesRoot) {
  const config = loadConfig(notesRoot);
  const today = dayKey();
  return {
    ok: true,
    notesRoot,
    tree: TREE,
    facetCount: FACET_COUNT,
    config,
    day: today,
    days: listDays(notesRoot).slice(0, 30),
    today: exportedSummary(notesRoot, today),
    job: jobView(),
    staged,
  };
}

async function runRefresh(notesRoot) {
  job = { state: 'running', phase: '准备查询', startedAt: Date.now(), finishedAt: 0, error: null };
  const startedAt = Date.now();
  const controller = new AbortController();
  current = controller;
  try {
    const config = loadConfig(notesRoot);
    const now = new Date();
    const day = dayKey(now);
    const window = resolveWindow(config.window, now);

    const resolved = resolveSelection(config.selection);
    if (resolved.nodes.length === 0) throw new Error('先在「选择方向」里选至少一个分类或方向');

    const plan = queriesForSelection(config.selection, window, {
      keywordFilter: config.keywordFilter,
      totalCap: config.scanPerRequest,
      overrides: config.keywordOverrides,
    });
    if (!plan || plan.queries.length === 0) throw new Error('所选分类没有可用的 arXiv 分类');

    const byId = new Map();
    const failures = [];
    for (let index = 0; index < plan.queries.length; index += 1) {
      if (controller.signal.aborted) throw new Error('已取消');
      const item = plan.queries[index];
      job.phase = `请求 arXiv（${index + 1}/${plan.queries.length}：${item.node.name}）`;
      try {
        const papers = await fetchSearch(item.query, { maxResults: item.maxResults, signal: controller.signal });
        for (const paper of papers) if (!byId.has(paper.id)) byId.set(paper.id, paper);
      } catch (error) {
        failures.push({ node: item.node.name, message: String(error?.message ?? error) });
      }
      if (index < plan.queries.length - 1) await sleep(1200);
    }
    if (byId.size === 0 && failures.length > 0) throw new Error(failures[0].message);

    job.phase = '打分筛选';
    const papers = [...byId.values()];
    const ranked = rankPapers(papers, config.selection, {
      keywordFilter: config.keywordFilter,
      minScore: config.minScore,
      sort: config.sort,
      maxItems: config.maxItems,
      now,
      overrides: config.keywordOverrides,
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
      filter: config.keywordFilter,
      sort: config.sort,
      stats: {
        scanned: papers.length,
        kept: fresh.length,
        ranked: ranked.length,
        alreadyExported: ranked.length - fresh.length,
        latestPublished,
        durationMs: Date.now() - startedAt,
        query: plan.queries.map((item) => `# ${item.node.name}（${item.maxResults}）\n${item.query}`).join('\n\n'),
        queryCount: plan.queries.length,
        keywordFiltered: config.keywordFilter && resolved.nodes.some((node) => node.level !== 'discipline'),
        droppedTerms: plan.droppedTerms,
        broad: plan.broad,
        facetCount: plan.facetCount,
        termCount: plan.termCount,
        failures,
        selectionLabel: selectionLabel(config.selection),
        sortLabel: sortLabel(config.sort),
      },
    };
    job = { state: 'done', phase: '完成', startedAt, finishedAt: Date.now(), error: null };
  } catch (error) {
    const cancelled = controller.signal.aborted || /已取消/.test(String(error?.message ?? error));
    job = {
      state: cancelled ? 'cancelled' : 'error',
      phase: '',
      startedAt,
      finishedAt: Date.now(),
      error: cancelled ? null : String(error?.message ?? error),
    };
  } finally {
    current = null;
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
          if (job.state === 'running') {
            sendJson(res, 409, { ok: false, error: { message: '上一次抓取还没结束' } });
            return;
          }
          void runRefresh(notesRoot);
          sendJson(res, 200, statePayload(notesRoot));
          return;
        }

        if (method === 'POST' && route === '/cancel') {
          await readBody(req);
          if (job.state !== 'running' || !current) {
            sendJson(res, 409, { ok: false, error: { message: '当前没有在抓取' } });
            return;
          }
          job = { ...job, phase: '正在取消' };
          current.abort();
          sendJson(res, 200, statePayload(notesRoot));
          return;
        }

        if (method === 'POST' && route === '/export') {
          const body = await readBody(req);
          if (!staged) {
            sendJson(res, 409, { ok: false, error: { message: '还没有暂存结果，先点「抓取」' } });
            return;
          }
          const ids = Array.isArray(body.ids) ? new Set(body.ids.map(String)) : null;
          const papers = ids ? staged.papers.filter((paper) => ids.has(paper.id)) : staged.papers;
          if (papers.length === 0) {
            sendJson(res, 409, { ok: false, error: { message: '没有勾选任何论文' } });
            return;
          }
          const files = writeExport(notesRoot, { ...staged, papers });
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
          sendJson(res, 200, { ok: true, config: saved, tree: TREE });
          return;
        }

        if (method === 'GET' && route === '/health') {
          sendJson(res, 200, { ok: true, notesRoot, today: dayKey(), facets: FACET_COUNT, job: jobView() });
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

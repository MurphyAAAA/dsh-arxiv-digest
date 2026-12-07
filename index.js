/**
 * Host 半：范围（arXiv 分类）+ 检索词 → 检索；结果暂存，导出才写笔记。
 */
import os from 'node:os';
import path from 'node:path';
import { dayKey, fetchSearch, resolveWindow, sleep } from './lib/arxiv.js';
import { ARXIV_GROUPS, CATEGORY_SET } from './lib/arxivTaxonomy.js';
import { CATEGORY_SEEDS } from './lib/categorySeeds.js';
import { CATALOG } from './lib/catalog.js';
import { buildQueries, rankPapers, scopeLabel } from './lib/query.js';
import {
  exportedIds,
  exportedSummary,
  listDays,
  loadConfig,
  saveConfig,
  writeExport,
} from './lib/store.js';

export const inject = ['webServer'];

const API_PREFIX = '/arxiv-digest/api';
const DEFAULT_NOTES_ROOT = path.join(os.homedir(), 'arXiv日报');

const TREE = ARXIV_GROUPS.map((group) => ({
  id: `g:${group.id}`,
  name: group.name,
  categories: group.categories.map(([id, name]) => ({ id, name })),
}));

/** 检索词树：领域 → 主题 → 词。只是把可选词按层次摊开，勾一个词就搜那个词。 */
/** 每个 arXiv 分类的默认检索词：分类名 + 所有标注了该分类的主题词。 */
/** 每个分类自带的默认词主题：分类英文名 + 该分类的种子词（已去重） */
const SEED_TOPICS = (() => {
  const used = new Set();
  for (const discipline of CATALOG) {
    for (const area of discipline.areas) {
      for (const facet of area.facets) {
        for (const term of Object.keys(facet.keywords ?? {})) used.add(term.toLowerCase());
      }
    }
  }
  return ARXIV_GROUPS.flatMap((group) =>
    group.categories.map(([id, name]) => {
      const terms = [name.toLowerCase()];
      for (const term of CATEGORY_SEEDS[id] ?? []) {
        const key = term.toLowerCase();
        if (used.has(key)) continue;
        used.add(key);
        terms.push(term);
      }
      return { id: `seed:${id}`, name, categories: [id], terms };
    }),
  );
})();

const CATEGORY_TERMS = (() => {
  const map = new Map();
  for (const group of ARXIV_GROUPS) {
    for (const [id, name] of group.categories) {
      map.set(id, { name, terms: new Set([name.toLowerCase()]) });
    }
  }
  for (const discipline of CATALOG) {
    for (const area of discipline.areas) {
      for (const facet of area.facets) {
        for (const category of facet.categories ?? []) {
          const entry = map.get(category);
          if (!entry) continue;
          for (const term of Object.keys(facet.keywords ?? {})) entry.terms.add(term);
        }
      }
    }
  }
  return map;
})();

const TERM_TREE = (() => {
  const used = new Set();
  return CATALOG.flatMap((discipline) =>
    discipline.areas.map((area) => ({
      id: area.id,
      name: area.name,
      topics: area.facets
        .map((facet) => {
          const terms = [];
          for (const term of Object.keys(facet.keywords ?? {})) {
            const key = term.toLowerCase();
            if (used.has(key)) continue;
            used.add(key);
            terms.push(term);
          }
          return {
            id: facet.id,
            name: facet.name,
            categories: facet.categories ?? [],
            terms,
          };
        })
        .filter((topic) => topic.terms.length > 0),
    })).filter((area) => area.topics.length > 0),
  );
})();

TERM_TREE.push({ id: 'seeds', name: '各分类默认词', topics: SEED_TOPICS });

let staged = null;
let job = { state: 'idle', phase: '', startedAt: 0, finishedAt: 0, error: null };
let current = null;
const translationCache = new Map();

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
  const label =
    config.terms.length > 0
      ? `${scopeLabel(config.scope.categories)}｜${config.terms.join(config.match === 'and' ? ' + ' : ' 或 ')}`
      : `${scopeLabel(config.scope.categories)}（浏览）`;
  return {
    ok: true,
    notesRoot,
    tree: TREE,
    termTree: TERM_TREE,
    categoryTerms: [...CATEGORY_TERMS.entries()].map(([id, value]) => ({
      id,
      name: value.name,
      terms: [...value.terms],
    })),
    config,
    label,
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

    const scope = config.scope.categories.filter((id) => CATEGORY_SET.has(id));
    if (scope.length === 0) throw new Error('先在「设置」里选至少一个 arXiv 分类');

    const perCategory = Math.max(50, Math.min(1000, Math.ceil(config.scanPerRequest / scope.length)));
    const plan = buildQueries(scope, config.terms, config.match, window, { perCategory });
    if (!plan) throw new Error('检索式为空');
    if (config.terms.length > 0 && plan.terms.length === 0) {
      throw new Error('检索词里没有可用的英文词：arXiv 只按英文检索，中文词搜不到东西');
    }

    const byId = new Map();
    const failures = [];
    for (let index = 0; index < plan.queries.length; index += 1) {
      if (controller.signal.aborted) throw new Error('已取消');
      const item = plan.queries[index];
      job.phase = `请求 arXiv（${index + 1}/${plan.queries.length}：${item.category}）`;
      try {
        const papers = await fetchSearch(item.query, {
          maxResults: item.maxResults,
          signal: controller.signal,
        });
        for (const paper of papers) if (!byId.has(paper.id)) byId.set(paper.id, paper);
      } catch (error) {
        failures.push({ category: item.category, message: String(error?.message ?? error) });
      }
      if (index < plan.queries.length - 1) await sleep(1200);
    }
    if (byId.size === 0 && failures.length > 0) throw new Error(failures[0].message);

    job.phase = '打分筛选';
    const papers = [...byId.values()];
    const ranked = rankPapers(papers, {
      terms: config.terms,
      match: config.match,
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
    const label =
      config.terms.length > 0
        ? `${scopeLabel(plan.categories)}｜${config.terms.join(config.match === 'and' ? ' + ' : ' 或 ')}`
        : `${scopeLabel(plan.categories)}（浏览）`;

    staged = {
      id: `${Date.now().toString(36)}`,
      day,
      window,
      fetchedAt: new Date(),
      papers: fresh,
      label,
      match: config.match,
      terms: config.terms,
      categories: plan.categories,
      sort: config.sort,
      stats: {
        scanned: papers.length,
        kept: fresh.length,
        ranked: ranked.length,
        alreadyExported: ranked.length - fresh.length,
        latestPublished,
        durationMs: Date.now() - startedAt,
        query: plan.queries.map((item) => `# ${item.category}\n${item.query}`).join('\n\n'),
        queryCount: plan.queries.length,
        categoryCount: plan.categories.length,
        termCount: plan.terms.length,
        skippedTerms: plan.skipped ?? [],
        label,
        sortLabel: config.sort === 'newest' ? '最新' : config.sort === 'balanced' ? '相关度×新鲜度' : '相关度',
        failures,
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

  const translateText = async (text) => {
    const translator = ctx.get('translator');
    if (!translator) {
      throw new Error('这个 profile 没有挂载翻译服务（ctx.translator）');
    }
    const spec = translator.resolve({ text, targetLanguage: 'zh-CN' });
    return translator.translate(spec);
  };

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

        if (method === 'POST' && route === '/translate') {
          const body = await readBody(req);
          const text = String(body.text ?? '').trim();
          if (!text) {
            sendJson(res, 400, { ok: false, error: { message: '没有要翻译的内容' } });
            return;
          }
          const cacheKey = text.slice(0, 200);
          if (translationCache.has(cacheKey)) {
            sendJson(res, 200, { ok: true, text: translationCache.get(cacheKey), cached: true });
            return;
          }
          try {
            const translated = await translateText(text);
            if (translationCache.size > 500) translationCache.clear();
            translationCache.set(cacheKey, translated);
            sendJson(res, 200, { ok: true, text: translated });
          } catch (error) {
            sendJson(res, 500, { ok: false, error: { message: String(error?.message ?? error) } });
          }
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
          const saved = saveConfig(notesRoot, body.config);
          sendJson(res, 200, { ok: true, config: saved, tree: TREE });
          return;
        }

        if (method === 'GET' && route === '/health') {
          sendJson(res, 200, { ok: true, notesRoot, today: dayKey(), job: jobView() });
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

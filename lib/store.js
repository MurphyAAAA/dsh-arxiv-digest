/**
 * 配置读写与笔记落盘。
 * 配置：范围（arXiv 分类）+ 检索词。抓取只暂存，导出才写文件：
 *   <notesRoot>/arxiv_config.json
 *   <notesRoot>/YYYY-MM-DD.md
 *   <notesRoot>/index.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { TZ_OFFSET_MS, dayKey, hasCode } from './arxiv.js';
import { CATEGORY_SET } from './arxivTaxonomy.js';

export const CONFIG_FILE = 'arxiv_config.json';
export const INDEX_FILE = 'index.md';
const DAY_FILE_RE = /^(\d{4}-\d{2}-\d{2})\.md$/;

const DEFAULT_SCOPE = ['cs.CL', 'cs.CV', 'cs.CY', 'cs.SI'];

export function defaultConfig() {
  return {
    version: 7,
    window: { mode: 'today', hours: 24, days: 3 },
    scope: { categories: [...DEFAULT_SCOPE] },
    terms: [],
    match: 'or',
    sort: 'relevance',
    minScore: 1,
    maxItems: 0,
    scanPerRequest: 400,
    dedupeDays: 7,
  };
}

export function notesPaths(notesRoot) {
  return {
    root: notesRoot,
    config: path.join(notesRoot, CONFIG_FILE),
    index: path.join(notesRoot, INDEX_FILE),
  };
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function writeText(file, text) {
  ensureDir(path.dirname(file));
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, file);
}

function normalizeConfig(raw) {
  const fallback = defaultConfig();
  const config = { ...fallback, ...(raw ?? {}) };
  config.window = { ...fallback.window, ...(raw?.window ?? {}) };

  const scopeRaw = raw?.scope && Array.isArray(raw.scope.categories) ? raw.scope.categories : null;
  config.scope = {
    categories: (scopeRaw ?? DEFAULT_SCOPE).map(String).filter((id) => CATEGORY_SET.has(id)),
  };
  if (config.scope.categories.length === 0) config.scope.categories = [...DEFAULT_SCOPE];

  config.terms = Array.isArray(raw?.terms)
    ? [...new Set(raw.terms.map((term) => String(term).trim()).filter(Boolean))].slice(0, 20)
    : [];
  config.match = raw?.match === 'and' ? 'and' : 'or';
  if (!['relevance', 'newest', 'balanced'].includes(config.sort)) config.sort = 'relevance';
  config.version = 7;
  config.minScore = Math.max(0, Number(config.minScore) || 0);
  config.maxItems = Math.max(0, Math.min(300, Number(config.maxItems) || 0));
  config.scanPerRequest = Math.max(50, Math.min(2000, Number(config.scanPerRequest) || 400));
  config.dedupeDays = Math.max(0, Math.min(60, Number(config.dedupeDays) || 7));
  return config;
}

export function loadConfig(notesRoot) {
  const paths = notesPaths(notesRoot);
  const existing = readJson(paths.config);
  const config = normalizeConfig(existing);
  if (!existing || Number(existing.version) !== 7) {
    ensureDir(paths.root);
    writeText(paths.config, `${JSON.stringify(config, null, 2)}\n`);
  }
  return config;
}

export function saveConfig(notesRoot, next) {
  const paths = notesPaths(notesRoot);
  const config = normalizeConfig(next);
  writeText(paths.config, `${JSON.stringify(config, null, 2)}\n`);
  return config;
}

/* ---------- 历史 ---------- */

export function listDays(notesRoot) {
  try {
    return fs
      .readdirSync(notesRoot)
      .map((name) => name.match(DAY_FILE_RE))
      .filter(Boolean)
      .map((match) => match[1])
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

function idsInDayFile(file) {
  const ids = new Set();
  let text = '';
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return ids;
  }
  for (const match of text.matchAll(/arxiv\.org\/abs\/(\d{4}\.\d{4,5})/g)) ids.add(match[1]);
  return ids;
}

export function exportedIds(notesRoot, days, { skipDay } = {}) {
  const ids = new Set();
  for (const day of listDays(notesRoot).filter((item) => item !== skipDay).slice(0, Math.max(0, days))) {
    for (const id of idsInDayFile(path.join(notesRoot, `${day}.md`))) ids.add(id);
  }
  return ids;
}

export function exportedSummary(notesRoot, day) {
  const file = path.join(notesRoot, `${day}.md`);
  let text = '';
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
  const papers = text.match(/^papers:\s*(\d+)/m);
  const at = text.match(/^exported_at:\s*(\S+)/m);
  const scanned = text.match(/^scanned:\s*(\d+)/m);
  return {
    day,
    file,
    papers: papers ? Number(papers[1]) : null,
    scanned: scanned ? Number(scanned[1]) : null,
    exportedAt: at ? at[1] : null,
  };
}

/* ---------- 渲染 ---------- */

function localStamp(date) {
  const local = new Date(date.getTime() + TZ_OFFSET_MS);
  const pad = (value) => String(value).padStart(2, '0');
  return (
    `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}` +
    `T${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}+08:00`
  );
}

function clip(text, max) {
  const value = String(text ?? '').trim();
  if (value.length <= max) return value;
  return `${value.slice(0, max).replace(/\s+\S*$/, '')} …`;
}

export function renderDaily(payload) {
  const { day, window, fetchedAt, papers, stats, label } = payload;
  const lines = [
    '---',
    `date: ${day}`,
    `window: ${localStamp(window.start)} ~ ${localStamp(window.end)}`,
    `exported_at: ${localStamp(fetchedAt)}`,
    `scanned: ${stats?.scanned ?? 0}`,
    `papers: ${papers.length}`,
    `scope: "${String(label ?? '').replace(/"/g, "'")}"`,
    'tags:',
    '  - arxiv',
    '---',
    '',
    `# arXiv 日报 · ${day}`,
    '',
    `> ${label ?? ''}`,
    `> 窗口 ${localStamp(window.start)} → ${localStamp(window.end)}｜扫描 ${stats?.scanned ?? 0} 篇，筛出 ${papers.length} 篇`,
    '',
  ];
  papers.forEach((paper, index) => {
    const authors =
      paper.authors.length > 4
        ? `${paper.authors.slice(0, 4).join('、')} 等 ${paper.authors.length} 人`
        : paper.authors.join('、');
    const links = [`[abs](${paper.absUrl})`, `[pdf](${paper.pdfUrl})`, paper.hasCode ? '有代码' : '']
      .filter(Boolean)
      .join(' · ');
    lines.push(`## ${index + 1}. ${paper.title}`, '');
    lines.push(
      `\`${paper.primary || paper.categories[0] || '—'}\` · ${paper.published.slice(0, 10)} · 得分 ${paper.score} · ${links}`,
      '',
    );
    if ((paper.hits ?? []).length > 0) lines.push(`命中词：${paper.hits.slice(0, 8).join('、')}`, '');
    if (authors) lines.push(`作者：${authors}`, '');
    lines.push(`> ${clip(paper.summary, 700)}`, '');
  });
  return `${lines.join('\n')}\n`;
}

export function renderIndex(entries) {
  const rows = entries
    .slice()
    .sort((a, b) => (a.day < b.day ? 1 : -1))
    .map((entry) => `| [[${entry.day}]] | ${entry.scope || '—'} | ${entry.total} |`);
  return [
    '# arXiv 日报索引',
    '',
    '> 插件自动维护；点日期进当天的日报。',
    '',
    '| 日期 | 范围与检索词 | 篇数 |',
    '| --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

function parseIndexEntries(text) {
  const entries = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const match = line.match(/^\|\s*\[\[(\d{4}-\d{2}-\d{2})\]\]\s*\|\s*([^|]*)\|\s*(\d+)\s*\|$/);
    if (match) entries.push({ day: match[1], scope: match[2].trim(), total: Number(match[3]) });
  }
  return entries;
}

function upsertIndex(notesRoot, entry) {
  const paths = notesPaths(notesRoot);
  let text = '';
  try {
    text = fs.readFileSync(paths.index, 'utf8');
  } catch {
    text = '';
  }
  const entries = parseIndexEntries(text).filter((item) => item.day !== entry.day);
  entries.push(entry);
  writeText(paths.index, renderIndex(entries));
}

export function writeExport(notesRoot, payload) {
  const paths = notesPaths(notesRoot);
  const day = payload.day;
  ensureDir(paths.root);

  const before = idsInDayFile(path.join(paths.root, `${day}.md`));
  writeText(
    path.join(paths.root, `${day}.md`),
    renderDaily({
      day,
      window: payload.window,
      fetchedAt: payload.fetchedAt ?? new Date(),
      stats: payload.stats,
      papers: payload.papers,
      label: payload.label,
    }),
  );
  upsertIndex(notesRoot, {
    day,
    total: payload.papers.length,
    scope: payload.label ?? '',
  });
  return {
    dailyFile: path.join(paths.root, `${day}.md`),
    indexFile: paths.index,
    total: payload.papers.length,
    added: payload.papers.filter((paper) => !before.has(paper.id)).length,
  };
}

export { dayKey };

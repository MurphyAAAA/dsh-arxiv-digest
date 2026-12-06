/**
 * 配置读写与笔记文件落盘。
 * 抓取只暂存在内存；导出才写文件：
 *   <notesRoot>/arxiv_config.json   配置
 *   <notesRoot>/YYYY-MM-DD.md       当天日报
 *   <notesRoot>/index.md            日期索引
 * 去重靠扫描历史日报里的 arXiv 链接，不再另存一份机器数据。
 */
import fs from 'node:fs';
import path from 'node:path';
import { TZ_OFFSET_MS, dayKey, hasCode } from './arxiv.js';
import { scoreGroups } from './score.js';
import { TOPIC_INDEX } from './topics.js';
import { defaultTopics } from './combos.js';

export const CONFIG_FILE = 'arxiv_config.json';
export const INDEX_FILE = 'index.md';
const DAY_FILE_RE = /^(\d{4}-\d{2}-\d{2})\.md$/;

export function defaultConfig() {
  return {
    version: 3,
    window: { mode: 'today', hours: 24, days: 3 },
    minScore: 3,
    maxPerTopic: 20,
    scanPerTopic: 300,
    dedupeDays: 7,
    topics: defaultTopics(),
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

function toWeights(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .map(([key, weight]) => [String(key).trim(), Number(weight) || 1])
      .filter(([key]) => key.length > 0),
  );
}

function normalizeGroups(topic, known) {
  if (Array.isArray(topic?.groups) && topic.groups.length > 0) {
    return topic.groups
      .map((group, index) => ({
        name: String(group?.name ?? `组 ${index + 1}`),
        keywords: toWeights(group?.keywords),
      }))
      .filter((group) => Object.keys(group.keywords).length > 0);
  }
  // 兼容旧配置：keyword 对象 = 单组
  const legacy = toWeights(topic?.keywords);
  if (Object.keys(legacy).length > 0) return [{ name: '', keywords: legacy }];
  if (known) return [{ name: known.name, keywords: { ...known.keywords } }];
  return [];
}

function normalizeConfig(raw, fallback) {
  const config = { ...fallback, ...(raw ?? {}) };
  config.window = { ...fallback.window, ...(raw?.window ?? {}) };
  const topics = Array.isArray(config.topics) && config.topics.length > 0 ? config.topics : fallback.topics;
  config.topics = topics.map((topic, index) => {
    const known = TOPIC_INDEX.get(String(topic?.id ?? ''))?.topic;
    const groups = normalizeGroups(topic, known);
    return {
      id: String(topic?.id || `topic-${index + 1}`),
      name: String(topic?.name || known?.name || `方向 ${index + 1}`),
      groups,
      categories:
        Array.isArray(topic?.categories) && topic.categories.length > 0
          ? topic.categories.map(String)
          : [...(known?.categories ?? [])],
    };
  });
  if ((Number(raw?.version) || 0) < 3) {
    config.version = 3;
    config.minScore = 3;
    config.maxPerTopic = 20;
    config.scanPerTopic = 300;
  }
  config.minScore = Math.max(0, Number(config.minScore) || 0);
  config.maxPerTopic = Math.max(1, Math.min(100, Number(config.maxPerTopic) || 20));
  config.scanPerTopic = Math.max(10, Math.min(500, Number(config.scanPerTopic) || 150));
  config.dedupeDays = Math.max(0, Math.min(60, Number(config.dedupeDays) || 7));
  return config;
}

export function loadConfig(notesRoot) {
  const paths = notesPaths(notesRoot);
  const fallback = defaultConfig();
  const existing = readJson(paths.config);
  const config = normalizeConfig(existing, fallback);
  if (!existing) {
    ensureDir(paths.root);
    writeText(paths.config, `${JSON.stringify(config, null, 2)}\n`);
  }
  return config;
}

export function saveConfig(notesRoot, next) {
  const paths = notesPaths(notesRoot);
  const config = normalizeConfig(next, defaultConfig());
  writeText(paths.config, `${JSON.stringify(config, null, 2)}\n`);
  return config;
}

/* ---------- 历史与去重 ---------- */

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

/** 最近 N 天日报里已经出现过的 arXiv ID。 */
export function exportedIds(notesRoot, days, { skipDay } = {}) {
  const ids = new Set();
  for (const day of listDays(notesRoot).filter((item) => item !== skipDay).slice(0, Math.max(0, days))) {
    for (const id of idsInDayFile(path.join(notesRoot, `${day}.md`))) ids.add(id);
  }
  return ids;
}

/** 某天已导出的摘要（读日报 frontmatter），没有则 null。 */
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

/* ---------- 筛选 ---------- */

export function groupPapers(config, fetchedByTopic, { start }) {
  const chosen = new Map();
  const stats = { scanned: 0, kept: 0, belowThreshold: 0, outsideWindow: 0 };
  for (const topic of config.topics) {
    const bucket = new Map();
    for (const paper of fetchedByTopic.get(topic.id) ?? []) {
      stats.scanned += 1;
      if (new Date(paper.published) < start) {
        stats.outsideWindow += 1;
        continue;
      }
      const scored = scoreGroups(paper, topic.groups);
      if (!scored) {
        stats.belowThreshold += 1;
        continue;
      }
      if (scored.score < config.minScore) {
        stats.belowThreshold += 1;
        continue;
      }
      const candidate = { ...paper, score: scored.score, hits: scored.hits, hasCode: hasCode(paper), topicId: topic.id };
      const previous = bucket.get(paper.id);
      if (!previous || candidate.score > previous.score) bucket.set(paper.id, candidate);
    }
    chosen.set(topic.id, bucket);
  }
  const taken = new Set();
  const groups = [];
  for (const topic of config.topics) {
    const items = [...(chosen.get(topic.id)?.values() ?? [])]
      .filter((paper) => !taken.has(paper.id))
      .sort((a, b) => b.score - a.score || new Date(b.published) - new Date(a.published))
      .slice(0, config.maxPerTopic);
    for (const paper of items) taken.add(paper.id);
    stats.kept += items.length;
    groups.push({ topicId: topic.id, topicName: topic.name, papers: items });
  }
  return { groups, stats };
}

/* ---------- 渲染与落盘 ---------- */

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
  const { day, window, fetchedAt, groups, stats } = payload;
  const total = groups.reduce((sum, group) => sum + group.papers.length, 0);
  const split = groups
    .filter((group) => group.papers.length > 0)
    .map((group) => `${group.topicName} ${group.papers.length}`)
    .join(' · ');
  const lines = [
    '---',
    `date: ${day}`,
    `window: ${localStamp(window.start)} ~ ${localStamp(window.end)}`,
    `exported_at: ${localStamp(fetchedAt)}`,
    `scanned: ${stats?.scanned ?? 0}`,
    `papers: ${total}`,
    '---',
    '',
    `# arXiv 日报 · ${day}`,
    '',
    `> 窗口 ${localStamp(window.start)} → ${localStamp(window.end)}｜扫描 ${stats?.scanned ?? 0} 篇，筛出 ${total} 篇${split ? `｜${split}` : ''}`,
    '',
  ];
  for (const group of groups) {
    if (group.papers.length === 0) continue;
    lines.push(`## ${group.topicName}（${group.papers.length}）`, '');
    group.papers.forEach((paper, index) => {
      const authors =
        paper.authors.length > 4
          ? `${paper.authors.slice(0, 4).join('、')} 等 ${paper.authors.length} 人`
          : paper.authors.join('、');
      const date = paper.published.slice(0, 10);
      const links = [
        `[abs](${paper.absUrl})`,
        `[pdf](${paper.pdfUrl})`,
        paper.hasCode ? '有代码' : '',
      ]
        .filter(Boolean)
        .join(' · ');
      lines.push(`### ${index + 1}. ${paper.title}`, '');
      lines.push(`\`${paper.primary || paper.categories[0] || '—'}\` · ${date} · 得分 ${paper.score} · ${links}`, '');
      if (paper.categories.length > 1) lines.push(`分类：${paper.categories.join(' / ')}`, '');
      lines.push(`**命中**：${paper.hits.slice(0, 8).join('、')}`, '');
      if (authors) lines.push(`**作者**：${authors}`, '');
      lines.push(`> ${clip(paper.summary, 700)}`, '');
    });
  }
  return `${lines.join('\n')}\n`;
}

export function renderIndex(entries) {
  const rows = entries
    .slice()
    .sort((a, b) => (a.day < b.day ? 1 : -1))
    .map((entry) => `| ${entry.day} | ${entry.split || '—'} | ${entry.total} | [查看](${encodeURI(entry.file)}) |`);
  return [
    '# arXiv 日报索引',
    '',
    '> 由 arXiv 日报插件维护，导出时更新对应日期的行。',
    '',
    '| 日期 | 方向分布 | 合计 | 链接 |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

function parseIndexEntries(text) {
  const entries = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const match = line.match(/^\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*([^|]*)\|\s*(\d+)\s*\|\s*([^|]*)\|$/);
    if (match) {
      entries.push({ day: match[1], split: match[2].trim(), total: Number(match[3]), file: `${match[1]}.md` });
    }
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
  entries.push({ ...entry, file: `${entry.day}.md` });
  writeText(paths.index, renderIndex(entries));
}

/** 导出暂存结果：写当天日报 + 更新索引。同一天重复导出以新结果为准。 */
export function writeExport(notesRoot, payload) {
  const paths = notesPaths(notesRoot);
  const day = payload.day;
  ensureDir(paths.root);

  const before = idsInDayFile(path.join(paths.root, `${day}.md`));
  const total = payload.groups.reduce((sum, group) => sum + group.papers.length, 0);
  writeText(
    path.join(paths.root, `${day}.md`),
    renderDaily({
      day,
      window: payload.window,
      fetchedAt: payload.fetchedAt ?? new Date(),
      stats: payload.stats,
      groups: payload.groups,
    }),
  );
  upsertIndex(notesRoot, {
    day,
    total,
    split: payload.groups
      .filter((group) => group.papers.length > 0)
      .map((group) => `${group.topicName} ${group.papers.length}`)
      .join(' · '),
  });
  const added = payload.groups
    .flatMap((group) => group.papers)
    .filter((paper) => !before.has(paper.id)).length;
  return {
    dailyFile: path.join(paths.root, `${day}.md`),
    indexFile: paths.index,
    total,
    added,
  };
}

export { dayKey };

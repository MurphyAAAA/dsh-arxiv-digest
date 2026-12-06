/**
 * 配置读写与笔记文件落盘。
 * 笔记目录结构：
 *   <notesRoot>/arxiv_config.json
 *   <notesRoot>/index.md
 *   <notesRoot>/2026-12-06.md
 *   <notesRoot>/_候选/2026-12-06.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { dayKey, hasCode, scorePaper, TZ_OFFSET_MS } from './arxiv.js';

export const CONFIG_FILE = 'arxiv_config.json';
export const INDEX_FILE = 'index.md';
export const CANDIDATE_DIR = '_候选';

const DEFAULT_TOPICS = [
  {
    id: 'ai',
    name: 'AI / 大模型',
    categories: ['cs.CL', 'cs.AI', 'cs.LG'],
    keywords: {
      'large language model': 3,
      'language model': 2,
      llm: 3,
      agentic: 3,
      'ai agent': 3,
      agent: 1,
      'reasoning model': 3,
      'chain-of-thought': 2,
      'test-time': 2,
      'reinforcement learning': 1,
      rlhf: 2,
      dpo: 2,
      'mixture of experts': 2,
      'long context': 3,
      'retrieval-augmented': 2,
      rag: 1,
      multimodal: 1,
      'vision-language': 2,
      'tool use': 2,
      mcp: 2,
      'code generation': 2,
      interpretability: 2,
      hallucination: 2,
      alignment: 1,
      safety: 1,
      'scaling law': 3,
      'world model': 2,
      distillation: 1,
      quantization: 1,
      benchmark: 1,
      evaluation: 1,
    },
  },
  {
    id: 'bci',
    name: 'BCI / 神经解码',
    categories: ['q-bio.NC', 'eess.SP', 'cs.HC', 'cs.NE'],
    keywords: {
      'brain-computer interface': 5,
      'brain-machine interface': 5,
      'brain computer interface': 5,
      'neural decoding': 4,
      decoding: 1,
      neuroprosthetic: 4,
      'neural prosthesis': 4,
      'speech decoding': 5,
      'imagined speech': 5,
      'brain-to-text': 5,
      electrocorticography: 4,
      ecog: 4,
      intracortical: 4,
      ieeg: 4,
      eeg: 3,
      'spike sorting': 3,
      'electrode array': 3,
      'neural interface': 4,
      'neural signal': 3,
      'motor imagery': 4,
      neurofeedback: 2,
      'fmri decoding': 3,
      'brain stimulation': 2,
    },
  },
];

export function defaultConfig() {
  return {
    version: 1,
    window: { mode: 'today', hours: 24, days: 3 },
    minScore: 4,
    maxPerTopic: 15,
    scanPerTopic: 120,
    dedupeDays: 7,
    topics: DEFAULT_TOPICS.map((topic) => ({
      ...topic,
      categories: [...topic.categories],
      keywords: { ...topic.keywords },
    })),
  };
}

export function notesPaths(notesRoot) {
  return {
    root: notesRoot,
    config: path.join(notesRoot, CONFIG_FILE),
    index: path.join(notesRoot, INDEX_FILE),
    candidates: path.join(notesRoot, CANDIDATE_DIR),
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

function normalizeConfig(raw, fallback) {
  const config = { ...fallback, ...(raw ?? {}) };
  config.window = { ...fallback.window, ...(raw?.window ?? {}) };
  if (!Array.isArray(config.topics) || config.topics.length === 0) {
    config.topics = fallback.topics;
  }
  config.topics = config.topics.map((topic, index) => ({
    id: String(topic?.id || `topic-${index + 1}`),
    name: String(topic?.name || `领域 ${index + 1}`),
    categories: Array.isArray(topic?.categories) ? topic.categories.map(String) : [],
    keywords:
      topic?.keywords && typeof topic.keywords === 'object' && !Array.isArray(topic.keywords)
        ? Object.fromEntries(
            Object.entries(topic.keywords).map(([key, value]) => [key, Number(value) || 1]),
          )
        : {},
  }));
  config.minScore = Math.max(0, Number(config.minScore) || 0);
  config.maxPerTopic = Math.max(1, Math.min(100, Number(config.maxPerTopic) || 15));
  config.scanPerTopic = Math.max(10, Math.min(500, Number(config.scanPerTopic) || 120));
  config.dedupeDays = Math.max(0, Math.min(60, Number(config.dedupeDays) || 7));
  return config;
}

/** 读取配置；不存在时按默认值（并尽量沿用旧脚本的 topics）创建。 */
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

/* ---------- 抓取与筛选 ---------- */

/** 历史出现过的 arXiv ID（最近 N 天的候选文件）。 */
export function seenIds(notesRoot, days, { skipDay } = {}) {
  const dir = notesPaths(notesRoot).candidates;
  const seen = new Set();
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((name) => name.endsWith('.json'));
  } catch {
    return seen;
  }
  files.sort().reverse();
  for (const name of files.slice(0, Math.max(0, days))) {
    if (skipDay && name === `${skipDay}.json`) continue;
    const payload = readJson(path.join(dir, name));
    for (const group of payload?.groups ?? []) {
      for (const paper of group.papers ?? []) {
        if (paper?.id) seen.add(paper.id);
      }
    }
  }
  return seen;
}

export function readCandidates(notesRoot, day) {
  return readJson(path.join(notesPaths(notesRoot).candidates, `${day}.json`));
}

export function groupPapers(config, fetchedByTopic, { start, seen }) {
  const chosen = new Map();
  const stats = { scanned: 0, matched: 0, skippedOld: 0, skippedSeen: 0, skippedScore: 0 };
  for (const topic of config.topics) {
    const bucket = new Map();
    for (const paper of fetchedByTopic.get(topic.id) ?? []) {
      stats.scanned += 1;
      if (new Date(paper.published) < start) {
        stats.skippedOld += 1;
        continue;
      }
      if (seen.has(paper.id)) {
        stats.skippedSeen += 1;
        continue;
      }
      const { score, hits } = scorePaper(paper, topic.keywords);
      if (score < config.minScore) {
        stats.skippedScore += 1;
        continue;
      }
      const candidate = { ...paper, score, hits, hasCode: hasCode(paper), topicId: topic.id };
      const previous = bucket.get(paper.id);
      if (!previous || score > previous.score) bucket.set(paper.id, candidate);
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
    stats.matched += items.length;
    groups.push({ topicId: topic.id, topicName: topic.name, papers: items });
  }
  return { groups, stats };
}

/* ---------- 落盘 ---------- */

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
  const split = groups.map((group) => `${group.topicName} ${group.papers.length}`).join(' · ');
  const lines = [
    '---',
    `date: ${day}`,
    `window: ${localStamp(window.start)} ~ ${localStamp(window.end)}`,
    `fetched_at: ${localStamp(fetchedAt)}`,
    `scanned: ${stats.scanned}`,
    `matched: ${total}`,
    `topics: [${groups.map((group) => group.topicId).join(', ')}]`,
    '---',
    '',
    `# arXiv 日报 · ${day}`,
    '',
    `> 窗口 ${localStamp(window.start)} → ${localStamp(window.end)}｜扫描 ${stats.scanned} 篇，命中 ${total} 篇｜${split}`,
    '',
  ];
  for (const group of groups) {
    lines.push(`## ${group.topicName}（${group.papers.length}）`, '');
    if (group.papers.length === 0) {
      lines.push('这个窗口内没有达到阈值的论文。', '');
      continue;
    }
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
      lines.push(
        `\`${paper.primary || paper.categories[0] || '—'}\` · ${date} · 得分 ${paper.score} · ${links}`,
        '',
      );
      if (paper.categories.length > 1) {
        lines.push(`分类：${paper.categories.join(' / ')}`, '');
      }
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
    .map(
      (entry) =>
        `| ${entry.day} | ${entry.split} | ${entry.total} | [查看](${encodeURI(entry.file)}) |`,
    );
  return [
    '# arXiv 日报索引',
    '',
    '> 由 arXiv 日报插件自动维护，最近一次刷新会更新对应日期的行。',
    '',
    '| 日期 | 领域分布 | 合计 | 链接 |',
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
      entries.push({
        day: match[1],
        split: match[2].trim(),
        total: Number(match[3]),
        file: `${match[1]}.md`,
      });
    }
  }
  return entries;
}

export function upsertIndex(notesRoot, entry) {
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

export function persistRun(notesRoot, payload) {
  const paths = notesPaths(notesRoot);
  const day = payload.day;
  ensureDir(paths.root);
  ensureDir(paths.candidates);
  writeText(
    path.join(paths.candidates, `${day}.json`),
    `${JSON.stringify(
      {
        day,
        generatedAt: payload.fetchedAt.toISOString(),
        window: { start: payload.window.start.toISOString(), end: payload.window.end.toISOString() },
        stats: payload.stats,
        groups: payload.groups.map((group) => ({
          topicId: group.topicId,
          topicName: group.topicName,
          papers: group.papers,
        })),
      },
      null,
      2,
    )}\n`,
  );
  writeText(path.join(paths.root, `${day}.md`), renderDaily(payload));
  const total = payload.groups.reduce((sum, group) => sum + group.papers.length, 0);
  upsertIndex(notesRoot, {
    day,
    total,
    split: payload.groups.map((group) => `${group.topicName} ${group.papers.length}`).join(' · '),
  });
  return {
    dailyFile: path.join(paths.root, `${day}.md`),
    candidateFile: path.join(paths.candidates, `${day}.json`),
    indexFile: paths.index,
  };
}

export function listDays(notesRoot) {
  const dir = notesPaths(notesRoot).candidates;
  try {
    return fs
      .readdirSync(dir)
      .filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name))
      .map((name) => name.slice(0, 10))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

export { dayKey };

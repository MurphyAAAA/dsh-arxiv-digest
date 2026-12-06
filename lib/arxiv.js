/**
 * arXiv API 抓取、解析、打分。只用 Node 标准库。
 */
import https from 'node:https';

const API = 'https://export.arxiv.org/api/query';
const UA = 'dsh-arxiv-digest/0.1 (personal research digest)';
const CODE_RE =
  /github\.com|gitlab\.com|huggingface\.co|code (?:is|will be) (?:publicly )?(?:available|released)|open[- ]source|源代码/iu;
const ID_RE = /(\d{4}\.\d{4,5})/;

/** 北京时间固定 +08:00（无夏令时）。 */
export const TZ_OFFSET_MS = 8 * 60 * 60 * 1000;

export function clean(text) {
  return String(text ?? '')
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function decodeEntities(text) {
  return String(text ?? '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, '&');
}

/** 当天 00:00（北京时间）对应的 UTC 时刻。 */
export function startOfToday(now = new Date()) {
  const local = new Date(now.getTime() + TZ_OFFSET_MS);
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - TZ_OFFSET_MS,
  );
}

export function dayKey(date = new Date()) {
  const local = new Date(date.getTime() + TZ_OFFSET_MS);
  const y = local.getUTCFullYear();
  const m = String(local.getUTCMonth() + 1).padStart(2, '0');
  const d = String(local.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 把配置里的窗口换算成 [start, end]。 */
export function resolveWindow(window, now = new Date()) {
  const end = now;
  const mode = window?.mode ?? 'today';
  if (mode === 'last24h') {
    return { start: new Date(end.getTime() - 24 * 3600 * 1000), end, label: '最近 24 小时' };
  }
  if (mode === 'hours') {
    const hours = Math.max(1, Math.min(168, Number(window?.hours) || 24));
    return { start: new Date(end.getTime() - hours * 3600 * 1000), end, label: `最近 ${hours} 小时` };
  }
  if (mode === 'days') {
    const days = Math.max(1, Math.min(30, Number(window?.days) || 3));
    return { start: new Date(end.getTime() - days * 24 * 3600 * 1000), end, label: `最近 ${days} 天` };
  }
  return { start: startOfToday(end), end, label: '今天 00:00 起' };
}

function get(url, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': UA, Accept: 'application/atom+xml' } }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 400) {
          reject(new Error(`arXiv 返回 HTTP ${res.statusCode}`));
          return;
        }
        resolve(Buffer.concat(chunks).toString('utf8'));
      });
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('arXiv 请求超时')));
    req.on('error', reject);
  });
}

function field(block, tag) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return match ? decodeEntities(match[1]) : '';
}

function attrAll(block, tag, name) {
  const out = [];
  const re = new RegExp(`<${tag}\\b[^>]*\\b${name}="([^"]*)"[^>]*>`, 'gi');
  let match;
  while ((match = re.exec(block))) out.push(decodeEntities(match[1]));
  return out;
}

export function parseFeed(xml) {
  const papers = [];
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  for (const block of entries) {
    const rawId = field(block, 'id');
    const idMatch = rawId.match(ID_RE);
    if (!idMatch) continue;
    const id = idMatch[1];
    const published = field(block, 'published');
    const publishedAt = published ? new Date(published) : new Date();
    const authors = (block.match(/<author>[\s\S]*?<\/author>/g) ?? [])
      .map((author) => clean(field(author, 'name')))
      .filter(Boolean);
    const categories = attrAll(block, 'category', 'term');
    const primaryMatch = block.match(/<arxiv:primary_category[^>]*\bterm="([^"]*)"/i);
    papers.push({
      id,
      title: clean(field(block, 'title')),
      summary: clean(field(block, 'summary')),
      published: Number.isNaN(publishedAt.getTime()) ? new Date().toISOString() : publishedAt.toISOString(),
      updated: field(block, 'updated'),
      authors,
      categories: [...new Set(categories)],
      primary: primaryMatch ? decodeEntities(primaryMatch[1]) : categories[0] ?? '',
      comment: clean(field(block, 'arxiv:comment')),
      absUrl: `https://arxiv.org/abs/${id}`,
      pdfUrl: `https://arxiv.org/pdf/${id}`,
    });
  }
  return papers;
}

export function scorePaper(paper, keywords) {
  const title = paper.title.toLowerCase();
  const summary = paper.summary.toLowerCase();
  let score = 0;
  const hits = [];
  for (const [keyword, weight] of Object.entries(keywords ?? {})) {
    const needle = String(keyword).toLowerCase().trim();
    if (!needle) continue;
    const w = Number(weight) || 1;
    if (title.includes(needle)) {
      score += 2 * w;
      hits.push(`${keyword}（题）`);
    } else if (summary.includes(needle)) {
      score += w;
      hits.push(keyword);
    }
  }
  return { score, hits };
}

export function hasCode(paper) {
  return CODE_RE.test(`${paper.summary} ${paper.comment}`);
}

/** arXiv 的时间戳格式：YYYYMMDDHHMM（UTC）。 */
function arxivStamp(date) {
  const d = new Date(date.getTime());
  const pad = (value) => String(value).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}`;
}

/** 从方向的关键词组里挑出检索词（按权重排序，最多 10 个）。 */
function searchTerms(topic) {
  const seen = new Set();
  const terms = [];
  for (const group of topic.groups ?? []) {
    for (const [keyword, weight] of Object.entries(group.keywords ?? {})) {
      const term = String(keyword).trim().replace(/"/g, '');
      if (term.length < 3 || seen.has(term.toLowerCase())) continue;
      seen.add(term.toLowerCase());
      terms.push({ term, weight: Number(weight) || 1 });
    }
  }
  return terms
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 10)
    .map((item) => item.term);
}

/** 抓一个方向：分类范围 + 关键词检索 + 提交时间窗口。 */
export async function fetchTopic(topic, { maxResults = 200, start, end, signal } = {}) {
  const cats = (topic.categories ?? []).filter(Boolean);
  const terms = searchTerms(topic);
  if (cats.length === 0 && terms.length === 0) return [];
  let query = cats.length > 0 ? cats.map((cat) => `cat:${cat}`).join(' OR ') : '';
  if (terms.length > 0) {
    const clause = terms.map((term) => `all:"${term}"`).join(' OR ');
    query = query ? `(${query}) AND (${clause})` : `(${clause})`;
  }
  if (start && end) {
    query = `(${query}) AND submittedDate:[${arxivStamp(start)} TO ${arxivStamp(end)}]`;
  }
  const url =
    `${API}?search_query=${encodeURIComponent(query)}` +
    `&start=0&max_results=${Math.min(500, Math.max(1, maxResults))}` +
    '&sortBy=submittedDate&sortOrder=descending';
  const xml = await get(url, 60000);
  if (signal?.aborted) throw new Error('已取消');
  return parseFeed(xml);
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * arXiv API 抓取与解析。只用 Node 标准库。
 */
import https from 'node:https';

const API = 'https://export.arxiv.org/api/query';
const UA = 'dsh-arxiv-digest/0.4 (personal research digest)';
const CODE_RE =
  /github\.com|gitlab\.com|huggingface\.co|code (?:is|will be) (?:publicly )?(?:available|released)|open[- ]source/iu;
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
  if (mode === 'lastBatch') {
    // arXiv 每天美东 20:00（UTC 次日 01:00）公布一批，周六周日不公布
    // 实测：arXiv 只在周一~周五（美东周日晚~周四晚）出批次。
    // 周一要回溯到上周五，周日回溯到周五，其余回溯一天。
    const weekday = now.getUTCDay();
    const backDays = weekday === 1 ? 3 : weekday === 0 ? 2 : 1;
    const candidate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - backDays,
        1,
        0,
        0,
      ),
    );
    return { start: candidate, end, label: '上一批公告以来' };
  }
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

/** arXiv 的时间戳格式：YYYYMMDDHHMM（UTC）。 */
export function arxivStamp(date) {
  const d = new Date(date.getTime());
  const pad = (value) => String(value).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}`;
}

const NETWORK_HINT =
  '连不上 arXiv（TLS 连接被断开）。常见原因：查询过长被服务器拒绝、代理/网络抖动；稍后重试或减少所选方向。';

async function getOnce(url, timeoutMs, signal) {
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
    if (signal) {
      const abort = () => req.destroy(new Error('已取消'));
      if (signal.aborted) abort();
      else signal.addEventListener('abort', abort, { once: true });
    }
    req.on('error', reject);
  });
}

async function get(url, timeoutMs = 30000, attempts = 2, signal) {
  let last;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await getOnce(url, timeoutMs, signal);
    } catch (error) {
      last = error;
      const message = String(error?.message ?? error);
      if (signal?.aborted || /已取消/.test(message)) throw error;
      // 4xx 是查询本身的问题，重试也没用
      if (/HTTP 4\d\d/.test(message)) throw new Error(`arXiv 拒绝了这次查询（${message}）。检查检索词是否有非法字符。`);
      const transient = /socket disconnect|ECONNRESET|ETIMEDOUT|TLS|EPIPE|EAI_AGAIN|hang up/i.test(message);
      if (!transient || attempt === attempts) break;
      await new Promise((resolve) => setTimeout(resolve, 1200 * attempt));
    }
  }
  const message = String(last?.message ?? last);
  const error = new Error(
    /socket disconnect|ECONNRESET|TLS|EPIPE|hang up/i.test(message) ? NETWORK_HINT : message,
  );
  error.cause = last;
  throw error;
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

export function hasCode(paper) {
  return CODE_RE.test(`${paper.summary} ${paper.comment}`);
}

/** 按完整 query 抓一页（窗口已经写进 query）。 */
export async function fetchSearch(query, { maxResults = 400, signal } = {}) {
  const url =
    `${API}?search_query=${encodeURIComponent(query)}` +
    `&start=0&max_results=${Math.min(1000, Math.max(1, maxResults))}` +
    '&sortBy=submittedDate&sortOrder=descending';
  return parseFeed(await get(url, 30000, 2, signal));
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

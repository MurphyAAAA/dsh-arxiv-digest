/**
 * 检索：范围（arXiv 分类）+ 检索词（你勾的词）。
 * 你勾的是什么词，就原样按 all:"词" 去搜；勾分类就是浏览该分类。
 */
import { arxivStamp } from './arxiv.js';

const MAX_TERMS = 20;
const MAX_QUERY_CHARS = 5000;

function stamp(date) {
  return arxivStamp(date);
}

export function buildQueries(scope, terms, match, window, { perCategory = 200 } = {}) {
  const categories = (scope ?? []).filter(Boolean);
  const all = (terms ?? [])
    .map((term) => String(term).trim().replace(/"/g, ''))
    .filter((term) => term.length >= 2);
  const cleaned = all.filter((term) => /[a-z0-9]/i.test(term)).slice(0, MAX_TERMS);
  const skipped = all.filter((term) => !/[a-z0-9]/i.test(term));
  if (categories.length === 0) return null;

  const range =
    window?.start && window?.end
      ? ` AND submittedDate:[${stamp(window.start)} TO ${stamp(window.end)}]`
      : '';
  const withTerms = cleaned.length > 0;
  const termClause =
    cleaned.length === 0
      ? ''
      : cleaned.length === 1
        ? `all:"${cleaned[0]}"`
        : match === 'and'
          ? cleaned.map((term) => `all:"${term}"`).join(' AND ')
          : cleaned.map((term) => `all:"${term}"`).join(' OR ');

  const queries = [];
  for (const category of categories) {
    let query = `cat:${category}`;
    if (withTerms) query = `(${query}) AND (${termClause})`;
    query = `(${query}${range})`;
    if (query.length > MAX_QUERY_CHARS) {
      query = `(cat:${category}${range})`;
    }
    queries.push({ category, query, maxResults: perCategory });
  }
  return { queries, categories, terms: cleaned, skipped, match: match === 'and' ? 'and' : 'or', withTerms };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(text, needle) {
  if (needle.length > 4) return text.includes(needle);
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}([^a-z0-9]|$)`, 'i').test(text);
}

function scoreTerms(paper, terms) {
  const title = paper.title.toLowerCase();
  const summary = paper.summary.toLowerCase();
  let score = 0;
  const hits = [];
  for (const term of terms) {
    const needle = term.toLowerCase();
    if (containsTerm(title, needle)) {
      score += 2;
      hits.push(`${term}（题）`);
    } else if (containsTerm(summary, needle)) {
      score += 1;
      hits.push(term);
    }
  }
  return { score, hits };
}

export function rankPapers(
  papers,
  { terms = [], match = 'or', minScore = 0, sort = 'relevance', maxItems = 0, now = new Date() } = {},
) {
  const cleaned = (terms ?? []).map((term) => String(term).trim()).filter((term) => term.length >= 2);
  const out = [];
  for (const paper of papers) {
    const { score, hits } = scoreTerms(paper, cleaned);
    if (cleaned.length > 0) {
      if (match === 'and' && hits.length < cleaned.length) continue;
      if (minScore > 0 && score < minScore) continue;
    }
    out.push({ ...paper, score, hits });
  }

  const ageHours = (paper) => Math.max(0, (now.getTime() - new Date(paper.published).getTime()) / 3600000);
  const byDate = (a, b) => new Date(b.published) - new Date(a.published);

  if (cleaned.length === 0) {
    out.sort(byDate);
  } else if (sort === 'newest') {
    out.sort((a, b) => byDate(a, b) || b.score - a.score);
  } else if (sort === 'balanced') {
    out.sort((a, b) => {
      const ra = a.score * (1 + Math.max(0, 1 - ageHours(a) / 72));
      const rb = b.score * (1 + Math.max(0, 1 - ageHours(b) / 72));
      return rb - ra || byDate(a, b);
    });
  } else {
    out.sort((a, b) => b.score - a.score || byDate(a, b));
  }
  return maxItems > 0 ? out.slice(0, maxItems) : out;
}

export function scopeLabel(categories) {
  return categories.length === 0 ? '未选择范围' : categories.join(', ');
}

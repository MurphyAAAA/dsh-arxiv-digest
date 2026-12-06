/**
 * 由「方向选择」构造检索式、打分、排序。
 * 方向内部：命中任意关键词即算命中该方向。
 * 方向之间：selection.mode = 'and'（都要满足）或 'or'（任一即可）。
 */
import { FACET_INDEX } from './catalog.js';
import { arxivStamp } from './arxiv.js';

const MAX_TERMS_PER_FACET = 8;

export function selectedFacets(selection) {
  return (selection?.facets ?? [])
    .map((id) => FACET_INDEX.get(id)?.facet)
    .filter(Boolean);
}

function facetTerms(facet) {
  return Object.entries(facet.keywords ?? {})
    .map(([keyword, weight]) => ({ keyword: String(keyword).trim().replace(/"/g, ''), weight: Number(weight) || 1 }))
    .filter((item) => item.keyword.length >= 2)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, MAX_TERMS_PER_FACET);
}

/** 检索式：分类范围 + 方向词（并集）+ 提交时间窗。 */
export function buildQuery(selection, window) {
  const facets = selectedFacets(selection).filter((facet) => facetTerms(facet).length > 0);
  if (facets.length === 0) return null;

  const categories = [...new Set(facets.flatMap((facet) => facet.categories ?? []))];
  const catClause = categories.map((cat) => `cat:${cat}`).join(' OR ');
  const facetClauses = facets.map((facet) => {
    const terms = facetTerms(facet).map((item) => `all:"${item.keyword}"`);
    return `(${terms.join(' OR ')})`;
  });
  // 检索阶段一律取并集（多抓），「都要满足」在本地打分时再收紧；
  // 否则 arXiv 的查询级 AND 会先把候选集筛空。
  const keywordClause = `(${facetClauses.join(' OR ')})`;

  let query = catClause ? `(${catClause}) AND ${keywordClause}` : keywordClause;
  if (window?.start && window?.end) {
    query = `(${query}) AND submittedDate:[${arxivStamp(window.start)} TO ${arxivStamp(window.end)}]`;
  }
  return { query, facets };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 短缩写（erp/asr/eeg…）必须整词匹配，否则会命中 interpolants 里的 "erp"。 */
function containsTerm(text, needle) {
  if (needle.length > 4) return text.includes(needle);
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}([^a-z0-9]|$)`, 'i').test(text);
}

function scoreFacet(paper, facet) {
  const title = paper.title.toLowerCase();
  const summary = paper.summary.toLowerCase();
  let score = 0;
  const hits = [];
  for (const [keyword, weight] of Object.entries(facet.keywords ?? {})) {
    const needle = String(keyword).toLowerCase().trim();
    if (!needle) continue;
    const w = Number(weight) || 1;
    if (containsTerm(title, needle)) {
      score += 2 * w;
      hits.push(`${keyword}（题）`);
    } else if (containsTerm(summary, needle)) {
      score += w;
      hits.push(keyword);
    }
  }
  return { score, hits };
}

/**
 * 给论文打分并筛选。
 * 返回 [{...paper, score, hits, facets: [{id,name,score}]}]
 */
export function rankPapers(papers, selection, { minScore = 3, sort = 'relevance', maxItems = 60, now = new Date() } = {}) {
  const facets = selectedFacets(selection);
  const mode = selection?.mode === 'or' ? 'or' : 'and';
  const out = [];
  for (const paper of papers) {
    const matched = [];
    let total = 0;
    const hits = [];
    for (const facet of facets) {
      const { score, hits: facetHits } = scoreFacet(paper, facet);
      if (score <= 0) continue;
      matched.push({ id: facet.id, name: facet.name, score });
      total += score;
      if (facets.length > 1) {
        for (const hit of facetHits) hits.push(`${facet.name}·${hit}`);
      } else {
        hits.push(...facetHits);
      }
    }
    if (matched.length === 0) continue;
    if (mode === 'and' && matched.length < facets.length) continue;
    if (total < minScore) continue;
    out.push({ ...paper, score: total, hits, facets: matched });
  }

  const ageHours = (paper) => {
    const published = new Date(paper.published).getTime();
    return Math.max(0, (now.getTime() - published) / 3600000);
  };

  if (sort === 'newest') {
    out.sort((a, b) => new Date(b.published) - new Date(a.published) || b.score - a.score);
  } else if (sort === 'balanced') {
    out.sort((a, b) => {
      const rankA = a.score * (1 + Math.max(0, 1 - ageHours(a) / 72));
      const rankB = b.score * (1 + Math.max(0, 1 - ageHours(b) / 72));
      return rankB - rankA || new Date(b.published) - new Date(a.published);
    });
  } else {
    out.sort((a, b) => b.score - a.score || new Date(b.published) - new Date(a.published));
  }
  return out.slice(0, maxItems);
}

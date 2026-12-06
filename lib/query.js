/**
 * 由「选择节点」构造检索式、打分、排序。
 * 节点可以是任意层级：学科 / 领域 / 分组 / 方向。
 * 选了上层节点时按分类浏览（不做关键词筛选），只选方向时按关键词筛。
 */
import { CATALOG, FACET_INDEX } from './catalog.js';
import { groupOf } from './groups.js';
import { arxivStamp } from './arxiv.js';

const MAX_TERMS_PER_FACET = 8;
const MAX_TERMS_TOTAL = 40;
const MAX_QUERY_CHARS = 5000;

const DISCIPLINE_INDEX = new Map(CATALOG.map((discipline) => [discipline.id, discipline]));
const AREA_INDEX = new Map();
for (const discipline of CATALOG) {
  for (const area of discipline.areas) AREA_INDEX.set(area.id, { area, discipline });
}

export function areaIndex() {
  return AREA_INDEX;
}

/** 解析一个节点 id，返回它的层级与包含的方向。 */
export function resolveNode(id) {
  const raw = String(id ?? '');
  if (raw.startsWith('d:')) {
    const discipline = DISCIPLINE_INDEX.get(raw.slice(2));
    if (!discipline) return null;
    return {
      id: raw,
      level: 'discipline',
      name: discipline.name,
      facets: discipline.areas.flatMap((area) => area.facets),
    };
  }
  if (raw.startsWith('a:')) {
    const entry = AREA_INDEX.get(raw.slice(2));
    if (!entry) return null;
    return { id: raw, level: 'area', name: entry.area.name, facets: entry.area.facets };
  }
  if (raw.startsWith('g:')) {
    const rest = raw.slice(2);
    const split = rest.indexOf('|');
    if (split < 0) return null;
    const areaId = rest.slice(0, split);
    const groupName = rest.slice(split + 1);
    const entry = AREA_INDEX.get(areaId);
    if (!entry) return null;
    const facets = entry.area.facets.filter((facet) => groupOf(facet.id) === groupName);
    if (facets.length === 0) return null;
    return { id: raw, level: 'group', name: `${entry.area.name} · ${groupName}`, facets };
  }
  const entry = FACET_INDEX.get(raw);
  if (!entry) return null;
  return { id: raw, level: 'facet', name: entry.facet.name, facets: [entry.facet] };
}

export function resolveSelection(selection) {
  const ids = selection?.nodes ?? [];
  const nodes = ids.map(resolveNode).filter(Boolean);
  const seen = new Set();
  const facets = [];
  const categories = new Set();
  for (const node of nodes) {
    for (const facet of node.facets) {
      if (seen.has(facet.id)) continue;
      seen.add(facet.id);
      facets.push(facet);
      for (const category of facet.categories ?? []) categories.add(category);
    }
  }
  const broad = nodes.some((node) => node.level !== 'facet');
  return { nodes, facets, categories, broad };
}

function facetTerms(facet) {
  return Object.entries(facet.keywords ?? {})
    .map(([keyword, weight]) => ({ keyword: String(keyword).trim().replace(/"/g, ''), weight: Number(weight) || 1 }))
    .filter((item) => item.keyword.length >= 2)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, MAX_TERMS_PER_FACET);
}

function collectTerms(facets) {
  const seen = new Set();
  const terms = [];
  for (const facet of facets) {
    for (const item of facetTerms(facet)) {
      const key = item.keyword.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      terms.push(item);
    }
  }
  return terms.sort((a, b) => b.weight - a.weight).slice(0, MAX_TERMS_TOTAL).map((item) => item.keyword);
}

/** 检索式：分类范围 +（可选）方向词 + 提交时间窗。 */
export function buildQuery(selection, window, { keywordFilter = true } = {}) {
  const { facets, categories, broad } = resolveSelection(selection);
  if (categories.size === 0) return null;

  const catClause = [...categories].map((cat) => `cat:${cat}`).join(' OR ');
  const useKeywords = keywordFilter && !broad && facets.length > 0 && facets.length <= 8;
  const terms = useKeywords ? collectTerms(facets) : [];

  const range = window?.start && window?.end
    ? ` AND submittedDate:[${arxivStamp(window.start)} TO ${arxivStamp(window.end)}]`
    : '';

  const build = (withTerms) => {
    let query = `(${catClause})`;
    if (withTerms && terms.length > 0) {
      query = `(${query}) AND (${terms.map((term) => `all:"${term}"`).join(' OR ')})`;
    }
    return `${query}${range}`;
  };

  let query = build(true);
  let droppedTerms = false;
  if (query.length > MAX_QUERY_CHARS) {
    query = build(false);
    droppedTerms = terms.length > 0;
  }
  return {
    query,
    broad,
    useKeywords: useKeywords && !droppedTerms,
    droppedTerms,
    facetCount: facets.length,
    categoryCount: categories.size,
    termCount: useKeywords && !droppedTerms ? terms.length : 0,
  };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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
 * 打分并筛选。
 * keywordFilter=true：按方向关键词过滤（AND/OR 语义）。
 * keywordFilter=false：不筛，只标注命中，全部返回。
 */
export function rankPapers(
  papers,
  selection,
  { keywordFilter = true, minScore = 3, sort = 'relevance', maxItems = 60, now = new Date() } = {},
) {
  const { facets, broad } = resolveSelection(selection);
  const mode = selection?.mode === 'or' ? 'or' : 'and';
  const filter = keywordFilter && !broad && facets.length > 0;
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
    if (filter) {
      if (matched.length === 0) continue;
      if (mode === 'and' && matched.length < facets.length) continue;
      if (total < minScore) continue;
    }
    out.push({ ...paper, score: total, hits, facets: matched, filtered: filter });
  }

  const ageHours = (paper) => Math.max(0, (now.getTime() - new Date(paper.published).getTime()) / 3600000);

  const byDate = (a, b) => new Date(b.published) - new Date(a.published);
  if (!filter) {
    out.sort(byDate);
  } else if (sort === 'newest') {
    out.sort((a, b) => byDate(a, b) || b.score - a.score);
  } else if (sort === 'balanced') {
    out.sort((a, b) => {
      const rankA = a.score * (1 + Math.max(0, 1 - ageHours(a) / 72));
      const rankB = b.score * (1 + Math.max(0, 1 - ageHours(b) / 72));
      return rankB - rankA || byDate(a, b);
    });
  } else {
    out.sort((a, b) => b.score - a.score || byDate(a, b));
  }
  return out.slice(0, maxItems);
}

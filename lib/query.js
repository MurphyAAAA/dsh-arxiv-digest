/**
 * 由「选择节点」构造检索式、打分、排序。
 * 节点可以是学科 / 领域 / 方向（任意层级）：
 *   - 选了上层节点 → 按分类浏览，不做关键词筛选
 *   - 只选方向 → 按关键词筛选（AND / OR）
 * 每个节点单独发一次请求，避免大类目把小类目挤掉。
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

/** 解析一个节点 id，返回层级与包含的方向。 */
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
    const entry = AREA_INDEX.get(rest.slice(0, split));
    if (!entry) return null;
    const facets = entry.area.facets.filter((facet) => groupOf(facet.id) === rest.slice(split + 1));
    if (facets.length === 0) return null;
    return { id: raw, level: 'group', name: `${entry.area.name} · ${rest.slice(split + 1)}`, facets };
  }
  const entry = FACET_INDEX.get(raw);
  if (!entry) return null;
  return { id: raw, level: 'facet', name: entry.facet.name, facets: [entry.facet] };
}

export function resolveSelection(selection, overrides) {
  const ids = selection?.nodes ?? [];
  const nodes = ids.map(resolveNode).filter(Boolean).map((node) => {
    if (!overrides) return node;
    const facets = node.facets.map((facet) => {
      const custom = overrides[facet.id];
      if (!custom || Object.keys(custom).length === 0) return facet;
      return { ...facet, keywords: { ...custom } };
    });
    return { ...node, facets };
  });
  const seen = new Set();
  const facets = [];
  for (const node of nodes) {
    for (const facet of node.facets) {
      if (seen.has(facet.id)) continue;
      seen.add(facet.id);
      facets.push(facet);
    }
  }
  const broad = nodes.some((node) => node.level === 'discipline');
  return { nodes, facets, broad };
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

function categoriesOf(facets) {
  const set = new Set();
  for (const facet of facets) for (const category of facet.categories ?? []) set.add(category);
  return [...set];
}

function rangeOf(window) {
  return window?.start && window?.end
    ? ` AND submittedDate:[${arxivStamp(window.start)} TO ${arxivStamp(window.end)}]`
    : '';
}

/** 单个节点的检索式。 */
export function buildQueryForNode(node, window, useKeywords) {
  const categories = categoriesOf(node.facets);
  if (categories.length === 0) return null;
  const catClause = categories.map((cat) => `cat:${cat}`).join(' OR ');
  const range = rangeOf(window);

  const withTerms = (withKeywords) => {
    let query = `(${catClause})`;
    if (withKeywords) {
      const terms = collectTerms(node.facets);
      if (terms.length > 0) {
        query = `(${query}) AND (${terms.map((term) => `all:"${term}"`).join(' OR ')})`;
      }
    }
    return `${query}${range}`;
  };

  let query = withTerms(useKeywords);
  let droppedTerms = false;
  if (query.length > MAX_QUERY_CHARS) {
    query = withTerms(false);
    droppedTerms = true;
  }
  return { query, droppedTerms, categoryCount: categories.length };
}

/**
 * 每个所选节点一条查询，各自有配额，避免大类目把小类目挤掉。
 */
export function queriesForSelection(selection, window, { keywordFilter = true, totalCap = 400, overrides } = {}) {
  const resolved = resolveSelection(selection, overrides);
  const nodes = resolved.nodes.filter((node) => categoriesOf(node.facets).length > 0);
  if (nodes.length === 0) return null;
  const perNode = Math.max(50, Math.min(1000, Math.ceil(totalCap / nodes.length)));
  const queries = [];
  let droppedTerms = false;
  let usedKeywords = false;
  for (const node of nodes) {
    // 一级 = 浏览分类；二级/三级 = 在自己的分类范围内按关键词检索
    const withKeywords = keywordFilter && node.level !== 'discipline' && node.facets.length <= 12;
    const built = buildQueryForNode(node, window, withKeywords);
    if (!built) continue;
    if (built.droppedTerms) droppedTerms = true;
    if (withKeywords && built.droppedTerms === false) usedKeywords = true;
    queries.push({ node, query: built.query, maxResults: perNode });
  }
  return {
    queries,
    useKeywords: usedKeywords,
    droppedTerms,
    broad: resolved.broad,
    facetCount: resolved.facets.length,
    termCount: usedKeywords ? collectTerms(resolved.facets).length : 0,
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

function categoryHit(paper, node) {
  const own = new Set(paper.categories ?? []);
  if (paper.primary) own.add(paper.primary);
  return node.facets.some((facet) => (facet.categories ?? []).some((category) => own.has(category)));
}

/**
 * 每个选择节点给出一条判定：
 *   - 上层节点（学科/领域）：论文分类是否落在它的分类集合里
 *   - 方向节点：关键词是否命中（keywordFilter 关闭时退化为分类判定）
 * 节点之间：mode='and' 全要满足，'or' 任一满足。
 */
export function rankPapers(
  papers,
  selection,
  { keywordFilter = true, minScore = 3, sort = 'relevance', maxItems = 60, now = new Date(), overrides } = {},
) {
  const { nodes } = resolveSelection(selection, overrides);
  const mode = selection?.mode === 'or' ? 'or' : 'and';
  if (nodes.length === 0) return [];

  const keywordNodes = nodes.filter((node) => node.level !== 'discipline');
  const keywordOn = keywordFilter && keywordNodes.length > 0;

  const out = [];
  for (const paper of papers) {
    const verdicts = [];
    const matched = [];
    const seenFacet = new Set();
    const hits = [];
    let total = 0;

    for (const node of nodes) {
      if (node.level === 'discipline') {
        // 一级：分类范围已经限定住抓取结果，不再额外判定
        verdicts.push(true);
        continue;
      }
      if (!keywordFilter) {
        verdicts.push(true);
        continue;
      }
      let nodeScore = 0;
      for (const facet of node.facets) {
        const scored = scoreFacet(paper, facet);
        if (scored.score <= 0) continue;
        nodeScore += scored.score;
        hits.push(...scored.hits);
        if (!seenFacet.has(facet.id)) {
          seenFacet.add(facet.id);
          matched.push({ id: facet.id, name: facet.name, score: scored.score });
        }
      }
      total += nodeScore;
      verdicts.push(nodeScore > 0);
    }

    const accepted = mode === 'and' ? verdicts.every(Boolean) : verdicts.some(Boolean);
    if (!accepted) continue;
    if (keywordOn && total < minScore) continue;

    out.push({ ...paper, score: total, hits, facets: matched, filtered: keywordOn });
  }

  const ageHours = (paper) => Math.max(0, (now.getTime() - new Date(paper.published).getTime()) / 3600000);
  const byDate = (a, b) => new Date(b.published) - new Date(a.published);

  if (!keywordOn) {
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
  return maxItems > 0 ? out.slice(0, maxItems) : out;
}

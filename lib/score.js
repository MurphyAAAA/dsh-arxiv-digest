/**
 * 组合方向打分：组内关键词取「或」，组间取「与」。
 * 「持续学习 × 恶意检测」= 两组各命中至少一个词才算，得分相加。
 */
export function scoreGroups(paper, groups) {
  const title = String(paper.title ?? '').toLowerCase();
  const summary = String(paper.summary ?? '').toLowerCase();
  const list = (groups ?? []).filter((group) => group && Object.keys(group.keywords ?? {}).length > 0);
  if (list.length === 0) return null;
  const multi = list.length > 1;
  let total = 0;
  const hits = [];
  for (const group of list) {
    let groupScore = 0;
    const groupHits = [];
    for (const [keyword, weight] of Object.entries(group.keywords ?? {})) {
      const needle = String(keyword).toLowerCase().trim();
      if (!needle) continue;
      const w = Number(weight) || 1;
      if (title.includes(needle)) {
        groupScore += 2 * w;
        groupHits.push(`${keyword}（题）`);
      } else if (summary.includes(needle)) {
        groupScore += w;
        groupHits.push(keyword);
      }
    }
    if (groupScore <= 0) return null;
    total += groupScore;
    const label = group.name && String(group.name).trim() ? String(group.name).trim() : '';
    for (const hit of groupHits) hits.push(multi && label ? `${label}·${hit}` : hit);
  }
  return { score: total, hits };
}

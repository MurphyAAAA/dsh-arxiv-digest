/**
 * 由主题目录拼出可用的关注方向：单个方向，或两个方向的组合（交集）。
 */
import { TOPIC_INDEX } from './topics.js';

/** 单个方向 → 一个关键词组。 */
export function singleTopic(id) {
  const entry = TOPIC_INDEX.get(id);
  if (!entry) return null;
  const topic = entry.topic;
  return {
    id: topic.id,
    name: topic.name,
    groups: [{ name: topic.name, keywords: { ...topic.keywords } }],
    categories: [...topic.categories],
  };
}

/** 两个方向 → 组间取与的组合方向。 */
export function combinedTopic(aId, bId) {
  const a = TOPIC_INDEX.get(aId)?.topic;
  const b = TOPIC_INDEX.get(bId)?.topic;
  if (!a || !b) return null;
  return {
    id: `${a.id}__${b.id}`,
    name: `${a.name} × ${b.name}`,
    groups: [
      { name: a.name, keywords: { ...a.keywords } },
      { name: b.name, keywords: { ...b.keywords } },
    ],
    categories: [...new Set([...a.categories, ...b.categories])],
  };
}

/** 面板里给「组合方向」下拉的常用预设。 */
export const COMBO_PRESETS = [
  { a: 'ml.continual', b: 'sec.malware', name: '持续学习 × 恶意检测' },
  { a: 'ml.continual', b: 'bci.eeg', name: '持续学习 × EEG' },
  { a: 'ml.continual', b: 'llm.reasoning', name: '持续学习 × 大模型' },
  { a: 'ml.continual', b: 'mm.vlm', name: '持续学习 × 多模态' },
];

/** 首次安装的默认关注：本人正在做的 + 想补的。 */
export function defaultTopics() {
  const ids = [
    'ml.continual__sec.malware',
    'ml.continual',
    'sec.malware',
    'ml.attention',
    'bci.eeg',
  ];
  return ids
    .map((id) => {
      if (id.includes('__')) {
        const [a, b] = id.split('__');
        return combinedTopic(a, b);
      }
      return singleTopic(id);
    })
    .filter(Boolean);
}

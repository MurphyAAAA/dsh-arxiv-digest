/**
 * 第四层：方向分组。
 * 目录是 学科 → 领域 → 分组 → 方向，分组在这里维护，避免把 catalog 再写一遍。
 * 没有列出的方向会落到「其他」。
 */
export const FACET_GROUPS = {
  'llm.base': '训练与架构',
  'llm.longctx': '训练与架构',
  'llm.reason': '能力与推理',
  'llm.agent': '能力与推理',
  'llm.rag': '能力与推理',
  'llm.align': '可控性与评估',
  'llm.hallu': '可控性与评估',

  'ml.continual': '学习范式',
  'ml.fewshot': '学习范式',
  'ml.transfer': '学习范式',
  'ml.ssl': '学习范式',
  'ml.attention': '模型结构',
  'ml.graph': '模型结构',
  'ml.moe': '模型结构',
  'ml.gen': '生成与决策',
  'ml.rl': '生成与决策',
  'ml.federated': '可信与理论',
  'ml.xai': '可信与理论',
  'ml.causal': '可信与理论',

  'mm.vlm': '跨模态理解',
  'mm.fusion': '跨模态理解',
  'mm.video': '媒体与场景',
  'mm.speech': '媒体与场景',
  'mm.3d': '媒体与场景',
  'mm.doc': '文档与版面',

  'sec.adversarial': '攻击与防御',
  'sec.backdoor': '攻击与防御',
  'sec.jailbreak': '攻击与防御',
  'sec.malware': '检测与溯源',
  'sec.mark': '检测与溯源',
  'sec.privacy': '隐私与供应链',
  'sec.supply': '隐私与供应链',

  'cv.detect': '理解与感知',
  'cv.face': '理解与感知',
  'cv.gen': '生成与编辑',
  'cv.med': '医学影像',

  'nlp.ie': '抽取与理解',
  'nlp.sent': '抽取与理解',
  'nlp.qa': '交互与翻译',
  'nlp.mt': '交互与翻译',
  'nlp.multi': '多语言',

  'ir.retrieval': '检索',
  'ir.rec': '推荐',

  'sys.dist': '基础设施',
  'sys.db': '基础设施',
  'sys.ml': '工程',
  'sys.se': '工程',

  'math.prob': '分析与概率',
  'math.opt': '分析与概率',
  'math.analysis': '分析与概率',
  'math.algebra': '结构与计算',
  'math.numeric': '结构与计算',

  'phys.qc': '量子',
  'phys.cm': '物态',
  'phys.astro': '天体',

  'stat.meth': '方法',
  'stat.theory': '理论',

  'bci.invasive': '脑机接口',
  'bci.eeg': '脑机接口',
  'bci.speech': '脑机接口',
  'bci.signal': '信号与成像',
  'bci.imaging': '信号与成像',
  'bci.hardware': '信号与成像',
  'bci.stim': '调控与认知',
  'neuro.dynamics': '调控与认知',
  'neuro.cognition': '调控与认知',

  'med.clinical': '临床',
  'med.mol': '分子与药物',
  'med.genomics': '组学',

  'econ.fin': '市场与交易',
  'econ.met': '方法',
};

export function groupOf(facetId) {
  return FACET_GROUPS[facetId] ?? '其他';
}

/**
 * 研究方向目录：三层 —— 学科 → 领域 → 方向。
 * 每个方向是「一组近义词 + arXiv 分类范围」：
 *   - 方向内部命中任意一个词就算命中这个方向
 *   - 多个方向之间由面板上的「都要满足 / 任一即可」决定
 */
export const CATALOG = [
  {
    id: 'cs',
    name: '计算机科学',
    areas: [
      {
        id: 'cs.ai',
        name: '人工智能',
        facets: [
          {
            id: 'ai.llm',
            name: '大模型基础',
            intro: '预训练、规模、架构与压缩',
            categories: ['cs.CL', 'cs.LG', 'cs.AI'],
            keywords: {
              'pre-training': 4, 'foundation model': 4, 'large language model': 4, llm: 3,
              tokenizer: 3, 'scaling law': 3, 'long context': 3, 'mixture of experts': 4,
              'kv cache': 4, distillation: 3, quantization: 3, lora: 3,
            },
          },
          {
            id: 'ai.align',
            name: '对齐与偏好学习',
            intro: 'RLHF、DPO、安全对齐',
            categories: ['cs.CL', 'cs.LG', 'cs.AI'],
            keywords: {
              rlhf: 5, dpo: 4, 'preference optimization': 5, alignment: 4, 'reward model': 4,
              'instruction tuning': 4, 'safety alignment': 4, constitutional: 3,
            },
          },
          {
            id: 'ai.reason',
            name: '推理与思维链',
            intro: 'CoT、测试时计算、推理模型',
            categories: ['cs.CL', 'cs.AI', 'cs.LG'],
            keywords: {
              'chain-of-thought': 5, reasoning: 4, 'test-time compute': 5, 'inference scaling': 4,
              'reasoning model': 5, 'self-consistency': 3, 'mathematical reasoning': 3,
            },
          },
          {
            id: 'ai.agent',
            name: '智能体与工具',
            intro: 'Agent、工具调用、多智能体',
            categories: ['cs.AI', 'cs.CL', 'cs.SE'],
            keywords: {
              'llm agent': 5, agentic: 4, 'tool use': 4, 'function calling': 4, 'multi-agent': 3,
              'computer use': 4, mcp: 3, 'agent benchmark': 3,
            },
          },
          {
            id: 'ai.rag',
            name: '检索增强与知识',
            intro: 'RAG、知识编辑、事实性',
            categories: ['cs.CL', 'cs.IR'],
            keywords: {
              'retrieval-augmented': 5, rag: 4, 'knowledge editing': 4, factuality: 3,
              'knowledge graph': 2, 'vector database': 3,
            },
          },
          {
            id: 'ai.eval',
            name: '幻觉与评测',
            intro: '幻觉、校准、基准与评测',
            categories: ['cs.CL', 'cs.AI', 'cs.LG'],
            keywords: {
              hallucination: 5, calibration: 3, uncertainty: 3, benchmark: 4, evaluation: 3,
              leaderboard: 3, contamination: 3, 'human evaluation': 3,
            },
          },
        ],
      },
      {
        id: 'cs.ml',
        name: '机器学习',
        facets: [
          {
            id: 'ml.continual',
            name: '持续学习与遗忘',
            intro: '灾难性遗忘、增量、终身学习',
            categories: ['cs.LG', 'cs.AI', 'cs.CV'],
            keywords: {
              'continual learning': 5, 'catastrophic forgetting': 5, 'lifelong learning': 5,
              'incremental learning': 4, rehearsal: 4, 'experience replay': 3,
              'knowledge retention': 3, 'task sequence': 2,
            },
          },
          {
            id: 'ml.attention',
            name: '注意力与架构',
            intro: '注意力、Transformer、状态空间模型',
            categories: ['cs.LG', 'cs.CL', 'cs.CV'],
            keywords: {
              attention: 5, 'self-attention': 5, transformer: 4, 'linear attention': 5,
              'flash attention': 5, 'attention mechanism': 5, 'state space model': 4, mamba: 4,
            },
          },
          {
            id: 'ml.graph',
            name: '图学习',
            intro: 'GNN、消息传递、图表示',
            categories: ['cs.LG', 'cs.SI'],
            keywords: {
              'graph neural network': 5, gnn: 4, 'message passing': 3, 'graph transformer': 4,
              'graph representation': 3,
            },
          },
          {
            id: 'ml.ssl',
            name: '自监督与表示学习',
            intro: '对比学习、表示学习',
            categories: ['cs.LG', 'cs.CV'],
            keywords: {
              'self-supervised': 4, 'contrastive learning': 5, 'representation learning': 3,
              'masked modeling': 3,
            },
          },
          {
            id: 'ml.rl',
            name: '强化学习',
            intro: '策略优化、离线 RL、世界模型',
            categories: ['cs.LG', 'cs.AI'],
            keywords: {
              'reinforcement learning': 4, 'policy optimization': 3, 'offline rl': 4,
              'world model': 4, 'multi-agent reinforcement': 3, 'reward design': 3,
            },
          },
          {
            id: 'ml.gen',
            name: '生成模型',
            intro: '扩散、流匹配、生成建模',
            categories: ['cs.LG', 'cs.CV'],
            keywords: {
              'diffusion model': 5, 'flow matching': 5, 'generative model': 3, 'score-based': 4,
              'image generation': 3, 'video generation': 3,
            },
          },
        ],
      },
      {
        id: 'cs.sec',
        name: 'AI 安全与隐私',
        facets: [
          {
            id: 'sec.adversarial',
            name: '对抗样本与鲁棒性',
            intro: '对抗扰动、鲁棒性评测',
            categories: ['cs.CR', 'cs.LG', 'cs.CV'],
            keywords: {
              'adversarial example': 5, 'adversarial attack': 5, 'adversarial robustness': 5,
              'adversarial perturbation': 4, 'adversarial training': 4, 'certified robustness': 4,
              robustness: 3,
            },
          },
          {
            id: 'sec.backdoor',
            name: '后门与数据投毒',
            intro: '触发器后门、投毒',
            categories: ['cs.CR', 'cs.LG'],
            keywords: {
              backdoor: 5, trojan: 4, 'data poisoning': 5, 'poisoning attack': 4,
              'backdoor detection': 5, 'model supply chain': 3,
            },
          },
          {
            id: 'sec.jailbreak',
            name: '越狱与提示注入',
            intro: '绕过安全策略、红队',
            categories: ['cs.CL', 'cs.CR', 'cs.AI'],
            keywords: {
              jailbreak: 5, 'prompt injection': 5, 'red teaming': 4, 'safety filter': 3,
              guardrail: 3, 'harmful content': 3, refusal: 3,
            },
          },
          {
            id: 'sec.malware',
            name: '恶意内容检测',
            intro: '恶意代码、恶意提示、钓鱼',
            categories: ['cs.CR', 'cs.CL', 'cs.LG'],
            keywords: {
              malware: 5, 'malicious code': 5, 'malicious prompt': 5, 'malicious content': 4,
              phishing: 4, 'spam detection': 4, 'vulnerability detection': 4,
              'prompt injection': 4, 'injection attack': 4, 'threat detection': 4,
              'attack detection': 3, detector: 2,
            },
          },
          {
            id: 'sec.privacy',
            name: '隐私与成员推断',
            intro: '训练数据泄露、差分隐私',
            categories: ['cs.CR', 'cs.LG'],
            keywords: {
              'membership inference': 5, 'privacy leakage': 5, 'differential privacy': 4,
              'data extraction': 4, 'privacy attack': 4, unlearning: 3,
            },
          },
          {
            id: 'sec.mark',
            name: '水印与溯源',
            intro: '生成内容检测、水印',
            categories: ['cs.CL', 'cs.CR', 'cs.CV'],
            keywords: {
              watermark: 5, 'ai-generated text detection': 5, 'generated text detection': 5,
              'deepfake detection': 4, provenance: 3, attribution: 3,
            },
          },
        ],
      },
      {
        id: 'cs.cv',
        name: '计算机视觉',
        facets: [
          {
            id: 'cv.vlm',
            name: '视觉语言模型',
            intro: '图文对齐、多模态大模型',
            categories: ['cs.CV', 'cs.CL', 'cs.AI'],
            keywords: {
              'vision-language': 5, 'multimodal llm': 5, 'visual instruction': 4, vlm: 4,
              'image understanding': 3, 'cross-modal': 3,
            },
          },
          {
            id: 'cv.video',
            name: '视频理解',
            intro: '时序建模、长视频',
            categories: ['cs.CV'],
            keywords: {
              'video understanding': 5, 'temporal modeling': 3, 'video question answering': 4,
              'long video': 4,
            },
          },
          {
            id: 'cv.3d',
            name: '三维与重建',
            intro: 'NeRF、高斯泼溅、点云',
            categories: ['cs.CV', 'cs.GR'],
            keywords: {
              '3d reconstruction': 5, nerf: 4, 'gaussian splatting': 5, 'point cloud': 4,
            },
          },
        ],
      },
      {
        id: 'cs.nlp',
        name: '自然语言与语音',
        facets: [
          {
            id: 'nlp.speech',
            name: '语音与音频',
            intro: '语音识别、合成、音频理解',
            categories: ['eess.AS', 'cs.CL', 'cs.SD'],
            keywords: {
              'speech recognition': 4, asr: 4, tts: 3, 'speech synthesis': 3,
              'audio understanding': 4, 'speech llm': 5,
            },
          },
          {
            id: 'nlp.doc',
            name: '文档与版面',
            intro: 'OCR、文档问答',
            categories: ['cs.CV', 'cs.CL', 'cs.IR'],
            keywords: {
              'document understanding': 5, ocr: 4, 'layout analysis': 4,
              'document question answering': 4, 'table understanding': 3,
            },
          },
          {
            id: 'nlp.multi',
            name: '多语言与低资源',
            intro: '跨语言、低资源语言',
            categories: ['cs.CL'],
            keywords: {
              multilingual: 5, 'cross-lingual': 5, 'low-resource': 4, 'machine translation': 3,
            },
          },
        ],
      },
      {
        id: 'cs.sys',
        name: '系统与工程',
        facets: [
          {
            id: 'sys.dist',
            name: '分布式与云计算',
            intro: '分布式系统、调度',
            categories: ['cs.DC', 'cs.NI'],
            keywords: {
              'distributed system': 4, 'cloud computing': 4, scheduling: 3, 'fault tolerance': 4,
              'resource allocation': 3,
            },
          },
          {
            id: 'sys.ml',
            name: '机器学习系统',
            intro: '训练/推理加速、编译',
            categories: ['cs.LG', 'cs.DC', 'cs.PL'],
            keywords: {
              'ml system': 5, 'inference serving': 4, compiler: 3, 'gpu kernel': 4,
              'training efficiency': 4, 'model parallelism': 4,
            },
          },
          {
            id: 'sys.soft',
            name: '软件工程',
            intro: '代码生成、程序分析、测试',
            categories: ['cs.SE', 'cs.PL'],
            keywords: {
              'code generation': 4, 'program analysis': 4, 'automated testing': 4,
              'code llm': 4, 'software engineering': 3,
            },
          },
        ],
      },
    ],
  },
  {
    id: 'math',
    name: '数学',
    areas: [
      {
        id: 'math.prob',
        name: '概率与统计理论',
        facets: [
          {
            id: 'math.prob',
            name: '概率论',
            intro: '随机过程、极限定理',
            categories: ['math.PR'],
            keywords: {
              probability: 3, 'stochastic process': 4, 'central limit': 4,
              'concentration inequality': 4, 'random matrix': 4,
            },
          },
          {
            id: 'math.opt',
            name: '优化理论',
            intro: '凸优化、非凸收敛',
            categories: ['math.OC'],
            keywords: {
              optimization: 3, 'convex optimization': 4, 'gradient descent': 4,
              convergence: 3, 'non-convex': 4,
            },
          },
        ],
      },
    ],
  },
  {
    id: 'phys',
    name: '物理',
    areas: [
      {
        id: 'phys.quantum',
        name: '量子与凝聚态',
        facets: [
          {
            id: 'phys.qc',
            name: '量子计算',
            intro: '量子算法、纠错、硬件',
            categories: ['quant-ph'],
            keywords: {
              'quantum computing': 4, 'quantum algorithm': 4, qubit: 4, 'quantum error correction': 5,
              'quantum simulation': 4,
            },
          },
          {
            id: 'phys.cm',
            name: '凝聚态',
            intro: '材料、超导、拓扑',
            categories: ['cond-mat.str-el', 'cond-mat.mtrl-sci'],
            keywords: {
              'condensed matter': 3, superconductivity: 4, topological: 3, 'first-principles': 4,
            },
          },
        ],
      },
    ],
  },
  {
    id: 'stat',
    name: '统计学',
    areas: [
      {
        id: 'stat.method',
        name: '统计方法',
        facets: [
          {
            id: 'stat.meth',
            name: '推断与方法',
            intro: '贝叶斯、因果、时间序列',
            categories: ['stat.ME', 'stat.AP'],
            keywords: {
              'bayesian inference': 4, 'causal inference': 4, 'time series': 3,
              'statistical inference': 4, 'hypothesis testing': 3,
            },
          },
          {
            id: 'stat.ml',
            name: '统计学习理论',
            intro: '高维、极小极大',
            categories: ['stat.ML', 'stat.TH'],
            keywords: {
              'statistical learning': 4, 'high-dimensional': 4, minimax: 4, 'estimator': 3,
            },
          },
        ],
      },
    ],
  },
  {
    id: 'neuro',
    name: '神经科学与脑机接口',
    areas: [
      {
        id: 'neuro.bci',
        name: '脑机接口',
        facets: [
          {
            id: 'bci.invasive',
            name: '侵入式解码',
            intro: '皮层电极、尖峰、ECoG',
            categories: ['q-bio.NC', 'eess.SP', 'cs.NE'],
            keywords: {
              intracortical: 4, ecog: 4, ieeg: 4, 'spike sorting': 3, 'electrode array': 3,
              'neural decoding': 4, 'neural interface': 4,
            },
          },
          {
            id: 'bci.eeg',
            name: '非侵入式 EEG',
            intro: '脑电、运动想象、ERP',
            categories: ['eess.SP', 'q-bio.NC', 'cs.HC'],
            keywords: {
              eeg: 5, erp: 4, 'motor imagery': 5, 'brain-computer interface': 4,
              'brain-machine interface': 4, 'dry electrode': 3,
            },
          },
          {
            id: 'bci.speech',
            name: '语音与文本解码',
            intro: '想象语音、脑到文本',
            categories: ['q-bio.NC', 'eess.AS', 'cs.CL'],
            keywords: {
              'speech decoding': 5, 'imagined speech': 5, 'brain-to-text': 5,
              'silent speech': 5, 'inner speech': 4,
            },
          },
        ],
      },
      {
        id: 'neuro.signal',
        name: '神经信号与成像',
        facets: [
          {
            id: 'neuro.signal',
            name: '神经信号处理',
            intro: '去噪、潜在动力学',
            categories: ['q-bio.NC', 'eess.SP'],
            keywords: {
              'neural signal': 4, 'latent dynamics': 4, 'spike train': 4, denoising: 3,
              'neural manifold': 4, 'population coding': 4,
            },
          },
          {
            id: 'neuro.imaging',
            name: 'fMRI 与脑成像',
            intro: '功能磁共振、脑活动解码',
            categories: ['q-bio.NC', 'eess.IV'],
            keywords: {
              fmri: 5, 'brain imaging': 4, 'visual cortex': 4, 'image reconstruction': 4,
              'functional connectivity': 4,
            },
          },
          {
            id: 'neuro.cog',
            name: '认知与神经动力学',
            intro: '决策、记忆、网络动力学',
            categories: ['q-bio.NC', 'cs.NE'],
            keywords: {
              cognition: 4, 'working memory': 4, 'neural dynamics': 5, 'decision making': 3,
              'recurrent network': 4,
            },
          },
        ],
      },
    ],
  },
  {
    id: 'med',
    name: '医学与生物',
    areas: [
      {
        id: 'med.clin',
        name: '医学与生物学',
        facets: [
          {
            id: 'med.clinical',
            name: '临床 AI',
            intro: '诊断、影像、电子病历',
            categories: ['q-bio.QM', 'cs.CV', 'cs.CL'],
            keywords: {
              clinical: 4, diagnosis: 4, 'medical imaging': 4, 'electronic health record': 5,
              'medical llm': 5,
            },
          },
          {
            id: 'med.mol',
            name: '分子与药物',
            intro: '分子生成、蛋白结构',
            categories: ['q-bio.BM', 'cs.LG'],
            keywords: {
              molecule: 4, 'drug discovery': 5, protein: 3, 'protein structure': 4,
              'molecular property': 4,
            },
          },
        ],
      },
    ],
  },
  {
    id: 'econ',
    name: '经济与金融',
    areas: [
      {
        id: 'econ.fin',
        name: '金融与计量',
        facets: [
          {
            id: 'econ.fin',
            name: '金融',
            intro: '资产定价、风险、交易',
            categories: ['q-fin.PM', 'q-fin.RM', 'q-fin.TR'],
            keywords: {
              'asset pricing': 4, portfolio: 4, 'risk management': 4,
              'market microstructure': 4, trading: 3,
            },
          },
          {
            id: 'econ.met',
            name: '计量经济',
            intro: '因果、面板、政策评估',
            categories: ['econ.EM'],
            keywords: {
              econometrics: 4, 'panel data': 4, 'difference-in-differences': 5,
              'instrumental variable': 5, 'policy evaluation': 4,
            },
          },
        ],
      },
    ],
  },
];

/** 展平：facet id → { facet, area, discipline } */
export const FACET_INDEX = (() => {
  const map = new Map();
  for (const discipline of CATALOG) {
    for (const area of discipline.areas) {
      for (const facet of area.facets) {
        map.set(facet.id, { facet, area, discipline });
      }
    }
  }
  return map;
})();

export const FACET_COUNT = FACET_INDEX.size;

/** 默认关注：本人正在做的交集 + 想补的方向。 */
export function defaultSelection() {
  return {
    mode: 'and',
    facets: ['ml.continual', 'sec.malware'],
  };
}

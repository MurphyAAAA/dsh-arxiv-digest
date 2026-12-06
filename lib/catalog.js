/**
 * 研究方向目录：三层 —— 学科 → 领域 → 方向。
 * 每个方向 = 一组近义词（命中任意一个即算命中该方向）+ 一个 arXiv 抓取范围。
 * 方向内部取或；方向之间由面板上的「都要满足 / 任一即可」决定。
 */
export const CATALOG = [
  {
    id: 'cs',
    name: '计算机科学',
    areas: [
      {
        id: 'cs.llm',
        name: '大模型',
        facets: [
          { id: 'llm.base', name: '预训练与规模', intro: '数据、规模定律、架构', categories: ['cs.CL', 'cs.LG', 'cs.AI'],
            keywords: { 'pre-training': 4, 'foundation model': 4, 'large language model': 4, llm: 3, tokenizer: 3, 'scaling law': 3, 'data curation': 4 } },
          { id: 'llm.align', name: '对齐与偏好学习', intro: 'RLHF、DPO、安全对齐', categories: ['cs.CL', 'cs.LG', 'cs.AI'],
            keywords: { rlhf: 5, dpo: 4, 'preference optimization': 5, alignment: 4, 'reward model': 4, 'instruction tuning': 4, 'safety alignment': 4 } },
          { id: 'llm.reason', name: '推理与思维链', intro: 'CoT、测试时计算', categories: ['cs.CL', 'cs.AI', 'cs.LG'],
            keywords: { 'chain-of-thought': 5, reasoning: 4, 'test-time compute': 5, 'inference scaling': 4, 'reasoning model': 5, 'self-consistency': 3 } },
          { id: 'llm.agent', name: '智能体与工具', intro: 'Agent、工具调用、多智能体', categories: ['cs.AI', 'cs.CL', 'cs.SE'],
            keywords: { 'llm agent': 5, agentic: 4, 'tool use': 4, 'function calling': 4, 'multi-agent': 3, 'computer use': 4, mcp: 3 } },
          { id: 'llm.rag', name: '检索增强与知识', intro: 'RAG、知识编辑', categories: ['cs.CL', 'cs.IR'],
            keywords: { 'retrieval-augmented': 5, rag: 4, 'knowledge editing': 4, factuality: 3, 'knowledge graph': 2 } },
          { id: 'llm.hallu', name: '幻觉与评测', intro: '幻觉、校准、基准', categories: ['cs.CL', 'cs.AI', 'cs.LG'],
            keywords: { hallucination: 5, calibration: 3, uncertainty: 3, benchmark: 4, evaluation: 3, contamination: 3 } },
          { id: 'llm.longctx', name: '长上下文与记忆', intro: '上下文扩展、外部记忆', categories: ['cs.CL', 'cs.LG'],
            keywords: { 'long context': 5, 'context window': 4, 'kv cache': 4, memory: 3, 'context extension': 4 } },
        ],
      },
      {
        id: 'cs.ml',
        name: '机器学习',
        facets: [
          { id: 'ml.continual', name: '持续学习与遗忘', intro: '灾难性遗忘、增量学习', categories: ['cs.LG', 'cs.AI', 'cs.CV'],
            keywords: { 'continual learning': 5, 'catastrophic forgetting': 5, 'lifelong learning': 5, 'incremental learning': 4, rehearsal: 4, 'experience replay': 3, 'knowledge retention': 3 } },
          { id: 'ml.attention', name: '注意力与架构', intro: '注意力、Transformer、SSM', categories: ['cs.LG', 'cs.CL', 'cs.CV'],
            keywords: { attention: 5, 'self-attention': 5, transformer: 4, 'linear attention': 5, 'flash attention': 5, 'state space model': 4, mamba: 4 } },
          { id: 'ml.graph', name: '图学习', intro: 'GNN、消息传递', categories: ['cs.LG', 'cs.SI'],
            keywords: { 'graph neural network': 5, gnn: 4, 'message passing': 3, 'graph transformer': 4, 'graph representation': 3 } },
          { id: 'ml.ssl', name: '自监督与表示', intro: '对比学习、表示学习', categories: ['cs.LG', 'cs.CV'],
            keywords: { 'self-supervised': 4, 'contrastive learning': 5, 'representation learning': 3, 'masked modeling': 3 } },
          { id: 'ml.rl', name: '强化学习', intro: '策略优化、离线 RL', categories: ['cs.LG', 'cs.AI'],
            keywords: { 'reinforcement learning': 4, 'policy optimization': 3, 'offline rl': 4, 'world model': 4, 'multi-agent reinforcement': 3 } },
          { id: 'ml.gen', name: '生成模型', intro: '扩散、流匹配', categories: ['cs.LG', 'cs.CV'],
            keywords: { 'diffusion model': 5, 'flow matching': 5, 'generative model': 3, 'score-based': 4, 'image generation': 3 } },
          { id: 'ml.federated', name: '联邦与隐私学习', intro: '联邦学习、差分隐私训练', categories: ['cs.LG', 'cs.CR'],
            keywords: { 'federated learning': 5, 'distributed training': 4, 'differential privacy': 4, 'private learning': 4 } },
          { id: 'ml.xai', name: '可解释性', intro: '归因、机制可解释', categories: ['cs.LG', 'cs.AI'],
            keywords: { interpretability: 5, explainability: 4, 'mechanistic interpretability': 5, attribution: 3, saliency: 3 } },
          { id: 'ml.causal', name: '因果推断', intro: '因果发现、反事实', categories: ['cs.LG', 'stat.ME'],
            keywords: { 'causal inference': 5, 'causal discovery': 5, counterfactual: 4, 'treatment effect': 4 } },
          { id: 'ml.fewshot', name: '少样本与元学习', intro: 'few-shot、in-context', categories: ['cs.LG', 'cs.AI'],
            keywords: { 'few-shot': 4, 'meta-learning': 4, 'in-context learning': 5, 'zero-shot': 3 } },
          { id: 'ml.transfer', name: '迁移与域适应', intro: '跨域、领域泛化', categories: ['cs.LG', 'cs.CV'],
            keywords: { 'transfer learning': 4, 'domain adaptation': 5, 'domain generalization': 5, 'cross-domain': 4 } },
          { id: 'ml.moe', name: '多任务与专家混合', intro: 'MoE、多任务、路由', categories: ['cs.LG'],
            keywords: { 'mixture of experts': 5, moe: 4, 'multi-task': 4, routing: 3, 'expert model': 3 } },
        ],
      },
      {
        id: 'cs.mm',
        name: '多模态',
        facets: [
          { id: 'mm.vlm', name: '视觉语言模型', intro: '图文对齐、多模态大模型', categories: ['cs.CV', 'cs.CL', 'cs.AI'],
            keywords: { 'vision-language': 5, 'multimodal llm': 5, 'visual instruction': 4, vlm: 4, 'image understanding': 3, 'cross-modal': 3 } },
          { id: 'mm.fusion', name: '多模态融合', intro: '跨模态表示与对齐', categories: ['cs.CV', 'cs.CL', 'cs.MM'],
            keywords: { 'multimodal': 4, 'multimodal fusion': 5, 'modality alignment': 4, 'audio-visual': 4, 'cross-modal retrieval': 4 } },
          { id: 'mm.video', name: '视频理解', intro: '时序建模、长视频', categories: ['cs.CV'],
            keywords: { 'video understanding': 5, 'video question answering': 4, 'long video': 4, 'temporal modeling': 3 } },
          { id: 'mm.doc', name: '文档与版面', intro: 'OCR、文档问答', categories: ['cs.CV', 'cs.CL', 'cs.IR'],
            keywords: { 'document understanding': 5, ocr: 4, 'layout analysis': 4, 'document question answering': 4 } },
          { id: 'mm.moderation', name: '多模态内容审核', intro: '图文/视频里的有害内容检测', categories: ['cs.MM', 'cs.CL', 'cs.CV', 'cs.SI'],
            keywords: { 'hateful meme': 5, 'multimodal hate': 5, 'multimodal toxicity': 5, 'harmful meme': 5, 'offensive meme': 5, 'meme classification': 4, 'hate speech': 4, 'toxic content': 4, 'content moderation': 4, meme: 3, 'social media post': 3 } },
          { id: 'mm.speech', name: '语音与音频', intro: '语音识别、合成、音频理解', categories: ['eess.AS', 'cs.CL', 'cs.SD'],
            keywords: { 'speech recognition': 4, asr: 4, 'speech synthesis': 3, 'audio understanding': 4, 'speech llm': 5 } },
          { id: 'mm.3d', name: '三维与具身感知', intro: 'NeRF、高斯泼溅、点云', categories: ['cs.CV', 'cs.RO', 'cs.GR'],
            keywords: { '3d reconstruction': 5, nerf: 4, 'gaussian splatting': 5, 'point cloud': 4, 'embodied': 3 } },
        ],
      },
      {
        id: 'cs.sec',
        name: 'AI 安全与隐私',
        facets: [
          { id: 'sec.adversarial', name: '对抗样本与鲁棒性', intro: '对抗扰动、鲁棒性', categories: ['cs.CR', 'cs.LG', 'cs.CV'],
            keywords: { 'adversarial example': 5, 'adversarial attack': 5, 'adversarial robustness': 5, 'adversarial perturbation': 4, 'adversarial training': 4, 'certified robustness': 4 } },
          { id: 'sec.backdoor', name: '后门与投毒', intro: '触发器后门、数据投毒', categories: ['cs.CR', 'cs.LG'],
            keywords: { backdoor: 5, trojan: 4, 'data poisoning': 5, 'poisoning attack': 4, 'backdoor detection': 5 } },
          { id: 'sec.jailbreak', name: '越狱与提示注入', intro: '绕过安全策略、红队', categories: ['cs.CL', 'cs.CR', 'cs.AI'],
            keywords: { jailbreak: 5, 'prompt injection': 5, 'red teaming': 4, 'safety filter': 3, guardrail: 3, 'harmful content': 3 } },
          { id: 'sec.harmful', name: '有害内容与仇恨言论', intro: '仇恨言论、辱骂、毒性、网络霸凌、有害表情包', categories: ['cs.CL', 'cs.CY', 'cs.SI', 'cs.MM'],
            keywords: { 'hate speech': 5, 'offensive language': 5, 'toxic content': 5, toxicity: 4, 'abusive language': 5, cyberbullying: 5, harassment: 4, 'harmful content': 4, 'hateful meme': 5, 'content moderation': 4, derogatory: 4, slur: 4 } },
          { id: 'sec.misinform', name: '虚假信息与事实核查', intro: '假新闻、谣言、误导内容、宣传', categories: ['cs.CL', 'cs.CY', 'cs.SI'],
            keywords: { misinformation: 5, disinformation: 5, 'fake news': 5, 'fact checking': 5, rumor: 4, rumour: 4, propaganda: 4, clickbait: 4 } },
          { id: 'sec.malware', name: '恶意软件与钓鱼检测', intro: '恶意代码、钓鱼网址、注入攻击', categories: ['cs.CR', 'cs.CL', 'cs.LG'],
            keywords: { malware: 5, 'malicious code': 5, 'malicious prompt': 5, 'malicious content': 4, phishing: 4, 'spam detection': 4, 'vulnerability detection': 4, 'prompt injection': 4, 'threat detection': 4 } },
          { id: 'sec.privacy', name: '隐私与成员推断', intro: '数据泄露、成员推断', categories: ['cs.CR', 'cs.LG'],
            keywords: { 'membership inference': 5, 'privacy leakage': 5, 'data extraction': 4, 'privacy attack': 4, unlearning: 3 } },
          { id: 'sec.mark', name: '水印与溯源', intro: '生成内容检测、水印', categories: ['cs.CL', 'cs.CR', 'cs.CV'],
            keywords: { watermark: 5, 'ai-generated text detection': 5, 'generated text detection': 5, 'deepfake detection': 4, provenance: 3 } },
          { id: 'sec.supply', name: '模型窃取与供应链', intro: '提取攻击、供应链风险', categories: ['cs.CR', 'cs.LG'],
            keywords: { 'model extraction': 5, 'model stealing': 5, 'supply chain': 4, 'package security': 4, 'dependency attack': 4 } },
        ],
      },
      {
        id: 'cs.cv',
        name: '计算机视觉',
        facets: [
          { id: 'cv.detect', name: '检测与分割', intro: '目标检测、语义分割', categories: ['cs.CV'],
            keywords: { 'object detection': 5, segmentation: 4, 'instance segmentation': 5, 'semantic segmentation': 4 } },
          { id: 'cv.gen', name: '图像生成与编辑', intro: '生成、编辑、可控合成', categories: ['cs.CV'],
            keywords: { 'image synthesis': 4, 'image editing': 5, 'text-to-image': 5, 'controllable generation': 4 } },
          { id: 'cv.med', name: '医学影像', intro: '影像诊断与分割', categories: ['cs.CV', 'eess.IV'],
            keywords: { 'medical image': 5, 'medical imaging': 5, 'radiology': 4, 'pathology image': 4 } },
          { id: 'cv.face', name: '人脸与生物特征', intro: '识别、伪造检测', categories: ['cs.CV'],
            keywords: { 'face recognition': 5, 'face forgery': 5, 'biometric': 4, 'liveness detection': 4 } },
        ],
      },
      {
        id: 'cs.nlp',
        name: '自然语言处理',
        facets: [
          { id: 'nlp.ie', name: '信息抽取', intro: '实体、关系、事件抽取', categories: ['cs.CL'],
            keywords: { 'information extraction': 5, 'named entity': 4, 'relation extraction': 5, 'event extraction': 4 } },
          { id: 'nlp.qa', name: '问答与对话', intro: '开放域问答、对话系统', categories: ['cs.CL'],
            keywords: { 'question answering': 4, 'dialogue system': 4, 'conversational': 3, 'open-domain qa': 5 } },
          { id: 'nlp.mt', name: '机器翻译', intro: '翻译、跨语言生成', categories: ['cs.CL'],
            keywords: { 'machine translation': 5, 'translation quality': 4, 'multilingual translation': 4 } },
          { id: 'nlp.sarcasm', name: '讽刺与隐含义', intro: '讽刺、反讽、隐喻、隐含恶意', categories: ['cs.CL'],
            keywords: { 'sarcasm detection': 5, sarcasm: 4, irony: 4, 'irony detection': 5, 'implicit hate': 5, metaphor: 4, 'figurative language': 4 } },
          { id: 'nlp.multi', name: '多语言与低资源', intro: '跨语言、低资源语言', categories: ['cs.CL'],
            keywords: { multilingual: 5, 'cross-lingual': 5, 'low-resource': 4 } },
          { id: 'nlp.sent', name: '情感与立场', intro: '情感分析、观点挖掘', categories: ['cs.CL'],
            keywords: { 'sentiment analysis': 5, 'stance detection': 4, 'opinion mining': 4, 'emotion recognition': 3 } },
        ],
      },
      {
        id: 'cs.ir',
        name: '检索与推荐',
        facets: [
          { id: 'ir.retrieval', name: '信息检索', intro: '稠密检索、重排', categories: ['cs.IR'],
            keywords: { 'information retrieval': 4, 'dense retrieval': 5, reranking: 4, 'search engine': 3 } },
          { id: 'ir.rec', name: '推荐系统', intro: '协同过滤、序列推荐', categories: ['cs.IR', 'cs.LG'],
            keywords: { 'recommender system': 5, 'collaborative filtering': 5, 'sequential recommendation': 4 } },
        ],
      },
      {
        id: 'cs.sys',
        name: '系统与工程',
        facets: [
          { id: 'sys.dist', name: '分布式与云', intro: '分布式系统、调度', categories: ['cs.DC', 'cs.NI'],
            keywords: { 'distributed system': 4, 'cloud computing': 4, scheduling: 3, 'fault tolerance': 4 } },
          { id: 'sys.ml', name: '机器学习系统', intro: '训练/推理加速、编译', categories: ['cs.LG', 'cs.DC', 'cs.PL'],
            keywords: { 'ml system': 5, 'inference serving': 4, compiler: 3, 'gpu kernel': 4, 'model parallelism': 4 } },
          { id: 'sys.se', name: '软件工程', intro: '代码生成、程序分析', categories: ['cs.SE', 'cs.PL'],
            keywords: { 'code generation': 4, 'program analysis': 4, 'automated testing': 4, 'code llm': 4 } },
          { id: 'sys.db', name: '数据库与存储', intro: '查询优化、存储引擎', categories: ['cs.DB'],
            keywords: { 'query optimization': 5, 'storage engine': 4, 'database system': 4, 'transaction': 3 } },
        ],
      },
    ],
  },
  {
    id: 'math',
    name: '数学',
    areas: [
      {
        id: 'math.core',
        name: '理论基础',
        facets: [
          { id: 'math.prob', name: '概率论', intro: '随机过程、极限定理', categories: ['math.PR'],
            keywords: { probability: 3, 'stochastic process': 4, 'central limit': 4, 'concentration inequality': 4, 'random matrix': 4 } },
          { id: 'math.opt', name: '优化理论', intro: '凸优化、收敛分析', categories: ['math.OC'],
            keywords: { optimization: 3, 'convex optimization': 4, 'gradient descent': 4, 'non-convex': 4, convergence: 3 } },
          { id: 'math.analysis', name: '分析与 PDE', intro: '泛函、偏微分方程', categories: ['math.AP', 'math.FA'],
            keywords: { 'partial differential equation': 5, 'functional analysis': 4, 'harmonic analysis': 4 } },
          { id: 'math.algebra', name: '代数与几何', intro: '代数几何、表示论', categories: ['math.AG', 'math.RT'],
            keywords: { 'algebraic geometry': 5, 'representation theory': 5, 'commutative algebra': 4 } },
          { id: 'math.numeric', name: '数值计算', intro: '数值方法、科学计算', categories: ['math.NA'],
            keywords: { 'numerical method': 4, 'numerical analysis': 4, 'finite element': 4, 'scientific computing': 3 } },
        ],
      },
    ],
  },
  {
    id: 'phys',
    name: '物理',
    areas: [
      {
        id: 'phys.all',
        name: '物理',
        facets: [
          { id: 'phys.qc', name: '量子计算', intro: '量子算法、纠错', categories: ['quant-ph'],
            keywords: { 'quantum computing': 4, 'quantum algorithm': 4, qubit: 4, 'quantum error correction': 5 } },
          { id: 'phys.cm', name: '凝聚态', intro: '材料、超导、拓扑', categories: ['cond-mat.str-el', 'cond-mat.mtrl-sci'],
            keywords: { 'condensed matter': 3, superconductivity: 4, topological: 3, 'first-principles': 4 } },
          { id: 'phys.astro', name: '天体物理', intro: '星系、引力波', categories: ['astro-ph.GA', 'astro-ph.CO'],
            keywords: { galaxy: 4, 'gravitational wave': 5, cosmology: 4, 'black hole': 4 } },
        ],
      },
    ],
  },
  {
    id: 'stat',
    name: '统计学',
    areas: [
      {
        id: 'stat.all',
        name: '统计',
        facets: [
          { id: 'stat.meth', name: '推断与方法', intro: '贝叶斯、假设检验', categories: ['stat.ME', 'stat.AP'],
            keywords: { 'bayesian inference': 4, 'hypothesis testing': 3, 'statistical inference': 4, 'time series': 3 } },
          { id: 'stat.theory', name: '统计学习理论', intro: '高维、极小极大', categories: ['stat.ML', 'stat.TH'],
            keywords: { 'statistical learning': 4, 'high-dimensional': 4, minimax: 4, estimator: 3 } },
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
          { id: 'bci.invasive', name: '侵入式解码', intro: '皮层电极、ECoG', categories: ['q-bio.NC', 'eess.SP', 'cs.NE'],
            keywords: { intracortical: 4, ecog: 4, ieeg: 4, 'spike sorting': 3, 'electrode array': 3, 'neural decoding': 4 } },
          { id: 'bci.eeg', name: '非侵入式 EEG', intro: '脑电、运动想象、ERP', categories: ['eess.SP', 'q-bio.NC', 'cs.HC'],
            keywords: { eeg: 5, erp: 4, 'motor imagery': 5, 'brain-computer interface': 4, 'brain-machine interface': 4, 'dry electrode': 3 } },
          { id: 'bci.speech', name: '语音与文本解码', intro: '想象语音、脑到文本', categories: ['q-bio.NC', 'eess.AS', 'cs.CL'],
            keywords: { 'speech decoding': 5, 'imagined speech': 5, 'brain-to-text': 5, 'silent speech': 5, 'inner speech': 4 } },
          { id: 'bci.signal', name: '神经信号处理', intro: '去噪、潜在动力学', categories: ['q-bio.NC', 'eess.SP'],
            keywords: { 'neural signal': 4, 'latent dynamics': 4, 'spike train': 4, 'neural manifold': 4, 'population coding': 4, 'neural decoding': 3 } },
          { id: 'bci.imaging', name: 'fMRI 与脑成像', intro: '功能磁共振、脑活动解码', categories: ['q-bio.NC', 'eess.IV'],
            keywords: { fmri: 5, 'brain imaging': 4, 'visual cortex': 4, 'functional connectivity': 4 } },
          { id: 'bci.stim', name: '神经假体与刺激', intro: '闭环调控、深部刺激', categories: ['q-bio.NC', 'eess.SP'],
            keywords: { neuroprosthetic: 5, 'neural prosthesis': 5, 'deep brain stimulation': 5, 'closed-loop': 4, neuromodulation: 4 } },
          { id: 'bci.hardware', name: '电极与硬件', intro: '柔性电极、植入器件', categories: ['eess.SP', 'q-bio.NC'],
            keywords: { 'flexible electrode': 5, implant: 3, 'neural probe': 5, biocompatibility: 4 } },
        ],
      },
      {
        id: 'neuro.cog',
        name: '认知与神经动力学',
        facets: [
          { id: 'neuro.dynamics', name: '神经动力学', intro: '群体编码、循环网络', categories: ['q-bio.NC', 'cs.NE'],
            keywords: { 'neural dynamics': 5, 'recurrent network': 4, 'population coding': 4, 'neural coding': 3 } },
          { id: 'neuro.cognition', name: '认知与行为', intro: '决策、记忆、注意', categories: ['q-bio.NC'],
            keywords: { cognition: 4, 'working memory': 4, 'decision making': 3, 'cognitive model': 4 } },
        ],
      },
    ],
  },
  {
    id: 'med',
    name: '医学与生物',
    areas: [
      {
        id: 'med.all',
        name: '医学与生物',
        facets: [
          { id: 'med.clinical', name: '临床 AI', intro: '诊断、电子病历', categories: ['q-bio.QM', 'cs.CL'],
            keywords: { clinical: 4, diagnosis: 4, 'electronic health record': 5, 'medical llm': 5, 'clinical decision': 4 } },
          { id: 'med.mol', name: '分子与药物', intro: '分子生成、蛋白结构', categories: ['q-bio.BM', 'cs.LG'],
            keywords: { molecule: 4, 'drug discovery': 5, 'protein structure': 4, 'molecular property': 4 } },
          { id: 'med.genomics', name: '基因组与生信', intro: '测序、组学分析', categories: ['q-bio.GN', 'q-bio.QM'],
            keywords: { genomics: 5, sequencing: 4, 'gene expression': 4, bioinformatics: 4 } },
        ],
      },
    ],
  },
  {
    id: 'econ',
    name: '经济与金融',
    areas: [
      {
        id: 'econ.all',
        name: '经济金融',
        facets: [
          { id: 'econ.fin', name: '金融', intro: '资产定价、风险、交易', categories: ['q-fin.PM', 'q-fin.RM', 'q-fin.TR'],
            keywords: { 'asset pricing': 4, portfolio: 4, 'risk management': 4, 'market microstructure': 4 } },
          { id: 'econ.met', name: '计量经济', intro: '因果、面板、政策评估', categories: ['econ.EM'],
            keywords: { econometrics: 4, 'panel data': 4, 'difference-in-differences': 5, 'instrumental variable': 5 } },
        ],
      },
    ],
  },
];

/* 把内容安全相关方向从各领域抽出来，集中成一个「恶意信息与内容安全」领域。
   这些方向原本散在 AI 安全、NLP、多模态下面，等于让用户去三个抽屉里拼同一个概念。 */
const CONTENT_FACET_IDS = ['sec.harmful', 'sec.misinform', 'sec.malware', 'nlp.sarcasm', 'mm.moderation'];
(() => {
  const cs = CATALOG.find((discipline) => discipline.id === 'cs');
  if (!cs) return;
  const moved = [];
  for (const area of cs.areas) {
    const keep = [];
    for (const facet of area.facets) {
      if (CONTENT_FACET_IDS.includes(facet.id)) moved.push(facet);
      else keep.push(facet);
    }
    area.facets = keep;
  }
  cs.areas = cs.areas.filter((area) => area.facets.length > 0);
  if (moved.length > 0) {
    cs.areas.push({ id: 'cs.content', name: '恶意信息与内容安全', facets: moved });
  }
})();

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

/** 默认关注：本人正在做的交集。 */
export function defaultSelection() {
  return { mode: 'and', nodes: ['ml.continual', 'sec.malware'] };
}

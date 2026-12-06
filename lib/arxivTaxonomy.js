/**
 * arXiv 官方分类：8 个组 → 155 个分类。
 * 这一层是可浏览、真实存在的划分（每篇论文必属于其中之一）。
 * id 就是 arXiv 的 cat: 取值。
 */
export const ARXIV_GROUPS = [
  {
    id: 'cs',
    name: '计算机科学',
    categories: [
      ['cs.AI', 'Artificial Intelligence'], ['cs.AR', 'Hardware Architecture'], ['cs.CC', 'Computational Complexity'],
      ['cs.CE', 'Computational Engineering'], ['cs.CG', 'Computational Geometry'], ['cs.CL', 'Computation and Language'],
      ['cs.CR', 'Cryptography and Security'], ['cs.CV', 'Computer Vision'], ['cs.CY', 'Computers and Society'],
      ['cs.DB', 'Databases'], ['cs.DC', 'Distributed Computing'], ['cs.DL', 'Digital Libraries'],
      ['cs.DM', 'Discrete Mathematics'], ['cs.DS', 'Data Structures'], ['cs.ET', 'Emerging Technologies'],
      ['cs.FL', 'Formal Languages'], ['cs.GL', 'General Literature'], ['cs.GR', 'Graphics'],
      ['cs.GT', 'Game Theory'], ['cs.HC', 'Human-Computer Interaction'], ['cs.IR', 'Information Retrieval'],
      ['cs.IT', 'Information Theory'], ['cs.LG', 'Machine Learning'], ['cs.LO', 'Logic in CS'],
      ['cs.MA', 'Multiagent Systems'], ['cs.MM', 'Multimedia'], ['cs.MS', 'Mathematical Software'],
      ['cs.NA', 'Numerical Analysis'], ['cs.NE', 'Neural Computing'], ['cs.NI', 'Networking'],
      ['cs.OH', 'Other CS'], ['cs.OS', 'Operating Systems'], ['cs.PF', 'Performance'],
      ['cs.PL', 'Programming Languages'], ['cs.RO', 'Robotics'], ['cs.SC', 'Symbolic Computation'],
      ['cs.SD', 'Sound'], ['cs.SE', 'Software Engineering'], ['cs.SI', 'Social Networks'],
      ['cs.SY', 'Systems and Control'],
    ],
  },
  {
    id: 'eess',
    name: '电气工程与系统科学',
    categories: [
      ['eess.AS', 'Audio and Speech'], ['eess.IV', 'Image and Video'], ['eess.SP', 'Signal Processing'],
      ['eess.SY', 'Systems and Control'],
    ],
  },
  {
    id: 'math',
    name: '数学',
    categories: [
      ['math.AC', 'Commutative Algebra'], ['math.AG', 'Algebraic Geometry'], ['math.AP', 'Analysis of PDEs'],
      ['math.AT', 'Algebraic Topology'], ['math.CA', 'Classical Analysis'], ['math.CO', 'Combinatorics'],
      ['math.CT', 'Category Theory'], ['math.CV', 'Complex Variables'], ['math.DG', 'Differential Geometry'],
      ['math.DS', 'Dynamical Systems'], ['math.FA', 'Functional Analysis'], ['math.GM', 'General Mathematics'],
      ['math.GN', 'General Topology'], ['math.GR', 'Group Theory'], ['math.GT', 'Geometric Topology'],
      ['math.HO', 'History and Overview'], ['math.IT', 'Information Theory'], ['math.KT', 'K-Theory'],
      ['math.LO', 'Logic'], ['math.MG', 'Metric Geometry'], ['math.MP', 'Mathematical Physics'],
      ['math.NA', 'Numerical Analysis'], ['math.NT', 'Number Theory'], ['math.OA', 'Operator Algebras'],
      ['math.OC', 'Optimization and Control'], ['math.PR', 'Probability'], ['math.QA', 'Quantum Algebra'],
      ['math.RA', 'Rings and Algebras'], ['math.RT', 'Representation Theory'], ['math.SG', 'Symplectic Geometry'],
      ['math.SP', 'Spectral Theory'], ['math.ST', 'Statistics Theory'],
    ],
  },
  {
    id: 'stat',
    name: '统计学',
    categories: [
      ['stat.AP', 'Applications'], ['stat.CO', 'Computation'], ['stat.ME', 'Methodology'],
      ['stat.ML', 'Machine Learning'], ['stat.OT', 'Other Statistics'], ['stat.TH', 'Statistics Theory'],
    ],
  },
  {
    id: 'physics',
    name: '物理',
    categories: [
      ['astro-ph.CO', 'Cosmology'], ['astro-ph.EP', 'Earth and Planetary'], ['astro-ph.GA', 'Galaxies'],
      ['astro-ph.HE', 'High Energy Astro'], ['astro-ph.IM', 'Instrumentation'], ['astro-ph.SR', 'Solar and Stellar'],
      ['cond-mat.dis-nn', 'Disordered Systems'], ['cond-mat.mes-hall', 'Mesoscale'], ['cond-mat.mtrl-sci', 'Materials Science'],
      ['cond-mat.other', 'Other Condensed Matter'], ['cond-mat.quant-gas', 'Quantum Gases'], ['cond-mat.soft', 'Soft Matter'],
      ['cond-mat.stat-mech', 'Statistical Mechanics'], ['cond-mat.str-el', 'Strongly Correlated'], ['cond-mat.supr-con', 'Superconductivity'],
      ['gr-qc', 'General Relativity'], ['hep-ex', 'HEP Experiment'], ['hep-lat', 'HEP Lattice'],
      ['hep-ph', 'HEP Phenomenology'], ['hep-th', 'HEP Theory'], ['math-ph', 'Mathematical Physics'],
      ['nlin.AO', 'Adaptation'], ['nlin.CD', 'Chaotic Dynamics'], ['nlin.CG', 'Cellular Automata'],
      ['nlin.PS', 'Pattern Formation'], ['nlin.SI', 'Integrable Systems'], ['nucl-ex', 'Nuclear Experiment'],
      ['nucl-th', 'Nuclear Theory'], ['physics.acc-ph', 'Accelerator Physics'], ['physics.ao-ph', 'Atmospheric Physics'],
      ['physics.app-ph', 'Applied Physics'], ['physics.atom-ph', 'Atomic Physics'], ['physics.bio-ph', 'Biological Physics'],
      ['physics.chem-ph', 'Chemical Physics'], ['physics.class-ph', 'Classical Physics'], ['physics.comp-ph', 'Computational Physics'],
      ['physics.data-an', 'Data Analysis'], ['physics.flu-dyn', 'Fluid Dynamics'], ['physics.gen-ph', 'General Physics'],
      ['physics.geo-ph', 'Geophysics'], ['physics.ins-det', 'Instrumentation and Detectors'], ['physics.med-ph', 'Medical Physics'],
      ['physics.optics', 'Optics'], ['physics.plasm-ph', 'Plasma Physics'], ['physics.soc-ph', 'Physics and Society'],
      ['physics.space-ph', 'Space Physics'], ['quant-ph', 'Quantum Physics'],
    ],
  },
  {
    id: 'q-bio',
    name: '定量生物学',
    categories: [
      ['q-bio.BM', 'Biomolecules'], ['q-bio.CB', 'Cell Behavior'], ['q-bio.GN', 'Genomics'],
      ['q-bio.MN', 'Molecular Networks'], ['q-bio.NC', 'Neurons and Cognition'], ['q-bio.OT', 'Other'],
      ['q-bio.PE', 'Populations and Evolution'], ['q-bio.QM', 'Quantitative Methods'], ['q-bio.SC', 'Subcellular'],
      ['q-bio.TO', 'Tissues and Organs'],
    ],
  },
  {
    id: 'q-fin',
    name: '定量金融',
    categories: [
      ['q-fin.CP', 'Computational Finance'], ['q-fin.EC', 'Economics'], ['q-fin.GN', 'General Finance'],
      ['q-fin.MF', 'Mathematical Finance'], ['q-fin.PM', 'Portfolio Management'], ['q-fin.PR', 'Pricing'],
      ['q-fin.RM', 'Risk Management'], ['q-fin.ST', 'Statistical Finance'], ['q-fin.TR', 'Trading'],
    ],
  },
  {
    id: 'econ',
    name: '经济学',
    categories: [
      ['econ.EM', 'Econometrics'], ['econ.GN', 'General Economics'], ['econ.TH', 'Theoretical Economics'],
    ],
  },
];

export const CATEGORY_SET = new Set(
  ARXIV_GROUPS.flatMap((group) => group.categories.map(([id]) => id)),
);

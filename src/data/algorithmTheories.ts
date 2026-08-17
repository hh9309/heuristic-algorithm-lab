export interface AlgorithmTheory {
  id: string;
  name: string;
  englishName: string;
  category: string;
  natureMetaphor: string;
  tagline: string;
  color: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;

  // 1. 核心思想与自然拟态
  philosophy: {
    origin: string;
    intuition: string;
    coreHypothesis: string;
    explorationVsExploitation: string;
  };

  // 2. 核心数学机制与算子
  mechanisms: {
    title: string;
    description: string;
    formula?: string;
    formulaExplanation?: string;
    keyOperators: {
      name: string;
      principle: string;
      mathDetails?: string;
    }[];
  };

  // 3. 详细执行流程
  workflow: {
    steps: {
      stepNum: string;
      title: string;
      description: string;
      details: string[];
    }[];
    pseudocode: string;
  };

  // 4. 超参数调优指南
  parametersGuide: {
    paramName: string;
    symbol: string;
    typicalRange: string;
    impact: string;
    recommendation: string;
  }[];

  // 5. 优势、局限与工程场景
  evaluation: {
    pros: string[];
    cons: string[];
    bestScenarios: string[];
    countermeasures: string[];
  };
}

export const FIVE_ALGORITHMS_THEORY: AlgorithmTheory[] = [
  {
    id: 'GA',
    name: '遗传算法',
    englishName: 'Genetic Algorithm (GA)',
    category: '演化计算 / 群体智能',
    natureMetaphor: '达尔文生物自然选择与孟德尔遗传基因重组学说',
    tagline: '“物竞天择，适者生存”——通过种群编码、选择、交叉与变异驱动解空间全局搜索',
    color: '#10b981',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-500',
    accentText: 'text-emerald-700',

    philosophy: {
      origin: '由美国密歇根大学 John Holland 教授于 1975 年提出，后经 David Goldberg 等人推广。',
      intuition:
        '将优化问题的候选解抽象为生物体“染色体（Chromosome）”，将目标函数值映射为环境“适应度（Fitness）”。种群中适应度高的个体有更高概率繁衍后代，优质基因片段（积木块 Building Blocks）在多代杂交重组中不断富集，最终收敛于全局最优或近似最优解。',
      coreHypothesis:
        '【Holland 模式定理与积木块假说】：低阶、短定义长度、高平均适应度的优良模式（Schema），在代际演化中以指数级增长速率扩散，协同拼接构成更复杂的高阶优质解。',
      explorationVsExploitation:
        '交叉算子 (Crossover) 负责大范围重组探索 (Exploration)，变异算子 (Mutation) 负责维持多样性与微调扰动，选择算子 (Selection) 施加环境选择压力 (Exploitation)。',
    },

    mechanisms: {
      title: '核心数学机制与三大遗传算子',
      description:
        '遗传算法的性能取决于染色体编码设计、适应度评价函数的尺度变换，以及选择、交叉、变异算子的协同配合。',
      formula:
        'E[m(H, t+1)] \\ge m(H, t) \\cdot \\frac{f(H)}{\\bar{f}} \\left[ 1 - P_c \\frac{\\delta(H)}{L - 1} - o(H) P_m \\right]',
      formulaExplanation:
        '【模式定理数学表达式】：m(H, t) 为代际 t 中模式 H 的个体数，f(H) 为模式平均适应度，P_c 为交叉概率，δ(H) 为定义长度，o(H) 为阶数，P_m 为基因位变异概率。',
      keyOperators: [
        {
          name: '1. 染色体编码 (Chromosome Encoding)',
          principle:
            '根据问题属性选择二进制编码 (0-1)、实数编码 (连续函数优化) 或排列序编码 (Permutation Encoding，如 TSP 路径 [2, 5, 1, 4, 3])。排列编码必须保证每个节点不重复、不遗漏。',
        },
        {
          name: '2. 选择算子 (Selection Operator)',
          principle:
            '轮盘赌选择 (Roulette Wheel)：个体被选中的概率与其适应度成正比 P_i = f_i / ∑f_k；锦标赛选择 (Tournament Selection)：随机抽取 k 个个体，挑选适应度最高者胜出（抗尺度失真能力强）。',
        },
        {
          name: '3. 交叉算子 (Crossover Operator)',
          principle:
            '针对 TSP 排列编码常用：顺序交叉 (OX, Order Crossover) 继承父代局部相对顺序；部分映射交叉 (PMX) 建立冲突映射关系；循环交叉 (CX) 保持绝对位置特征。',
        },
        {
          name: '4. 变异算子 (Mutation Operator)',
          principle:
            '对换变异 (Swap)、逆转算子 (2-opt Inversion，截取基因片段反序插入)、单点插入变异 (Insert)。逆转算子消除交叉路径交叉最为高效。',
        },
        {
          name: '5. 精英保留策略 (Elitism Strategy)',
          principle:
            '强制将当前代适应度最高的前 1~2 个最优个体直接无损复制到下一代，防止优质基因因交叉变异随机性而被破坏，保证全局最优解单调不退化。',
        },
      ],
    },

    workflow: {
      steps: [
        {
          stepNum: 'Step 1',
          title: '种群初始化 (Population Initialization)',
          description: '随机生成规模为 N 的初始染色体种群 P(0)，初始化代数计数器 t = 0。',
          details: [
            '对 TSP：生成 N 个不重复城市排列序列。',
            '可注入少量贪心最近邻解 (Nearest Neighbor) 加速初始收敛。',
          ],
        },
        {
          stepNum: 'Step 2',
          title: '适应度评估 (Fitness Evaluation)',
          description: '计算种群中每个个体的目标函数值，并转换为非负适应度得分。',
          details: [
            '最小化问题通常取 Fitness = 1 / (Total_Cost + ε) 或 Fitness = Max_Cost - Current_Cost。',
            '记录当前代最优个体与历史全局最优个体 gbest。',
          ],
        },
        {
          stepNum: 'Step 3',
          title: '选择父代 (Selection)',
          description: '应用锦标赛选择或轮盘赌选择，从当前种群 P(t) 中遴选优良父代进入交配池。',
          details: ['高适应度个体获得更多繁殖机会，低适应度个体逐步被淘汰。'],
        },
        {
          stepNum: 'Step 4',
          title: '交叉重组 (Crossover)',
          description: '以交叉概率 P_c 两两配对父代个体，执行 OX / PMX 算子生成子代个体。',
          details: ['未触发交叉的个体直接原样复制到子代种群。'],
        },
        {
          stepNum: 'Step 5',
          title: '基因变异 (Mutation)',
          description: '以变异概率 P_m 对子代个体执行 2-opt 逆转或对换扰动。',
          details: ['维持种群基因多样性，防止算法早期陷入局部极值。'],
        },
        {
          stepNum: 'Step 6',
          title: '精英替换与终止判定 (Elitism & Termination)',
          description: '应用精英保留覆盖最差个体，检查是否达到最大代数 Max_Gen 或连续停滞阈值。',
          details: [
            '若满足终止条件：输出历史全局最优解与收敛指标。',
            '若未满足：t = t + 1，返回 Step 2 继续迭代。',
          ],
        },
      ],
      pseudocode: `Algorithm: Genetic_Algorithm(Problem, N, MaxGen, Pc, Pm)
Input: 优化问题, 种群规模 N, 最大迭代代数 MaxGen, 交叉率 Pc, 变异率 Pm
Output: 全局最优解 BestSolution

1: P(0) ← InitializePopulation(N)
2: EvaluateFitness(P(0))
3: BestSolution ← GetBestIndividual(P(0))
4: for t = 1 to MaxGen do
5:     Parents ← Selection(P(t-1))          // 锦标赛/轮盘赌选择
6:     Offspring ← []
7:     for each pair (Parent1, Parent2) in Parents do
8:         if rand() < Pc then
9:             Child1, Child2 ← Crossover_OX(Parent1, Parent2)
10:        else
11:            Child1, Child2 ← Parent1, Parent2
12:        end if
13:        Child1 ← Mutate_2Opt(Child1, Pm)
14:        Child2 ← Mutate_2Opt(Child2, Pm)
15:        Offspring.append(Child1, Child2)
16:    end for
17:    EvaluateFitness(Offspring)
18:    P(t) ← ApplyElitism(Offspring, BestSolution) // 精英保留
19:    if CurrentBest(P(t)) is better than BestSolution then
20:        BestSolution ← CurrentBest(P(t))
21:    end if
22: end for
23: return BestSolution`,
    },

    parametersGuide: [
      {
        paramName: '种群规模 (Population Size)',
        symbol: 'N',
        typicalRange: '30 ~ 200',
        impact: '过小导致多样性匮乏易早熟；过大显著增加单代评估计算开销。',
        recommendation: '城市规模 30~50 时推荐 N=50~100；更大规模可增至 150。',
      },
      {
        paramName: '交叉概率 (Crossover Rate)',
        symbol: 'P_c',
        typicalRange: '0.70 ~ 0.95',
        impact: '过低导致优良基因片段重组缓慢；过高破坏已成型的积木块。',
        recommendation: '推荐设为 0.80 ~ 0.90，配合精英保留策略。',
      },
      {
        paramName: '变异概率 (Mutation Rate)',
        symbol: 'P_m',
        typicalRange: '0.01 ~ 0.10',
        impact: '过低无法跳出局部极值；过高使算法退化为纯随机游走。',
        recommendation: '推荐 0.02 ~ 0.05，或采用动态自适应变异率。',
      },
      {
        paramName: '精英保留数 (Elite Count)',
        symbol: 'E',
        typicalRange: '1 ~ 3',
        impact: '保证历史最优解不丢失，但过大可能加速种群同质化。',
        recommendation: '通常保留 1~2 个绝对最优个体。',
      },
    ],

    evaluation: {
      pros: [
        '全局搜索能力极强，多点并行搜索天然具备抵御局部陷阱的韧性。',
        '对目标函数无连续性、可微性或凸性要求，普适性极广。',
        '极易与 2-opt、局部搜索算子结合构建模因算法 (Memetic Algorithm)。',
      ],
      cons: [
        '后期收敛速度放缓，局部微调开发 (Exploitation) 能力相对较弱。',
        '染色体交叉变异的编码约束处理开销较大（需规避非法环路）。',
        '超参数敏感度高，需针对不同问题精细调校。',
      ],
      bestScenarios: [
        '大规模旅行商问题 (TSP) 与车辆路径规划 (CVRP)。',
        '作业车间调度问题 (JSP) 析取图序列分配。',
        '多目标 Pareto 前沿求解 (NSGA-II / SPEA2)。',
      ],
      countermeasures: [
        '引入自适应交叉变异机制：当种群多样性低于阈值时，自动提高 P_m。',
        '灾变重启机制 (Cataclysmic Mutation)：检测到连续 20 代无提升时保留精英并重启种群。',
      ],
    },
  },

  {
    id: 'SA',
    name: '模拟退火算法',
    englishName: 'Simulated Annealing (SA)',
    category: '物理仿生优化 / 随机局部搜索',
    natureMetaphor: '固体物理学中高温熔融状态逐渐冷却结晶形成晶格最低能量基态的过程',
    tagline: '“高热随机漫步，低温微调结晶”——Metropolis 准则允许以概率接受劣解以跳出局部极小',
    color: '#f59e0b',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-500',
    accentText: 'text-amber-700',

    philosophy: {
      origin: 'Kirkpatrick 等人于 1983 年受 Metropolis 蒙特卡洛统计物理算法启发提出。',
      intuition:
        '将优化问题的目标函数等价为固体的“内能 E”，将控制参数等价为“温度 T”。高温时粒子热运动剧烈，算法自由探索广阔解空间；随着温度按降温表逐渐降低，接受劣解的概率指数级递减；最终系统在低温下淬火结晶，稳定在全局最优低能态。',
      coreHypothesis:
        '【渐进收敛性定理】：当初始温度足够高、降温速率满足对数衰减且各温度下马尔可夫链充分迭代时，模拟退火算法以概率 1 收敛到全局最优解。',
      explorationVsExploitation:
        '高温阶段以高概率接受劣解（主导大范围勘探 Exploration），低温阶段仅接受更优解或微小劣解（主导高精度局部开发 Exploitation）。',
    },

    mechanisms: {
      title: 'Metropolis-Hastings 接受准则与降温调度',
      description:
        '每次在当前解的邻域内随机产生一个扰动新解，计算目标函数增量 ΔE。若新解更优则 100% 接受；若新解变差，则按玻尔兹曼概率公式计算接受几率。',
      formula:
        'P(\\text{accept}) = \\begin{cases} 1, & \\text{if } \\Delta E \\le 0 \\\\ \\exp\\left(-\\frac{\\Delta E}{T}\\right), & \\text{if } \\Delta E > 0 \\end{cases}',
      formulaExplanation:
        '【Metropolis 判据】：ΔE = f(x_new) - f(x_current) 为能量增量。随着温度 T 趋近于 0，exp(-ΔE/T) 趋近于 0，退化为贪心下降法。',
      keyOperators: [
        {
          name: '1. 邻域扰动算子 (Neighborhood Generation)',
          principle:
            '对当前解产生微小扰动：2-opt 路径逆转、节点两两交换 (Swap)、单节点插入 (Insert)。扰动幅度需适中，过大破坏结构，过小步长过窄。',
        },
        {
          name: '2. 初始温度 T_0 设定机制',
          principle:
            '初始温度应使初始劣解接受率达到 80%~90%。常用方法：预采样若干组随机邻域解，计算平均绝对能量差 ΔE_avg，令 T_0 = -ΔE_avg / ln(0.85)。',
        },
        {
          name: '3. 降温函数 (Cooling Schedule)',
          principle:
            '几何降温 (Geometric): T_{k+1} = α · T_k (α 通常在 0.90 ~ 0.99)；对数降温: T_k = c / ln(1+k)；自适应回火 (Re-annealing): 检测到长期停滞时适度升温。',
        },
        {
          name: '4. 马尔可夫链长 (Markov Chain Length L)',
          principle:
            '在每个恒定温度 T 下执行的邻域搜索次数。通常设为问题规模的线性倍数（如 L = 100 · N 或 L = N(N-1)/2）。',
        },
      ],
    },

    workflow: {
      steps: [
        {
          stepNum: 'Step 1',
          title: '参数初始化 (Initialization)',
          description: '生成初始可行解 x_0，设定初始温度 T_0、终止温度 T_end、降温系数 α 与链长 L。',
          details: ['令当前解 x = x_0，历史全局最优解 best = x_0，当前温度 T = T_0。'],
        },
        {
          stepNum: 'Step 2',
          title: '同温马尔可夫链迭代 (Equilibrium Loop)',
          description: '在当前温度 T 下，循环执行 L 次邻域搜索与状态转移判定。',
          details: [
            '利用 2-opt 或 Swap 算子生成邻域新候选解 x_new。',
            '计算目标函数能量差 ΔE = Cost(x_new) - Cost(x)。',
          ],
        },
        {
          stepNum: 'Step 3',
          title: 'Metropolis 准则判定 (Acceptance Rule)',
          description: '若 ΔE < 0，无条件接受 x = x_new；若 ΔE ≥ 0，生成随机数 r ∈ [0, 1]。',
          details: [
            '若 r < exp(-ΔE / T)，仍接受新解 x = x_new（跳出局部极小）。',
            '否则拒绝新解，保持原状态 x 不变。',
          ],
        },
        {
          stepNum: 'Step 4',
          title: '更新全局最优解 (Update Best)',
          description: '若 Cost(x) < Cost(best)，则同步更新全局最优解 best = x。',
          details: ['确保即使后续算法因探索高温波动跳出，也不会丢失历史上找到的最好解。'],
        },
        {
          stepNum: 'Step 5',
          title: '降温更新 (Cooling)',
          description: '完成 L 次迭代后，执行降温操作 T = α · T。',
          details: ['温度逐步降低，接受恶化解的概率逐渐下降。'],
        },
        {
          stepNum: 'Step 6',
          title: '终止判定 (Termination)',
          description: '检查是否满足 T < T_end 或连续多个温度周期未更新最优解。',
          details: ['满足则终止并输出最优解 best；否则返回 Step 2 进入下一温度循环。'],
        },
      ],
      pseudocode: `Algorithm: Simulated_Annealing(Problem, T0, Tend, alpha, L)
Input: 优化问题, 初温 T0, 终止温度 Tend, 降温系数 alpha, 链长 L
Output: 全局最优解 BestSolution

1: CurrentSol ← GenerateInitialSolution()
2: BestSolution ← CurrentSol
3: T ← T0
4: while T > Tend do
5:     for step = 1 to L do
6:         NewSol ← GenerateNeighborhood_2Opt(CurrentSol)
7:         deltaE ← EvaluateCost(NewSol) - EvaluateCost(CurrentSol)
8:         if deltaE < 0 then
9:             CurrentSol ← NewSol
10:            if EvaluateCost(CurrentSol) < EvaluateCost(BestSolution) then
11:                BestSolution ← CurrentSol
12:            end if
13:        else
14:            prob ← exp(-deltaE / T)
15:            if rand() < prob then
16:                CurrentSol ← NewSol
17:            end if
18:        end if
19:    end for
20:    T ← alpha * T                   // 几何降温
21: end while
22: return BestSolution`,
    },

    parametersGuide: [
      {
        paramName: '初始温度 (Initial Temperature)',
        symbol: 'T_0',
        typicalRange: '1000 ~ 10000',
        impact: '过高浪费大量计算在无意义随机游走；过低退化为爬山法，无法跳出局部极小。',
        recommendation: '应保证初始劣解接受率达到 80% 左右。',
      },
      {
        paramName: '降温系数 (Cooling Rate)',
        symbol: 'α',
        typicalRange: '0.90 ~ 0.99',
        impact: 'α 越接近 1 搜索越充分但耗时越长；α 过小易淬火陷入劣解。',
        recommendation: '标准工业算例推荐 α = 0.95 ~ 0.98。',
      },
      {
        paramName: '马尔可夫链长 (Markov Length)',
        symbol: 'L',
        typicalRange: '50 ~ 500',
        impact: '决定每个温度下热平衡程度。过短未达平稳分布；过长总体计算过慢。',
        recommendation: '建议设为 3~5 倍的城市/决策变量数量。',
      },
      {
        paramName: '终止温度 (Stopping Temp)',
        symbol: 'T_{end}',
        typicalRange: '0.01 ~ 1.0',
        impact: '决定退火停止阈值。',
        recommendation: '设为 0.1 或当接受率低于 1% 时提前终止。',
      },
    ],

    evaluation: {
      pros: [
        '单点搜索内存开销极低（仅需保存当前解与全局最优解）。',
        '具有严谨的统计物理理论支撑，渐进收敛性有完备数学证明。',
        '实现简单，极其适合作为其他群体智能算法的局部深度搜索插件。',
      ],
      cons: [
        '单点轨迹搜索容易受初始解质量与邻域算子定义方式制约。',
        '难以直接利用群体协作信息（缺乏群体历史经验共享机制）。',
        '降温慢导致整体耗时较长，对参数 α 和 T_0 高度敏感。',
      ],
      bestScenarios: [
        '连续函数多峰极值优化、超大规模集成电路 (VLSI) 芯片布线。',
        '组合图划分与旅行商问题。',
        '作为遗传算法或蚁群算法末端的 2-opt 深度退火抛光器。',
      ],
      countermeasures: [
        '混合自适应升温：当连续 5 个降温阶段最优解未提升时，将 T 重置为 0.5 * T_0。',
        '并行模拟退火 (Parallel SA)：启动多条独立退火链并定期交换最优解。',
      ],
    },
  },

  {
    id: 'ACO',
    name: '蚁群优化算法',
    englishName: 'Ant Colony Optimization (ACO)',
    category: '群体智能 / 仿生协作计算',
    natureMetaphor: '自然界真实蚁群通过信息素分泌与正反馈追踪寻找最短觅食路径',
    tagline: '“群体残留痕迹，分布式正反馈”——基于信息素浓度与启发式先验协同构造高质量回路',
    color: '#8b5cf6',
    accentBg: 'bg-purple-50',
    accentBorder: 'border-purple-500',
    accentText: 'text-purple-700',

    philosophy: {
      origin: '由意大利学者 Marco Dorigo 等人于 1991 年在博士论文中首次提出 Ant System (AS)。',
      intuition:
        '单个蚂蚁认知能力极其有限，但蚁群在移动路径上会释放化学信息素 (Pheromone)。路径越短，往返蚂蚁频率越高，残留信息素积累越快；后来的蚂蚁倾向于选择信息素浓度更高的路径。这种正反馈协同机制驱动整个群体涌现出寻找全局最短路径的群体智能。',
      coreHypothesis:
        '【信息素正反馈与自组织原理】：通过信息素挥发（遗忘历史次优）与信息素增强（奖励优良路径）的动态博弈，群体解从随机分散状态迅速自组织收敛至最优解流形。',
      explorationVsExploitation:
        '启发式启发因子 β 引导基于距离的贪心选择 (Exploitation)；信息素因子 α 引导基于历史群体经验的选择；信息素挥发率 ρ 确保探索新路径的自由度 (Exploration)。',
    },

    mechanisms: {
      title: '状态转移概率方程与信息素动态更新',
      description:
        '蚂蚁依据轮盘赌规则从当前节点选择下一个候选节点，转移概率由边上的信息素浓度 τ 与先验启发能见度 η 共同决定。',
      formula:
        'P_{ij}^k = \\frac{[\\tau_{ij}]^\\alpha \\cdot [\\eta_{ij}]^\\beta}{\\sum_{l \\in \\text{allowed}_k} [\\tau_{il}]^\\alpha \\cdot [\\eta_{il}]^\\beta}, \\quad \\tau_{ij}(t+1) = (1-\\rho)\\tau_{ij}(t) + \\sum_{k=1}^m \\Delta \\tau_{ij}^k',
      formulaExplanation:
        '【转移与更新模型】：τ_ij 为边 (i,j) 上的信息素，η_ij = 1/d_ij 为启发式能见度；α 为信息素重要度，β 为启发因子重要度；ρ ∈ (0,1) 为信息素挥发系数。',
      keyOperators: [
        {
          name: '1. 路径构造 (Tour Construction)',
          principle:
            '每只蚂蚁维护一个禁忌表 (Tabu / Allowed List)。蚂蚁根据转移概率公式逐一挑选下一个未访问城市，直至所有城市访问完毕形成闭合回路。',
        },
        {
          name: '2. 信息素挥发机制 (Pheromone Evaporation)',
          principle:
            '每轮结束后，所有边上的信息素按比例衰减 τ_{ij} = (1-ρ) · τ_{ij}，避免早期次优路径信息素无节制累积导致搜索过早停滞。',
        },
        {
          name: '3. 蚁周模型增量释放 (Ant-Cycle Model)',
          principle:
            '蚂蚁 k 完成回路后，在其经过的所有边上释放信息素 Δτ_{ij}^k = Q / L_k，其中 Q 为常数，L_k 为该蚂蚁的总路径长度（路径越短释放越多）。',
        },
        {
          name: '4. MAX-MIN Ant System (MMAS) 上下界约束',
          principle:
            'Stützle 等提出的经典改进：限制信息素浓度在 [τ_min, τ_max] 之间；且仅允许每轮最优蚂蚁或全局最优蚂蚁释放信息素，极大提升求解精度。',
        },
      ],
    },

    workflow: {
      steps: [
        {
          stepNum: 'Step 1',
          title: '参数与信息素初始化 (Initialization)',
          description: '初始化信息素矩阵 τ_{ij} = τ_0，启发式能见度矩阵 η_{ij} = 1 / d_{ij}。',
          details: ['设定蚂蚁数量 m、参数 α, β, ρ, Q，初始迭代计数 iter = 1。'],
        },
        {
          stepNum: 'Step 2',
          title: '蚂蚁出发与路径构造 (Construct Tours)',
          description: '将 m 只蚂蚁随机放置在各城市起点，清空各自的禁忌表并将起点加入。',
          details: [
            '对每只蚂蚁，按转移概率公式 P_{ij}^k 逐步选择下一个城市，直至完成全回路。',
            '计算每只蚂蚁的路径总长度 L_k (k=1...m)。',
          ],
        },
        {
          stepNum: 'Step 3',
          title: '局部优化与最优解记录 (Local Search & Record)',
          description: '对每只蚂蚁生成的路径执行快速 2-opt 局部优化，记录当前代最优解与全局最优解。',
          details: ['更新全局最优路径记录 gbest。'],
        },
        {
          stepNum: 'Step 4',
          title: '信息素挥发与全局更新 (Pheromone Update)',
          description: '执行信息素挥发，并根据代际最优或全局最优蚂蚁更新信息素矩阵。',
          details: [
            'τ_{ij} = (1 - ρ) · τ_{ij} + Δτ_{ij}',
            '若采用 MMAS，强制截断使 τ_{ij} ∈ [τ_min, τ_max]。',
          ],
        },
        {
          stepNum: 'Step 5',
          title: '终止判定 (Termination Check)',
          description: '检查是否达到最大迭代次数 Max_Iter 或信息素完全饱和停滞。',
          details: [
            '若满足：输出全局最短路径与目标距离。',
            '若未满足：清空蚂蚁禁忌表，iter = iter + 1，返回 Step 2。',
          ],
        },
      ],
      pseudocode: `Algorithm: Ant_Colony_Optimization(Problem, m, MaxIter, alpha, beta, rho, Q)
Input: 优化问题, 蚂蚁数量 m, 最大代数 MaxIter, 参数 alpha, beta, rho, Q
Output: 全局最优路径 BestTour

1: InitializePheromone(tau, tau0)
2: ComputeHeuristicMatrix(eta)
3: BestTour ← Infinity
4: for iter = 1 to MaxIter do
5:     Ants ← PlaceAntsRandomly(m)
6:     for each ant in Ants do
7:         while not ant.isTourComplete() do
8:             nextCity ← SelectNextCity(ant, tau, eta, alpha, beta)
9:             ant.moveTo(nextCity)
10:        end while
11:        ant.tour ← Quick_2Opt(ant.tour)
12:        if ant.tourLength < BestTour.length then
13:            BestTour ← ant.tour
14:        end if
15:    end for
16:    tau ← (1 - rho) * tau                  // 信息素挥发
17:    for each edge (i,j) in BestTour do
18:        tau[i][j] ← tau[i][j] + (Q / BestTour.length) // 全局信息素增强
19:    end for
20:    tau ← Clamp(tau, tau_min, tau_max)     // MMAS 上下界约束
21: end for
22: return BestTour`,
    },

    parametersGuide: [
      {
        paramName: '信息素重要度 (Pheromone Weight)',
        symbol: 'α',
        typicalRange: '1.0 ~ 2.0',
        impact: 'α 过大导致蚂蚁盲目追随早期信息素，迅速早熟收敛陷入局部最优。',
        recommendation: '推荐 α = 1.0，使历史经验与贪心先验保持平衡。',
      },
      {
        paramName: '启发式因子重要度 (Heuristic Weight)',
        symbol: 'β',
        typicalRange: '2.0 ~ 5.0',
        impact: 'β 过大导致算法退化为贪心最近邻算法；过小导致搜索缺乏几何先验引导。',
        recommendation: '推荐 β = 2.0 ~ 3.5。',
      },
      {
        paramName: '信息素挥发系数 (Evaporation Rate)',
        symbol: 'ρ',
        typicalRange: '0.10 ~ 0.50',
        impact: 'ρ 过小导致历史错误信息素残留时间过长；ρ 过大导致无法形成有效正反馈。',
        recommendation: '推荐 ρ = 0.1 ~ 0.2。',
      },
      {
        paramName: '蚂蚁数量 (Ant Count)',
        symbol: 'm',
        typicalRange: '20 ~ 60',
        impact: '数量过少信息素更新稀疏；数量过多单代构造计算量线性激增。',
        recommendation: '通常设为等于城市数量或 30~50 只。',
      },
    ],

    evaluation: {
      pros: [
        '针对离散图论与路径规划问题（如 TSP、VRP、网络路由）天然契合度最高。',
        '正反馈机制使优良解能够以极快速度在全图路径中扩散沉淀。',
        '分布式计算架构，多只蚂蚁之间可完全实现并行化路径构造。',
      ],
      cons: [
        '计算复杂度随城市节点数平方级 $O(m \\cdot n^2)$ 上升，构造过程较耗时。',
        '易出现“搜索停滞 (Stagnation)”现象，所有蚂蚁由于正反馈过强走完全相同路径。',
        '连续空间优化能力较弱（需扩展为 $\\text{ACO}_\\mathbb{R}$）。',
      ],
      bestScenarios: [
        '城市交通与动态物流配送路径规划 (VRP, VRPTW)。',
        '通信与电网网络拓扑多约束数据包路由。',
        '流水车间调度与芯片布线规划。',
      ],
      countermeasures: [
        '实施 MMAS 机制：设定严格的 [τ_min, τ_max]，防止极端信息素悬殊。',
        '信息素平滑重置：检测到多样性归零停滞时，执行信息素部分均等化。',
      ],
    },
  },

  {
    id: 'PSO',
    name: '粒子群优化算法',
    englishName: 'Particle Swarm Optimization (PSO)',
    category: '群体智能 / 仿生动力学',
    natureMetaphor: '鸟群在开阔空间协同搜寻食物源的群体运动与信息共享行为',
    tagline: '“个体认知记忆，群体社会领航”——速度与位置向量双驱动的高效空间追逐优化',
    color: '#06b6d4',
    accentBg: 'bg-cyan-50',
    accentBorder: 'border-cyan-500',
    accentText: 'text-cyan-700',

    philosophy: {
      origin: '由社会心理学家 James Kennedy 和电气工程师 Russell Eberhart 于 1995 年共同提出。',
      intuition:
        '鸟群在空中飞行觅食时，没有中央指挥官。每只鸟（粒子）根据自身历史上找到的最佳觅食点（个体认知经验 pbest）以及整个鸟群目前发现的最佳觅食点（群体社会经验 gbest），动态调整自身的速度向量与飞翔方向，最终整个群体高效汇聚在食物最丰富区域。',
      coreHypothesis:
        '【速度-位置动力学演化假说】：通过惯性、自我认知和社会认知三项加速度合成，粒子群在连续或离散解空间中形成受控的向心追逐与震荡搜索。',
      explorationVsExploitation:
        '惯性权重 w 维持粒子沿原方向高速飞行的惯性（主导全局探索 Exploration）；认知学习因子 c1 与社会学习因子 c2 分别拉动粒子向个体与群体历史极值靠拢（主导局部开发 Exploitation）。',
    },

    mechanisms: {
      title: '标准速度-位置更新方程与离散置换扩展',
      description:
        '在连续空间中，粒子通过速度向量累加更新位置；在离散 TSP 空间中，利用“交换子 (Swap Operator)”与“交换序 (Swap Sequence)”定义代数运算。',
      formula:
        'v_i^{t+1} = w v_i^t + c_1 r_1 (pbest_i - x_i^t) + c_2 r_2 (gbest - x_i^t), \\quad x_i^{t+1} = x_i^t + v_i^{t+1}',
      formulaExplanation:
        '【连续空间经典速度方程】：w 为惯性权重，c1 为个体认知加速常数，c2 为社会协作加速常数，r1, r2 ~ U(0,1) 为均匀随机扰动因子。',
      keyOperators: [
        {
          name: '1. 惯性权重递减策略 (Linear Decreasing Inertia)',
          principle:
            'Shi 和 Eberhart 提出的经典策略：w 从初期的 0.9 随迭代线性递减至末期的 0.4。初期大 w 增强全局探索能力，末期小 w 增强局部精细搜索能力。',
        },
        {
          name: '2. 离散交换子与交换序 (Swap Operator for TSP)',
          principle:
            '定义 SO(i, j) 为交换排列中位置 i 与 j 的元素。两个路径的差 (pbest - x) 表示为将路径 x 转换为 pbest 的最小交换子序列；乘法 c · SS 表示按概率保留序列中的交换子。',
        },
        {
          name: '3. 速度边界截断 (Velocity Clamping)',
          principle:
            '限制速度分量在 [-v_max, v_max] 内，防止粒子由于加速度过大发生“速度发散 (Swarm Explosion)”飞出有效解空间边界。',
        },
        {
          name: '4. 拓扑邻域模型 (Ring vs. Star Topology)',
          principle:
            '星型全局拓扑 (gbest)：所有粒子共享全局最优，收敛极快但易早熟；环形局部拓扑 (lbest)：粒子仅与左右邻居共享局部最优，收敛平缓但防早熟能力强。',
        },
      ],
    },

    workflow: {
      steps: [
        {
          stepNum: 'Step 1',
          title: '粒子群初始化 (Swarm Initialization)',
          description: '随机初始化粒子规模为 M 的位置向量 x_i 与速度向量 v_i。',
          details: [
            '初始化每个粒子的个体历史最优 pbest_i = x_i。',
            '评估适应度，挑选全局群体最优粒子 gbest。',
          ],
        },
        {
          stepNum: 'Step 2',
          title: '动态调整惯性权重 (Update Inertia)',
          description: '根据当前迭代代数更新权重：w(t) = w_max - (w_max - w_min) * (t / Max_Iter)。',
          details: ['保证搜索前期重全局、后期重局部。'],
        },
        {
          stepNum: 'Step 3',
          title: '速度与位置向量更新 (Velocity & Position Update)',
          description: '根据速度公式计算每个粒子的新速度 v_i，并实施 [-v_max, v_max] 截断。',
          details: [
            '将新速度累加至当前位置 x_i = x_i + v_i。',
            '对离散 TSP：执行交换序合成与排列更新。',
          ],
        },
        {
          stepNum: 'Step 4',
          title: '适应度评估与极值更新 (Evaluate & Update Bests)',
          description: '计算新位置的适应度值 Fitness(x_i)。',
          details: [
            '若 Fitness(x_i) 优于 Fitness(pbest_i)，则更新 pbest_i = x_i。',
            '若 Fitness(x_i) 优于 Fitness(gbest)，则更新 gbest = x_i。',
          ],
        },
        {
          stepNum: 'Step 5',
          title: '终止判定 (Termination)',
          description: '检查是否达到最大迭代次数 Max_Iter 或群体聚集方差低于精度要求。',
          details: ['满足则输出 gbest；否则返回 Step 2 继续迭代。'],
        },
      ],
      pseudocode: `Algorithm: Particle_Swarm_Optimization(Problem, M, MaxIter, w_max, w_min, c1, c2)
Input: 优化问题, 粒子数 M, 最大代数 MaxIter, 权重区间 [w_min, w_max], 学习常数 c1, c2
Output: 全局最优解 gbest

1: Swarm ← InitializeParticles(M)
2: for each particle i in Swarm do
3:     particle[i].pbest ← particle[i].x
4: end for
5: gbest ← GetBestParticle(Swarm).pbest
6: for t = 1 to MaxIter do
7:     w ← w_max - (w_max - w_min) * (t / MaxIter)
8:     for each particle i in Swarm do
9:         r1, r2 ← rand(0, 1), rand(0, 1)
10:        // 速度更新方程
11:        particle[i].v ← w * particle[i].v + 
12:                        c1 * r1 * (particle[i].pbest - particle[i].x) + 
13:                        c2 * r2 * (gbest - particle[i].x)
14:        particle[i].v ← ClampVelocity(particle[i].v, -v_max, v_max)
15:        particle[i].x ← particle[i].x + particle[i].v
16:        fitness ← Evaluate(particle[i].x)
17:        if fitness is better than Evaluate(particle[i].pbest) then
18:            particle[i].pbest ← particle[i].x
19:            if fitness is better than Evaluate(gbest) then
20:                gbest ← particle[i].x
21:            end if
22:        end if
23:    end for
24: end for
25: return gbest`,
    },

    parametersGuide: [
      {
        paramName: '惯性权重 (Inertia Weight)',
        symbol: 'w',
        typicalRange: '0.4 ~ 0.9',
        impact: '大 w 易于跳出局部极小；小 w 有利于收敛与局部微调。',
        recommendation: '线性递减策略 w = 0.9 → 0.4 为标准黄金配置。',
      },
      {
        paramName: '认知学习因子 (Cognitive Factor)',
        symbol: 'c_1',
        typicalRange: '1.5 ~ 2.5',
        impact: '拉动粒子向自身历史极值飞行的权重。过大导致粒子在个体极值周围盘旋。',
        recommendation: '推荐设为 c_1 = 2.0 (或与 c_2 满足 c_1 + c_2 = 4.0)。',
      },
      {
        paramName: '社会学习因子 (Social Factor)',
        symbol: 'c_2',
        typicalRange: '1.5 ~ 2.5',
        impact: '拉动粒子向全局极值飞行的权重。过大加速收敛但增加早熟风险。',
        recommendation: '推荐设为 c_2 = 2.0。',
      },
      {
        paramName: '最大速度限制 (Max Velocity)',
        symbol: 'v_{max}',
        typicalRange: '0.1 ~ 0.2 倍空间跨度',
        impact: '限制单步飞跃距离，防止粒子群发散。',
        recommendation: '设为变量取值区间的 15% 左右。',
      },
    ],

    evaluation: {
      pros: [
        '原理极其直观，公式简洁，代码易于向量化并行加速 (NumPy/GPU)。',
        '需要调整的核心超参数极少（主要仅 w, c1, c2），易于工程落地。',
        '在连续多维函数优化与神经网络超参数寻优中收敛极其迅捷。',
      ],
      cons: [
        '在复杂组合离散优化（如大图 TSP）中需设计复杂的代数映射。',
        '后期由于所有粒子被 gbest 吸引，粒子速度迅速趋零，容易陷入局部陷阱。',
      ],
      bestScenarios: [
        '多维连续工程参数寻优与非线性方程组求解。',
        '神经网络超参数、权重矩阵与控制器 PID 参数整定。',
        '电力系统无功优化与经济调度。',
      ],
      countermeasures: [
        '收缩因子法 (Clerc’s Constriction Method)：引入系数 χ 严格保证收敛稳定性。',
        '自适应突变 PSO：当群体空间方差过小时，随机重置部分粒子位置。',
      ],
    },
  },

  {
    id: 'TS',
    name: '禁忌搜索算法',
    englishName: 'Tabu Search (TS)',
    category: '人工智能 / 高级局部搜索',
    natureMetaphor: '人类高级认知思维中的记忆机制与策略性避免重复探索行为',
    tagline: '“短期禁忌防循环，特赦准则破僵局”——利用记忆引导的确定性强化邻域搜索',
    color: '#e11d48',
    accentBg: 'bg-rose-50',
    accentBorder: 'border-rose-500',
    accentText: 'text-rose-700',

    philosophy: {
      origin: '由美国国家工程院院士 Fred Glover 于 1986 年提出，是现代局部搜索元启发式的里程碑。',
      intuition:
        '模拟人类解决复杂问题时的“经验记忆”与“避错本能”。普通爬山法容易在局部极小附近往复震荡死锁，禁忌搜索通过建立“禁忌表 (Tabu List)”记录近期已执行的移动操作并予以封锁，强制搜索流向未曾探索的新空间；同时通过“特赦准则 (Aspiration Criterion)”在发现全局历史突破时破例解除禁忌。',
      coreHypothesis:
        '【显式记忆驱动假说】：通过短期记忆（防循环）、中期记忆（集中性搜索 Intensification）与长期记忆（多样性搜索 Diversification）的协同调控，系统能够有条不紊地跳出局部盆地。',
      explorationVsExploitation:
        '候选解评估与集中搜索算子专注于邻域精细开采 (Exploitation)；禁忌约束与长期频数惩罚算子迫使算法脱离停滞区域奔向未知区域 (Exploration)。',
    },

    mechanisms: {
      title: '禁忌表、移动算子与特赦准则三位一体',
      description:
        '从当前解的全部或抽样邻域中选出“非禁忌的最优候选解”或“满足特赦条件的禁忌解”作为下一步移动目标。',
      formula:
        'x_{next} = \\arg\\min_{x \\in N(x)} \\{ f(x) \\mid \\text{Move}(x) \\notin \\text{TabuList} \\lor f(x) < f(gbest) \\}',
      formulaExplanation:
        '【移动选择模型】：N(x) 为当前解 x 的邻域候选集，Move(x) 为生成该解的移动操作；只有非禁忌移动或打破历史全局最优纪录的特赦移动才能被采纳。',
      keyOperators: [
        {
          name: '1. 邻域移动操作 (Neighborhood Move)',
          principle:
            '定义状态迁移方式：Swap(i, j) 交换两个位置；Insert(i, j) 抽出插入；2-opt 边重连。移动具有可逆性，其反向操作即为禁忌对象。',
        },
        {
          name: '2. 禁忌表与禁忌长度 (Tabu List & Tenure)',
          principle:
            '采用先进先出队列 (FIFO) 维护禁忌移动。禁忌长度 L 决定了记忆持续周期：L 过小容易发生环路死锁震荡；L 过大限制了有效移动空间。',
        },
        {
          name: '3. 特赦准则 (Aspiration Criterion)',
          principle:
            '最常用的全局特赦准则：若某个候选解虽然被禁忌表锁定，但其目标函数值优于历史全局最优解 f(gbest)，则立即特赦放行。',
        },
        {
          name: '4. 集中性与多样性搜索 (Intensification & Diversification)',
          principle:
            '中期记忆集中搜索：固定高频优秀解特征；长期记忆多样性搜索：根据移动频数矩阵对高频访问区域施加惩罚，迫使搜索迁移至荒僻空间。',
        },
      ],
    },

    workflow: {
      steps: [
        {
          stepNum: 'Step 1',
          title: '初始化与禁忌表置空 (Initialization)',
          description: '生成初始可行解 x_0，置当前解 x = x_0，全局历史最优 gbest = x_0。',
          details: ['初始化禁忌表 TabuList 为空，设定禁忌长度 L 与最大迭代代数 Max_Iter。'],
        },
        {
          stepNum: 'Step 2',
          title: '生成候选邻域集合 (Generate Neighborhood)',
          description: '对当前解 x 执行移动算子（如全部或抽样 2-opt），生成候选解集合 CandidateSet。',
          details: ['对每个候选解记录其对应的移动特征及目标函数评价值。'],
        },
        {
          stepNum: 'Step 3',
          title: '候选解评估与特赦判定 (Evaluation & Aspiration)',
          description: '在候选集中遍历筛选最优解 candidate_best。',
          details: [
            '若 candidate_best 对应的移动处于禁忌状态，但其成本低于 gbest，触发特赦！',
            '否则，在所有非禁忌候选移动中选择目标函数最优者。',
          ],
        },
        {
          stepNum: 'Step 4',
          title: '状态迁移与禁忌表更新 (State Transition & Update)',
          description: '将当前解更新为该最优候选解 x = candidate_best，并将执行的移动压入禁忌表。',
          details: [
            '若禁忌表长度超过 L，弹出最早进入队列的禁忌项 (FIFO)。',
            '若 Cost(x) < Cost(gbest)，同步更新全局最优 gbest = x。',
          ],
        },
        {
          stepNum: 'Step 5',
          title: '终止判定 (Termination Check)',
          description: '检查是否达到最大迭代次数 Max_Iter 或连续多代未改进最优解。',
          details: ['满足则输出 gbest；否则返回 Step 2 继续下一轮移动。'],
        },
      ],
      pseudocode: `Algorithm: Tabu_Search(Problem, MaxIter, TabuTenure, CandidatePoolSize)
Input: 优化问题, 最大迭代次数 MaxIter, 禁忌长度 TabuTenure, 候选集规模
Output: 全局最优解 gbest

1: CurrentSol ← GenerateInitialSolution()
2: gbest ← CurrentSol
3: TabuList ← InitializeEmptyFIFOQueue(TabuTenure)
4: for iter = 1 to MaxIter do
5:     Candidates ← GenerateNeighborhoodMoves(CurrentSol, CandidatePoolSize)
6:     BestCandidate ← null
7:     BestMove ← null
8:     for each (Move, CandSol) in Candidates do
9:         isTabu ← TabuList.contains(Move)
10:        cost ← EvaluateCost(CandSol)
11:        // 特赦准则：虽禁忌但打破历史纪录
12:        if isTabu and cost < EvaluateCost(gbest) then
13:            isTabu ← false
14:        end if
15:        if not isTabu and (BestCandidate is null or cost < EvaluateCost(BestCandidate)) then
16:            BestCandidate ← CandSol
17:            BestMove ← Move
18:        end if
19:    end for
20:    if BestCandidate is not null then
21:        CurrentSol ← BestCandidate
22:        TabuList.push(BestMove)            // 压入禁忌队列
23:        if EvaluateCost(CurrentSol) < EvaluateCost(gbest) then
24:            gbest ← CurrentSol
25:        end if
26:    end if
27: end for
28: return gbest`,
    },

    parametersGuide: [
      {
        paramName: '禁忌长度 (Tabu Tenure)',
        symbol: 'L',
        typicalRange: '7 ~ 25',
        impact: '核心生命线参数。过短容易循环陷入死锁；过长限制了有效可行搜索。',
        recommendation: '经验公式推荐 L = sqrt(N) 或自适应动态禁忌长度 L ∈ [7, 15]。',
      },
      {
        paramName: '邻域候选集大小 (Candidate Pool Size)',
        symbol: 'C',
        typicalRange: '20 ~ 100',
        impact: '决定单步评估广度。全邻域评估耗时过长；抽样过小可能遗漏极佳移动。',
        recommendation: '中大规模算例推荐限制在 50~100 组候选邻域。',
      },
      {
        paramName: '最大迭代代数 (Max Iterations)',
        symbol: 'Max_Iter',
        typicalRange: '200 ~ 2000',
        impact: '总搜索周期。',
        recommendation: '结合连续无改进停滞代数 (如 100 代) 提前终止。',
      },
      {
        paramName: '长期多样性惩罚系数',
        symbol: 'γ',
        typicalRange: '0.01 ~ 0.1',
        impact: '用于长期频数惩罚，引导脱离稠密探索区。',
        recommendation: '在超大规模算例中启用。',
      },
    ],

    evaluation: {
      pros: [
        '极强的局部爬坡开发能力与精准跳出能力，单点解质量在所有启发式中名列前茅。',
        '确定性搜索特征明显，不完全依赖纯随机运气，可复现性高。',
        '非常契合离散调度 (JSP/FJSP) 与车辆路径规划 (VRP)。',
      ],
      cons: [
        '单代评估全体邻域的计算开销巨大（需要高效的增量评估机制 $\\Delta$-evaluation）。',
        '禁忌对象与移动属性的设计高度依赖专家经验与问题先验。',
      ],
      bestScenarios: [
        '作业车间调度 (Job Shop Scheduling, JSP)。',
        '带时间窗与容量限制的车辆路径问题 (VRPTW)。',
        '二次指派问题 (QAP) 与最大团图论问题。',
      ],
      countermeasures: [
        '动态禁忌长度 (Reactive Tabu Search)：根据是否发生循环动态自适应增减 L。',
        '快速增量评估：移动前后仅计算变动边的距离差，避免全路径重新求和。',
      ],
    },
  },
];

export const FOUNDATION_THEORIES = [
  {
    id: 'nfl',
    title: '无免费午餐定理 (No Free Lunch Theorem)',
    category: '运筹与优化核心公理',
    icon: 'Scale',
    color: '#3b82f6',
    content: `### 1. 核心公理与形式化陈述
由 Wolpert 和 Macready 于 1997 年提出的“无免费午餐定理 (No Free Lunch Theorem for Optimization)”指出：
**若对所有可能的目标函数空间求平均，任何两个优化算法（包括最简单的随机搜索与最复杂的深度元启发式算法）的期望性能是完全等价的。**

### 2. 运筹工程实践启示
- **不存在放之四海而皆准的“万能算法”**：针对特定 NP-Hard 问题（如 TSP、VRP、JSP），算法之所以优越，是因为其编码机制、邻域搜索算子与启发式规则恰好**有效利用了该特定问题的领域先验知识与拓扑几何结构**。
- **混合元启发式 (Memetic Algorithm) 的必然性**：结合全局宏观探索（如 GA 种群多样性、ACO 路径正反馈）与强局部微观开发（如 2-opt、3-opt、禁忌搜索）是攻克工业级难题的核心范式。`,
  },
  {
    id: 'np_hard',
    title: 'NP-Hard 复杂性界定与组合爆炸',
    category: '计算复杂性理论',
    icon: 'AlertCircle',
    color: '#ef4444',
    content: `### 1. P、NP 与 NP-Hard 谱系
- **P 类问题 (Polynomial)**：存在多项式时间算法 $O(n^k)$ 可在确定性图灵机上求解的问题（如最短路 Dijkstra、最小生成树 Prim/Kruskal）。
- **NP 类问题 (Nondeterministic Polynomial)**：给定一个候选解，可在多项式时间内验证其合法性与目标值的问题。
- **NP-Hard (非确定性多项式难)**：所有 NP 问题均可在多项式时间内归约 (Karp Reduction) 至该问题。对于此类问题（如 TSP、VRP、JSP、3D-BPP），目前尚未发现多项式时间精确算法。

### 2. 状态空间组合爆炸 (Combinatorial Explosion)
例如 50 个城市的 TSP 问题，其解空间大小为：
$$\\frac{(50-1)!}{2} \\approx 3.04 \\times 10^{62}$$
若每秒计算 $10^{12}$ 种路径，穷举该空间仍需超过 $10^{42}$ 年（远超宇宙年龄）。因此，启发式算法是现实工程中在可接受时间内获得高质量满意解（Near-optimal Solution）的唯一可行路径。`,
  },
  {
    id: 'explore_exploit',
    title: '探索 (Exploration) 与开发 (Exploitation) 的核心权衡',
    category: '算法动力学哲学',
    icon: 'Compass',
    color: '#0284c7',
    content: `### 1. 探索与开发的本质博弈
- **勘探 (Exploration / Diversification)**：在广袤未知的解空间中探索新区域的能力，旨在发现潜在的全局最优盆地，防止过早收敛到局部陷阱。
- **开发 (Exploitation / Intensification)**：在已知有希望的优良解邻域内进行精细深度挖掘的能力，旨在逼近该盆地底部的极小值点。

### 2. 五大算法的调和策略对比
- **GA**：交叉算子主导勘探，选择压力与精英保留主导开发，变异率动态调节二者平衡。
- **SA**：高温阶段主导全域勘探，随温度下降平滑过渡至低温局部开发。
- **ACO**：信息素挥发与探索因子 $\\alpha$ 维持勘探，启发因子 $\\beta$ 与全局信息素正反馈强化开发。
- **PSO**：惯性权重 $w$ 提供勘探冲量，学习因子 $c_1, c_2$ 引导向历史个体与群体极值开发。
- **TS**：短期禁忌表规避循环驱动勘探，候选邻域最优选择与特赦准则专注于极致开发。`,
  },
];

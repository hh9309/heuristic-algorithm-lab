import { MathModelSpec, Point2D, Box3D, JspJob, Asset, ProblemType } from '../types';

// 六大运筹与组合优化问题数学建模规范
export const MATH_MODELS: Record<ProblemType, MathModelSpec> = {
  TSP: {
    problemType: 'TSP',
    title: '旅行商问题 (Travelling Salesperson Problem, TSP)',
    subtitle: 'NP-Hard 组合优化基石：寻找访问所有城市且仅访问一次的最短闭合回路',
    complexity: 'NP-Hard / 解空间规模为 (n-1)! / 2 (对称TSP)',
    decisionVariables: [
      {
        symbol: 'x_{ij} \\in \\{0, 1\\}',
        domain: 'i, j \\in V, i \\neq j',
        meaning: '若旅行商直接从城市 i 前往城市 j，则取值为 1；否则为 0',
      },
      {
        symbol: 'u_i \\in \\mathbb{R}',
        domain: 'i \\in \\{2, \\dots, n\\}',
        meaning: 'MTZ 模型中辅助连续变量，表示城市 i 在巡回路中的访问次序 (2 \\le u_i \\le n)',
      },
    ],
    objectiveFunction: {
      latex: '\\min Z = \\sum_{i=1}^{n} \\sum_{j=1, j \\neq i}^{n} c_{ij} x_{ij}',
      explanation: '最小化巡回回路所有边的欧氏距离/行驶成本总和，其中 c_{ij} 为点 i 与点 j 之间的边权',
      direction: 'min',
    },
    constraints: [
      {
        name: '出度约束 (Degree Constraints - Outflow)',
        latex: '\\sum_{j=1, j \\neq i}^{n} x_{ij} = 1, \\quad \\forall i \\in V',
        physicalMeaning: '每个城市 i 必须恰好有一条离开的路径，离开且仅离开一次',
      },
      {
        name: '入度约束 (Degree Constraints - Inflow)',
        latex: '\\sum_{i=1, i \\neq j}^{n} x_{ij} = 1, \\quad \\forall j \\in V',
        physicalMeaning: '每个城市 j 必须恰好有一条进入的路径，进入且仅进入一次',
      },
      {
        name: '子回路消除约束 (DFJ 形式 - Dantzig-Fulkerson-Johnson)',
        latex: '\\sum_{i \\in S} \\sum_{j \\in S, j \\neq i} x_{ij} \\le |S| - 1, \\quad \\forall S \\subset V, 2 \\le |S| \\le n - 1',
        physicalMeaning: '防止图中形成不连通的局部独立小回路。DFJ 模型约束量为 2^n - 2 (指数级)',
      },
      {
        name: '子回路消除约束 (MTZ 形式 - Miller-Tucker-Zemlin)',
        latex: 'u_i - u_j + n x_{ij} \\le n - 1, \\quad \\forall 2 \\le i \\neq j \\le n',
        physicalMeaning: '通过引入访问次序变量 u_i，将子回路消除约束缩减至 O(n^2) 项多项式约束',
      },
    ],
    dualAndRelaxation: '线性规划松弛 (LP Relaxation)：将 x_{ij} \\in {0,1} 松弛为 0 \\le x_{ij} \\le 1。Held-Karp 1-Tree 1-树下界为启发式算法提供了评估对偶间隙 (Dual Gap) 的精确基准。',
    subtourEliminationNote: '启发式算法（如 GA 的 OX 交叉算子、SA 的 2-opt 邻域翻转、ACO 的信息素矩阵）隐式确保了解始终在有效的完整哈密顿回路流形上进化，天然规避了子回路问题。',
  },

  VRP: {
    problemType: 'VRP',
    title: '多车辆容量与时间窗路径规划 (CVRPTW)',
    subtitle: '物流配送中枢：多车队容量限制、客户时间窗口与总运力能耗协同优化',
    complexity: 'NP-Hard / 包含装箱 (BPP) 与多旅行商 (m-TSP) 强耦合',
    decisionVariables: [
      {
        symbol: 'x_{ijk} \\in \\{0, 1\\}',
        domain: 'i, j \\in V, k \\in K',
        meaning: '车辆 k 是否在完成节点 i 的服务后立即前往节点 j',
      },
      {
        symbol: 't_{ik} \\ge 0',
        domain: 'i \\in V, k \\in K',
        meaning: '车辆 k 到达并开始服务客户 i 的实际物理时间',
      },
      {
        symbol: 'y_{ik} \\in \\{0, 1\\}',
        domain: 'i \\in C, k \\in K',
        meaning: '客户节点 i 是否由车辆 k 负责配送服务',
      },
    ],
    objectiveFunction: {
      latex: '\\min \\sum_{k \\in K} \\sum_{i \\in V} \\sum_{j \\in V} c_{ij} x_{ijk} + \\lambda \\sum_{k \\in K} \\text{FixedCost}_k',
      explanation: '最小化车队所有车辆的总行驶里程与派车固定成本之和',
      direction: 'min',
    },
    constraints: [
      {
        name: '客户单次服务约束 (Single Visit)',
        latex: '\\sum_{k \\in K} \\sum_{i \\in V} x_{ijk} = 1, \\quad \\forall j \\in C',
        physicalMeaning: '每个客户必须由某辆车且仅由一辆车服务一次',
      },
      {
        name: '车辆载重容量约束 (Capacity Limit)',
        latex: '\\sum_{i \\in C} q_i \\sum_{j \\in V} x_{ijk} \\le Q_k, \\quad \\forall k \\in K',
        physicalMeaning: '分配给车辆 k 的所有客户需求总量 q_i 不能超过其额定最大载重 Q_k',
      },
      {
        name: '场站流平衡 (Depot Flow Conservation)',
        latex: '\\sum_{j \\in C} x_{0jk} = \\sum_{i \\in C} x_{i0k} \\le 1, \\quad \\forall k \\in K',
        physicalMeaning: '每辆启用的车辆从配送中心 (0) 出发，完成任务后必须返回配送中心',
      },
      {
        name: '时间窗约束 (Time Window [a_i, b_i])',
        latex: 'a_i \\le t_{ik} \\le b_i, \\quad t_{ik} + s_i + t_{ij} - M(1 - x_{ijk}) \\le t_{jk}',
        physicalMeaning: '到达客户 i 的时间必须在允许窗口内；若提前到达需等待，晚于 b_i 则触发惩罚',
      },
    ],
    dualAndRelaxation: '集合划分模型 (Set Partitioning Formulation) 结合列生成算法 (Column Generation) 提供高品质对偶界限。',
  },

  JSP: {
    problemType: 'JSP',
    title: '车间作业调度问题 (Job Shop Scheduling Problem, JSP)',
    subtitle: '多工件多机器生产协同：工序先后依赖与离散机器防冲突排产',
    complexity: 'NP-Hard / 极度强烈的离散时间拓扑约束',
    decisionVariables: [
      {
        symbol: 'S_{ij} \\ge 0',
        domain: 'i \\in J, j \\in O_i',
        meaning: '工件 i 的第 j 道工序在分配机器上的开始加工时刻',
      },
      {
        symbol: 'y_{ikjl} \\in \\{0, 1\\}',
        domain: 'i, j \\in J, k \\in O_i, l \\in O_j, M(i,k)=M(j,l)',
        meaning: '若在同一台机器上工序 (i,k) 先于工序 (j,l) 加工，则取 1，否则为 0',
      },
      {
        symbol: 'C_{\\max}',
        domain: 'C_{\\max} \\in \\mathbb{R}^+',
        meaning: '最大完工时间 (Makespan)，即所有工件全部完工的最晚时刻',
      },
    ],
    objectiveFunction: {
      latex: '\\min C_{\\max} = \\max_{i \\in J} \\{ S_{i, |O_i|} + p_{i, |O_i|} \\}',
      explanation: '最小化所有工件全部加工完成的最大完工时间 (Makespan)',
      direction: 'min',
    },
    constraints: [
      {
        name: '工艺路线先后约束 (Precedence Constraints)',
        latex: 'S_{i, j+1} \\ge S_{ij} + p_{ij}, \\quad \\forall i \\in J, j = 1, \\dots, |O_i|-1',
        physicalMeaning: '同一个工件的后一道工序必须在上一道工序彻底加工完成后才能开始',
      },
      {
        name: '机器互斥约束 (Disjunctive Machine Constraints)',
        latex: 'S_{ik} + p_{ik} \\le S_{jl} + M(1 - y_{ikjl}) \\quad \\text{且} \\quad S_{jl} + p_{jl} \\le S_{ik} + M y_{ikjl}',
        physicalMeaning: '同一台机器在任意时刻最多只能加工一件工序，加工过程不可中断抢占 (Non-preemptive)',
      },
      {
        name: '非负时序约束',
        latex: 'S_{ij} \\ge 0, \\quad \\forall i \\in J, j \\in O_i',
        physicalMeaning: '加工开始时间不能早于车间初始时刻 0',
      },
    ],
    dualAndRelaxation: '析取图模型 (Disjunctive Graph G=(V, C union D)) 将排产转化为有向无环图的最长路径 (Critical Path) 最小化。',
  },

  BPP3D: {
    problemType: 'BPP3D',
    title: '三维集装箱装箱问题 (3D Bin Packing Problem, 3D-BPP)',
    subtitle: '多面体三维几何空间无重叠与重心平稳约束下的容积利用率最大化',
    complexity: '强 NP-Hard / 包含三维连续空间正交布局与方向旋转组合爆炸',
    decisionVariables: [
      {
        symbol: '(x_i, y_i, z_i) \\ge 0',
        domain: 'i \\in N',
        meaning: '货物箱 i 的底面左下角在集装箱内的 3D 绝对空间坐标',
      },
      {
        symbol: '(l_i, w_i, h_i)',
        domain: 'i \\in N',
        meaning: '根据货物 6 种旋转姿态确定的沿 X, Y, Z 轴的有效空间尺寸',
      },
      {
        symbol: 'u_i \\in \\{0, 1\\}',
        domain: 'i \\in N',
        meaning: '货物箱 i 是否被成功装入集装箱中',
      },
      {
        symbol: 'a_{ij}, b_{ij}, c_{ij}, d_{ij}, e_{ij}, f_{ij} \\in \\{0, 1\\}',
        domain: 'i \\neq j \\in N',
        meaning: '箱子 i 和箱子 j 在三维空间相对方位的二进制布尔指示变量',
      },
    ],
    objectiveFunction: {
      latex: '\\max \\text{FillRate} = \\frac{\\sum_{i=1}^{N} (l_i \\times w_i \\times h_i) \\cdot u_i}{L \\times W \\times H}',
      explanation: '最大化装入货物的总体积占集装箱内部有效总容积的填充率 (%)',
      direction: 'max',
    },
    constraints: [
      {
        name: '集装箱三维边界约束 (Boundary Limit)',
        latex: 'x_i + l_i \\le L, \\quad y_i + w_i \\le W, \\quad z_i + h_i \\le H, \\quad \\forall i \\in N',
        physicalMeaning: '任何被装载的箱子各顶点均不能超出集装箱的长、宽、高物理物理边界',
      },
      {
        name: '空间无重叠正交约束 (No-Overlap Constraint)',
        latex: 'a_{ij} + b_{ij} + c_{ij} + d_{ij} + e_{ij} + f_{ij} \\ge u_i + u_j - 1',
        physicalMeaning: '任意两个装入的箱子必须在 X/Y/Z 六个方向中至少有一个方向完全分离 (左/右/前/后/上/下)',
      },
      {
        name: '重力支撑稳定性 (Gravity & Floor Support)',
        latex: 'z_i = 0 \\quad \\text{或} \\quad \\exists j: z_i = z_j + h_j \\ \\text{且底面接触面积} \\ge \\alpha A_i',
        physicalMeaning: '悬空放置的箱子底部必须有其它箱子提供足够的物理面积支撑，防止倾覆坍塌',
      },
    ],
    dualAndRelaxation: 'EPP (Extreme Point Placement) 极点生成算法结合遗传编码形成混合三维启发式引擎。',
  },

  GRID: {
    problemType: 'GRID',
    title: '智能电力网格拓扑与路由优化 (Smart Grid Routing)',
    subtitle: '发电站-变电站-负荷中枢拓扑构建：线损最小化与电压降约束',
    complexity: 'NP-Hard / 最小斯坦纳树 (Steiner Tree) 与潮流计算耦合',
    decisionVariables: [
      {
        symbol: 'y_e \\in \\{0, 1\\}',
        domain: 'e = (u,v) \\in E',
        meaning: '输电走廊线路 e 是否被选入建设电网拓扑',
      },
      {
        symbol: 'P_e, Q_e \\in \\mathbb{R}',
        domain: 'e \\in E',
        meaning: '线路上流经的有功功率与无功功率',
      },
      {
        symbol: 'V_i \\in [V_{\\min}, V_{\\max}]',
        domain: 'i \\in V',
        meaning: '变电/负荷母线节点 i 处的电压幅值',
      },
    ],
    objectiveFunction: {
      latex: '\\min \\sum_{e \\in E} \\left( I_e^2 R_e + C_e y_e \\right) + \\gamma \\sum_{i \\in V} |V_i - V_{\\text{ref}}|^2',
      explanation: '最小化电网输电线路热损耗、拓扑建造成本以及母线节点电压偏移偏差',
      direction: 'min',
    },
    constraints: [
      {
        name: '网络连通性与辐射状约束 (Radial Topology)',
        latex: '\\sum_{e \\in E} y_e = |V| - 1, \\quad \\text{确保所有负荷节点连通且无孤岛}',
        physicalMeaning: '保证配电网呈树状辐射结构运行，便于继电保护与故障隔离',
      },
      {
        name: '功率平衡基尔霍夫定律 (KCL Power Flow Balance)',
        latex: 'P_{G,i} - P_{L,i} = \\sum_{j \\in N(i)} P_{ij}, \\quad \\forall i \\in V',
        physicalMeaning: '每个节点的注入发电功率等于负荷消耗功率与流向相邻线路功率的代数和',
      },
      {
        name: '热稳定极限与传输容量',
        latex: 'P_e^2 + Q_e^2 \\le S_{e,\\max}^2 \\cdot y_e, \\quad \\forall e \\in E',
        physicalMeaning: '线路上流经的视在功率不能超过导线额定发热极限',
      },
    ],
    dualAndRelaxation: '二阶锥规划 (SOCP) 凸松弛 (DistFlow) 与粒子群/蚁群混合寻优。',
  },

  PORTFOLIO: {
    problemType: 'PORTFOLIO',
    title: '复杂非线性投资组合优化 (Markowitz Mean-Variance & Sharpe)',
    subtitle: '多资产权重配置：预期收益、协方差风险、交易换手率与基数约束多目标权衡',
    complexity: 'NP-Hard (带基数与区间约束时) / 非凸二次规划',
    decisionVariables: [
      {
        symbol: 'w_i \\in [0, 1]',
        domain: 'i = 1, \\dots, N',
        meaning: '投资于第 i 项资产的资金配置比例权重',
      },
      {
        symbol: 'z_i \\in \\{0, 1\\}',
        domain: 'i = 1, \\dots, N',
        meaning: '基数约束：是否将第 i 项资产纳入投资组合池',
      },
    ],
    objectiveFunction: {
      latex: '\\max \\text{Sharpe Ratio} = \\frac{\\mathbf{w}^T \\boldsymbol{\\mu} - R_f}{\\sqrt{\\mathbf{w}^T \\boldsymbol{\\Sigma} \\mathbf{w}}}',
      explanation: '最大化夏普比率 (Sharpe Ratio)，在承受单位总波动风险下追求最大的超额回报率',
      direction: 'max',
    },
    constraints: [
      {
        name: '预算完全配置约束 (Full Investment)',
        latex: '\\sum_{i=1}^{N} w_i = 1, \\quad w_i \\ge 0 \\quad (\\text{禁止无限制卖空})',
        physicalMeaning: '所有资产权重之和严格等于 100% 可用投资总本金',
      },
      {
        name: '基数稀疏约束 (Cardinality Constraint)',
        latex: '\\sum_{i=1}^{N} z_i \\le K, \\quad \\epsilon z_i \\le w_i \\le U_i z_i',
        physicalMeaning: '持仓资产总种类不超过 K 种，单只股票仓位不低于下限 \\epsilon 且不超过上限 U_i，避免小微碎股',
      },
      {
        name: '行业与集中度风险敞口约束',
        latex: '\\sum_{i \\in \\text{Sector}_s} w_i \\le \\text{Cap}_s, \\quad \\forall s \\in \\text{Sectors}',
        physicalMeaning: '限制单一行业板块（如科技、能源）最大持仓上限，防范非系统性风险',
      },
    ],
    dualAndRelaxation: '连续均值-方差为标准凸二次规划 (QP)，加入二值基数约束后退化为 NP-Hard，元启发式算法（PSO/GA）可高效逼近 Pareto 前沿面。',
  },
};

// 预设数据集
export const TSP_PRESETS: { id: string; name: string; description: string; points: Point2D[] }[] = [
  {
    id: 'china34',
    name: '中国34省级行政区行政中心 (China 34 Capitals)',
    description: '真实地理经纬度投影坐标，涵盖北京、上海、广州、拉萨、乌鲁木齐等34座核心城市',
    points: [
      { id: 1, name: '北京', x: 710, y: 260 },
      { id: 2, name: '天津', x: 725, y: 275 },
      { id: 3, name: '石家庄', x: 685, y: 300 },
      { id: 4, name: '太原', x: 650, y: 305 },
      { id: 5, name: '呼和浩特', x: 640, y: 230 },
      { id: 6, name: '沈阳', x: 810, y: 200 },
      { id: 7, name: '长春', x: 840, y: 160 },
      { id: 8, name: '哈尔滨', x: 860, y: 120 },
      { id: 9, name: '上海', x: 800, y: 400 },
      { id: 10, name: '南京', x: 760, y: 380 },
      { id: 11, name: '杭州', x: 785, y: 430 },
      { id: 12, name: '合肥', x: 730, y: 385 },
      { id: 13, name: '福州', x: 780, y: 520 },
      { id: 14, name: '南昌', x: 720, y: 470 },
      { id: 15, name: '济南', x: 720, y: 310 },
      { id: 16, name: '郑州', x: 680, y: 350 },
      { id: 17, name: '武汉', x: 690, y: 420 },
      { id: 18, name: '长沙', x: 670, y: 480 },
      { id: 19, name: '广州', x: 690, y: 560 },
      { id: 20, name: '南宁', x: 610, y: 580 },
      { id: 21, name: '海口', x: 630, y: 640 },
      { id: 22, name: '重庆', x: 570, y: 450 },
      { id: 23, name: '成都', x: 520, y: 430 },
      { id: 24, name: '贵阳', x: 570, y: 510 },
      { id: 25, name: '昆明', x: 500, y: 560 },
      { id: 26, name: '拉萨', x: 260, y: 440 },
      { id: 27, name: '西安', x: 610, y: 360 },
      { id: 28, name: '兰州', x: 510, y: 330 },
      { id: 29, name: '西宁', x: 460, y: 320 },
      { id: 30, name: '银川', x: 560, y: 280 },
      { id: 31, name: '乌鲁木齐', x: 230, y: 190 },
      { id: 32, name: '台北', x: 830, y: 530 },
      { id: 33, name: '香港', x: 705, y: 575 },
      { id: 34, name: '澳门', x: 690, y: 580 },
    ],
  },
  {
    id: 'berlin52',
    name: 'TSPLIB 标准测试集 Berlin52 (52城市)',
    description: '国际权威运筹优化基准测试集，已知全局最优巡回距离为 7542',
    points: [
      { id: 1, x: 565, y: 575 }, { id: 2, x: 25, y: 185 }, { id: 3, x: 345, y: 750 },
      { id: 4, x: 945, y: 685 }, { id: 5, x: 845, y: 655 }, { id: 6, x: 880, y: 660 },
      { id: 7, x: 25, y: 230 }, { id: 8, x: 525, y: 1000 }, { id: 9, x: 580, y: 1175 },
      { id: 10, x: 650, y: 1130 }, { id: 11, x: 1605, y: 620 }, { id: 12, x: 1220, y: 580 },
      { id: 13, x: 1465, y: 200 }, { id: 14, x: 1530, y: 5 }, { id: 15, x: 845, y: 680 },
      { id: 16, x: 725, y: 370 }, { id: 17, x: 145, y: 665 }, { id: 18, x: 415, y: 635 },
      { id: 19, x: 510, y: 875 }, { id: 20, x: 560, y: 365 }, { id: 21, x: 300, y: 465 },
      { id: 22, x: 520, y: 585 }, { id: 23, x: 480, y: 415 }, { id: 24, x: 835, y: 625 },
      { id: 25, x: 975, y: 580 }, { id: 26, x: 1215, y: 245 }, { id: 27, x: 1320, y: 315 },
      { id: 28, x: 1250, y: 400 }, { id: 29, x: 660, y: 180 }, { id: 30, x: 410, y: 250 },
      { id: 31, x: 420, y: 555 }, { id: 32, x: 575, y: 665 }, { id: 33, x: 1150, y: 1160 },
      { id: 34, x: 700, y: 580 }, { id: 35, x: 685, y: 595 }, { id: 36, x: 685, y: 610 },
      { id: 37, x: 770, y: 610 }, { id: 38, x: 795, y: 645 }, { id: 39, x: 720, y: 635 },
      { id: 40, x: 760, y: 650 }, { id: 41, x: 475, y: 960 }, { id: 42, x: 95, y: 260 },
      { id: 43, x: 875, y: 920 }, { id: 44, x: 700, y: 500 }, { id: 45, x: 555, y: 815 },
      { id: 46, x: 830, y: 485 }, { id: 47, x: 1170, y: 65 }, { id: 48, x: 830, y: 610 },
      { id: 49, x: 605, y: 625 }, { id: 50, x: 595, y: 360 }, { id: 51, x: 1340, y: 725 },
      { id: 52, x: 1740, y: 245 },
    ].map(p => ({ ...p, x: p.x * 0.45 + 50, y: p.y * 0.45 + 50 })), // 缩放适配画布
  },
  {
    id: 'cluster20',
    name: '双簇团密集分布 (20城市)',
    description: '两个地理密集集群，检验算法是否容易陷入跨簇局部最优解',
    points: [
      // 簇1
      { id: 1, x: 180, y: 180 }, { id: 2, x: 230, y: 150 }, { id: 3, x: 210, y: 220 },
      { id: 4, x: 260, y: 200 }, { id: 5, x: 170, y: 240 }, { id: 6, x: 290, y: 160 },
      { id: 7, x: 240, y: 270 }, { id: 8, x: 310, y: 230 }, { id: 9, x: 190, y: 300 },
      { id: 10, x: 270, y: 310 },
      // 簇2
      { id: 11, x: 650, y: 450 }, { id: 12, x: 710, y: 420 }, { id: 13, x: 670, y: 490 },
      { id: 14, x: 730, y: 470 }, { id: 15, x: 630, y: 520 }, { id: 16, x: 760, y: 430 },
      { id: 17, x: 700, y: 550 }, { id: 18, x: 780, y: 500 }, { id: 19, x: 640, y: 580 },
      { id: 20, x: 740, y: 590 },
    ],
  },
  {
    id: 'circle16',
    name: '经典圆周分布 (16点测试)',
    description: '已知全局最优解为按圆周顺序顺时针或逆时针连接，理论最优路径长度严格确定',
    points: Array.from({ length: 16 }, (_, i) => {
      const angle = (i * 2 * Math.PI) / 16;
      return {
        id: i + 1,
        name: `P${i + 1}`,
        x: 450 + 260 * Math.cos(angle),
        y: 350 + 260 * Math.sin(angle),
      };
    }),
  },
];

// VRP 车队案例预设
export const VRP_PRESET: { depot: Point2D; customers: Point2D[]; capacity: number } = {
  depot: { id: 0, name: '总仓调度中枢 (Depot)', x: 450, y: 350, isDepot: true, demand: 0 },
  capacity: 100,
  customers: [
    { id: 1, name: 'C1海淀中关村', x: 410, y: 180, demand: 25 },
    { id: 2, name: 'C2朝阳望京', x: 620, y: 210, demand: 30 },
    { id: 3, name: 'C3通州副中心', x: 720, y: 390, demand: 35 },
    { id: 4, name: 'C4亦庄经济开发区', x: 640, y: 520, demand: 20 },
    { id: 5, name: 'C5大兴临空区', x: 470, y: 590, demand: 40 },
    { id: 6, name: 'C6丰台总部基地', x: 320, y: 480, demand: 25 },
    { id: 7, name: 'C7石景山首钢园', x: 240, y: 340, demand: 30 },
    { id: 8, name: 'C8昌平未来科技城', x: 500, y: 120, demand: 20 },
    { id: 9, name: 'C9顺义空港物流', x: 690, y: 150, demand: 35 },
    { id: 10, name: 'C10房山良乡', x: 210, y: 490, demand: 25 },
    { id: 11, name: 'C11门头沟新城', x: 190, y: 260, demand: 15 },
    { id: 12, name: 'C12西城金融街', x: 420, y: 320, demand: 20 },
  ],
};

// JSP 车间作业调度预设
export const JSP_PRESETS: { id: string; name: string; jobs: JspJob[]; machineCount: number }[] = [
  {
    id: 'ft06',
    name: '经典 Fisher-Thompson 6x6 (6工件 x 6机器)',
    machineCount: 6,
    jobs: [
      {
        id: 1,
        name: '工件 J1 (机加组件A)',
        color: '#3b82f6',
        operations: [
          { jobId: 1, opIndex: 1, machineId: 2, duration: 1 },
          { jobId: 1, opIndex: 2, machineId: 0, duration: 3 },
          { jobId: 1, opIndex: 3, machineId: 1, duration: 6 },
          { jobId: 1, opIndex: 4, machineId: 3, duration: 7 },
          { jobId: 1, opIndex: 5, machineId: 5, duration: 3 },
          { jobId: 1, opIndex: 6, machineId: 4, duration: 6 },
        ],
      },
      {
        id: 2,
        name: '工件 J2 (液压阀体B)',
        color: '#10b981',
        operations: [
          { jobId: 2, opIndex: 1, machineId: 1, duration: 8 },
          { jobId: 2, opIndex: 2, machineId: 2, duration: 5 },
          { jobId: 2, opIndex: 3, machineId: 4, duration: 10 },
          { jobId: 2, opIndex: 4, machineId: 5, duration: 10 },
          { jobId: 2, opIndex: 5, machineId: 0, duration: 10 },
          { jobId: 2, opIndex: 6, machineId: 3, duration: 4 },
        ],
      },
      {
        id: 3,
        name: '工件 J3 (传动齿轮轴C)',
        color: '#f59e0b',
        operations: [
          { jobId: 3, opIndex: 1, machineId: 2, duration: 5 },
          { jobId: 3, opIndex: 2, machineId: 3, duration: 4 },
          { jobId: 3, opIndex: 3, machineId: 5, duration: 8 },
          { jobId: 3, opIndex: 4, machineId: 0, duration: 9 },
          { jobId: 3, opIndex: 5, machineId: 1, duration: 1 },
          { jobId: 3, opIndex: 6, machineId: 4, duration: 7 },
        ],
      },
      {
        id: 4,
        name: '工件 J4 (精密轴承套D)',
        color: '#8b5cf6',
        operations: [
          { jobId: 4, opIndex: 1, machineId: 1, duration: 5 },
          { jobId: 4, opIndex: 2, machineId: 0, duration: 5 },
          { jobId: 4, opIndex: 3, machineId: 2, duration: 5 },
          { jobId: 4, opIndex: 4, machineId: 3, duration: 3 },
          { jobId: 4, opIndex: 5, machineId: 4, duration: 8 },
          { jobId: 4, opIndex: 6, machineId: 5, duration: 9 },
        ],
      },
      {
        id: 5,
        name: '工件 J5 (电控箱体E)',
        color: '#ec4899',
        operations: [
          { jobId: 5, opIndex: 1, machineId: 2, duration: 9 },
          { jobId: 5, opIndex: 2, machineId: 1, duration: 3 },
          { jobId: 5, opIndex: 3, machineId: 4, duration: 5 },
          { jobId: 5, opIndex: 4, machineId: 5, duration: 4 },
          { jobId: 5, opIndex: 5, machineId: 0, duration: 3 },
          { jobId: 5, opIndex: 6, machineId: 3, duration: 1 },
        ],
      },
      {
        id: 6,
        name: '工件 J6 (传感器底座F)',
        color: '#14b8a6',
        operations: [
          { jobId: 6, opIndex: 1, machineId: 1, duration: 3 },
          { jobId: 6, opIndex: 2, machineId: 3, duration: 3 },
          { jobId: 6, opIndex: 3, machineId: 5, duration: 9 },
          { jobId: 6, opIndex: 4, machineId: 0, duration: 10 },
          { jobId: 6, opIndex: 5, machineId: 4, duration: 4 },
          { jobId: 6, opIndex: 6, machineId: 2, duration: 1 },
        ],
      },
    ],
  },
];

// 3D 装箱货物预设
export const BPP3D_PRESET: { container: { L: number; W: number; H: number }; boxes: Box3D[] } = {
  container: { L: 100, W: 60, H: 60 },
  boxes: [
    { id: 1, name: '大型服务器机柜 (A1)', w: 30, d: 25, h: 40, weight: 80, color: '#3b82f6' },
    { id: 2, name: '大型服务器机柜 (A2)', w: 30, d: 25, h: 40, weight: 80, color: '#2563eb' },
    { id: 3, name: '锂电池储能模块 (B1)', w: 25, d: 20, h: 20, weight: 65, color: '#10b981' },
    { id: 4, name: '锂电池储能模块 (B2)', w: 25, d: 20, h: 20, weight: 65, color: '#059669' },
    { id: 5, name: '工业通信交换机 (C1)', w: 20, d: 15, h: 15, weight: 20, color: '#f59e0b' },
    { id: 6, name: '工业通信交换机 (C2)', w: 20, d: 15, h: 15, weight: 20, color: '#d97706' },
    { id: 7, name: '精密传感器包装箱 (D1)', w: 15, d: 15, h: 20, weight: 15, color: '#8b5cf6' },
    { id: 8, name: '精密传感器包装箱 (D2)', w: 15, d: 15, h: 20, weight: 15, color: '#7c3aed' },
    { id: 9, name: '高频变压器总成 (E1)', w: 35, d: 20, h: 25, weight: 70, color: '#ec4899' },
    { id: 10, name: '高压配电箱 (F1)', w: 30, d: 30, h: 20, weight: 55, color: '#06b6d4' },
    { id: 11, name: '控制手柄备件 (G1)', w: 15, d: 10, h: 10, weight: 8, color: '#f97316' },
    { id: 12, name: '辅料标准箱 (H1)', w: 20, d: 20, h: 15, weight: 12, color: '#64748b' },
  ],
};

// 投资组合预设
export const PORTFOLIO_PRESET: Asset[] = [
  { id: 1, name: '科技成长ETF (QQQ)', code: 'QQQ', expectedReturn: 18.5, volatility: 21.0, weight: 0.25, color: '#3b82f6' },
  { id: 2, name: '标普500核心 (SPY)', code: 'SPY', expectedReturn: 12.0, volatility: 15.0, weight: 0.20, color: '#10b981' },
  { id: 3, name: '半导体先锋 (SOXX)', code: 'SOXX', expectedReturn: 24.0, volatility: 28.5, weight: 0.15, color: '#f59e0b' },
  { id: 4, name: '全球医疗保健 (XLV)', code: 'XLV', expectedReturn: 10.5, volatility: 13.5, weight: 0.10, color: '#8b5cf6' },
  { id: 5, name: '长期国债防御 (TLT)', code: 'TLT', expectedReturn: 4.8, volatility: 11.2, weight: 0.10, color: '#64748b' },
  { id: 6, name: '黄金商品对冲 (GLD)', code: 'GLD', expectedReturn: 8.2, volatility: 14.0, weight: 0.10, color: '#eab308' },
  { id: 7, name: '新兴市场机遇 (EEM)', code: 'EEM', expectedReturn: 13.8, volatility: 22.5, weight: 0.05, color: '#ec4899' },
  { id: 8, name: '高分红价值 (SCHD)', code: 'SCHD', expectedReturn: 11.2, volatility: 14.2, weight: 0.05, color: '#14b8a6' },
];

// 知识导引理论全景图数据
export const THEORY_TOPICS = [
  {
    id: 'metaphors',
    title: '算法来源与自然拟态 (Nature Biomimicry)',
    category: '起源机理',
    summary: '解构达尔文进化、热力学退火、蚁群信息素及鸟群群智的跨学科数学映射',
    items: [
      {
        name: '遗传算法 (GA) ↔ 达尔文生物进化论',
        metaphor: '染色体编码、基因交叉 (Crossover)、随机点突变 (Mutation)、自然选择适者生存 (Roulette / Tournament Selection)',
        mathMapping: '解向量 x ↔ 染色体；目标函数 f(x) ↔ 适应度；种群迭代进化逐步收敛于全局高适应度高地。',
      },
      {
        name: '模拟退火 (SA) ↔ 固体退火热力学原理',
        metaphor: '高温时原子剧烈热运动（高概率接受恶化解以跳出局部极小），缓慢降温后晶体处于最低能量基态。',
        mathMapping: 'Metropolis 准则：若 \\Delta E \\le 0 则 100% 接受；若 \\Delta E > 0 则以概率 P = \\exp(-\\Delta E / T) 接受劣解。',
      },
      {
        name: '蚁群算法 (ACO) ↔ 蚂蚁觅食正反馈信息素',
        metaphor: '单只蚂蚁智能极其有限，但通过在路径上分泌与感知信息素 (Pheromone)，群体涌现出自组织最短路径能力。',
        mathMapping: '状态转移概率 P_{ij} \\propto \\tau_{ij}^\\alpha \\cdot \\eta_{ij}^\\beta；信息素挥发机制 \\tau \\leftarrow (1-\\rho)\\tau + \\Delta \\tau 避免停滞。',
      },
      {
        name: '粒子群优化 (PSO) ↔ 鸟群/鱼群捕食社会心理学',
        metaphor: '个体在搜索空间中飞翔，同时受自身历史最好位置 (pbest) 和整个群体已知最好位置 (gbest) 的双重牵引。',
        mathMapping: '速度与位置更新：v_i^{t+1} = w v_i^t + c_1 r_1 (pbest_i - x_i) + c_2 r_2 (gbest - x_i)；x_i^{t+1} = x_i^t + v_i^{t+1}。',
      },
      {
        name: '禁忌搜索 (TS) ↔ 人类记忆与禁忌准则',
        metaphor: '模拟人类解决复杂问题时的短时记忆与长时记忆机制，通过禁忌表禁止走回头路，并通过特赦准则破禁。',
        mathMapping: 'Neighborhood N(x)；Tabu List 记录近期移动步；特赦准则 (Aspiration Criterion) 允许超越全局最优的历史移动。',
      },
    ],
  },
  {
    id: 'balance',
    title: '核心平衡杠杆：全局探索 (Exploration) vs 局部开发 (Exploitation)',
    category: '核心机制',
    summary: '启发式算法设计的灵魂：探索新未知区域与在已知优质区域精细搜索的动态博弈',
    items: [
      {
        name: '探索 (Exploration / Diversification)',
        metaphor: '广撒网、大步跳跃、发现全局有希望的潜在盆地 (Basin of Attraction)',
        mathMapping: 'GA 的大变异率 / 随机重组；SA 的高温阶段；ACO 的高启发式 \\beta 与低挥发；PSO 的大惯性权重 w。',
      },
      {
        name: '开发 (Exploitation / Intensification)',
        metaphor: '精耕细作、梯度下降、在当前最有希望的局部极小盆地内挖掘极值',
        mathMapping: 'GA 的精英保留与局部 2-opt 杂交；SA 的低温微扰；ACO 的高信息素 \\alpha 聚集；PSO 的大认知/社会牵引。',
      },
      {
        name: '自适应动态平衡设计准则',
        metaphor: '算法前期以探索为主，快速遍历解空间全局流形；后期平滑过渡到开发，加速收敛并提高解的精度。',
        mathMapping: 'SA 几何降温 T_{k+1}=\\alpha T_k；PSO 惯性权重线性递减 w(t) = w_{\\max} - (w_{\\max}-w_{\\min})\\frac{t}{T_{\\max}}。',
      },
    ],
  },
  {
    id: 'nfl',
    title: '无免费午餐定理 (No Free Lunch Theorem, NFLT)',
    category: '理论界限',
    summary: 'Wolpert 与 Macready 证明：在所有可能数学问题集合上，任何两个优化算法的平均性能完全等价',
    items: [
      {
        name: 'NFL 定理的核心数学内涵',
        metaphor: '不存在一种在任何场景下都绝对碾压所有其它算法的“万能神级优化算法”。',
        mathMapping: '\\sum_{f} P(y_m | f, m, a_1) = \\sum_{f} P(y_m | f, m, a_2)；算法的优越性完全来自于其对“具体问题领域先验知识 (Domain Knowledge)”的有效利用。',
      },
      {
        name: '运筹工程师的启示',
        metaphor: '算法设计必须与问题的结构（拓扑、约束特征、邻域性质）深度定制融合，没有最好的算法，只有最契合问题的算法。',
        mathMapping: '针对 TSP 引入 2-opt/LK 邻域；针对 JSP 引入关键路径 (Critical Path) 邻域；针对 3D 装箱引入 EPP 极点空间编码。',
      },
    ],
  },
];

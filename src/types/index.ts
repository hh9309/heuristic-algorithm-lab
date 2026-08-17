/**
 * 启发式算法与智能优化实验室 - 核心类型定义
 */

export type AlgorithmType = 'GA' | 'SA' | 'ACO' | 'PSO' | 'TS';

export type ProblemType = 'TSP' | 'VRP' | 'JSP' | 'BPP3D' | 'GRID' | 'PORTFOLIO';

export type ActiveTab =
  | 'modeling'     // 数学建模
  | 'sandbox'      // 问题沙盒
  | 'arena'        // 算法竞技
  | 'trajectory'   // 轨迹动画
  | 'cases'        // 六大案例
  | 'code'         // 代码引擎
  | 'ai'           // AI智能诊断
  | 'theory';      // 知识导引

// 坐标点
export interface Point2D {
  id: number;
  name?: string;
  x: number;
  y: number;
  demand?: number; // VRP需求量
  isDepot?: boolean;
}

// 3D 箱子
export interface Box3D {
  id: number;
  name: string;
  w: number;
  h: number;
  d: number;
  weight: number;
  color?: string;
  placed?: {
    x: number;
    y: number;
    z: number;
    rotated: boolean;
  };
}

// JSP 工序
export interface JspOperation {
  jobId: number;
  opIndex: number;
  machineId: number;
  duration: number;
}

export interface JspJob {
  id: number;
  name: string;
  color: string;
  operations: JspOperation[];
}

export interface JspScheduleItem {
  jobId: number;
  opIndex: number;
  machineId: number;
  startTime: number;
  endTime: number;
  duration: number;
  color: string;
}

// 投资组合资产
export interface Asset {
  id: number;
  name: string;
  code: string;
  expectedReturn: number; // 年化收益率 %
  volatility: number;     // 波动率/风险 %
  weight: number;         // 权重
  color: string;
}

// 算法通用参数
export interface AlgorithmHyperParams {
  // GA
  gaPopulationSize: number;
  gaCrossoverRate: number;
  gaMutationRate: number;
  gaElitismCount: number;
  gaTournamentSize: number;

  // SA
  saInitialTemp: number;
  saCoolingRate: number;
  saMinTemp: number;
  saEpochIters: number;

  // ACO
  acoAntCount: number;
  acoAlpha: number;       // 信息素重要程度
  acoBeta: number;        // 启发式因子重要程度
  acoRho: number;         // 信息素挥发系数 (0~1)
  acoQ: number;           // 信息素释放常数

  // PSO
  psoSwarmSize: number;
  psoInertiaWeight: number; // w
  psoC1: number;            // 认知学习因子
  psoC2: number;            // 社会学习因子
  psoMaxVelocity: number;

  // TS
  tsTabuTenure: number;     // 禁忌长度
  tsNeighborhoodSize: number;
}

// 算法单次迭代指标
export interface IterationMetric {
  iteration: number;
  bestFitness: number;
  avgFitness: number;
  worstFitness?: number;
  temperature?: number; // SA专用
  diversity?: number;   // 种群多样性 0~1
  explorationRatio?: number; // 探索度
  exploitationRatio?: number; // 开发度
  timestamp: number;
}

// 竞技场算法运行实体状态
export interface ArenaAlgorithmState {
  type: AlgorithmType;
  name: string;
  color: string;
  isActive: boolean;
  iteration: number;
  bestFitness: number;
  avgFitness: number;
  bestSolution: any;
  currentSolution: any;
  history: IterationMetric[];
  convergenceIteration: number;
  computeTimeMs: number;
  stagnationIters: number;
  status: 'ready' | 'running' | 'paused' | 'converged';
}

// 数学模型结构
export interface MathModelSpec {
  problemType: ProblemType;
  title: string;
  subtitle: string;
  complexity: string;
  decisionVariables: {
    symbol: string;
    domain: string;
    meaning: string;
  }[];
  objectiveFunction: {
    latex: string;
    explanation: string;
    direction: 'min' | 'max';
  };
  constraints: {
    name: string;
    latex: string;
    physicalMeaning: string;
  }[];
  dualAndRelaxation: string;
  subtourEliminationNote?: string;
}

// AI 聊天消息
export interface AIChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}

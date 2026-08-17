import { AlgorithmHyperParams, IterationMetric } from '../types';
import { calculatePopulationDiversity } from './evaluators';

// 辅助：生成随机置换排列
export function getRandomPermutation(n: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 辅助：2-opt 翻转邻域算子
export function apply2Opt(route: number[]): number[] {
  const n = route.length;
  if (n < 4) return [...route];
  const i = Math.floor(Math.random() * (n - 2));
  const j = i + 1 + Math.floor(Math.random() * (n - i - 1));
  const newRoute = [...route];
  let left = i;
  let right = j;
  while (left < right) {
    [newRoute[left], newRoute[right]] = [newRoute[right], newRoute[left]];
    left++;
    right--;
  }
  return newRoute;
}

// 辅助：Swap 交换算子
export function applySwap(route: number[]): number[] {
  const n = route.length;
  const i = Math.floor(Math.random() * n);
  let j = Math.floor(Math.random() * n);
  while (i === j) {
    j = Math.floor(Math.random() * n);
  }
  const newRoute = [...route];
  [newRoute[i], newRoute[j]] = [newRoute[j], newRoute[i]];
  return newRoute;
}

// 辅助：OX 顺序交叉算子 (Order Crossover)
export function orderCrossover(p1: number[], p2: number[]): number[] {
  const n = p1.length;
  const start = Math.floor(Math.random() * (n - 1));
  const end = start + 1 + Math.floor(Math.random() * (n - start - 1));
  const child = new Array(n).fill(-1);

  for (let i = start; i <= end; i++) {
    child[i] = p1[i];
  }

  let p2Idx = 0;
  for (let i = 0; i < n; i++) {
    if (i >= start && i <= end) continue;
    while (child.includes(p2[p2Idx])) {
      p2Idx++;
    }
    child[i] = p2[p2Idx];
    p2Idx++;
  }

  return child;
}

/* =========================================================================
   1. 遗传算法 (GA Engine)
========================================================================= */
export interface GAState {
  population: number[][];
  fitnesses: number[];
  bestSolution: number[];
  bestFitness: number;
}

export function initGA(
  n: number,
  popSize: number,
  evaluate: (sol: number[]) => number
): GAState {
  const population: number[][] = [];
  const fitnesses: number[] = [];
  let bestSolution: number[] = [];
  let bestFitness = Infinity;

  for (let i = 0; i < popSize; i++) {
    const chrom = getRandomPermutation(n);
    const fit = evaluate(chrom);
    population.push(chrom);
    fitnesses.push(fit);

    if (fit < bestFitness) {
      bestFitness = fit;
      bestSolution = [...chrom];
    }
  }

  return { population, fitnesses, bestSolution, bestFitness };
}

export function stepGA(
  state: GAState,
  params: AlgorithmHyperParams,
  evaluate: (sol: number[]) => number
): { newState: GAState; metric: IterationMetric } {
  const { population, fitnesses } = state;
  const popSize = population.length;
  const newPop: number[][] = [];
  const newFits: number[] = [];

  // 精英保留 (Elitism)
  const sortedIndices = Array.from({ length: popSize }, (_, i) => i).sort(
    (a, b) => fitnesses[a] - fitnesses[b]
  );

  const elitismCount = Math.max(1, Math.min(params.gaElitismCount, popSize));
  for (let i = 0; i < elitismCount; i++) {
    const idx = sortedIndices[i];
    newPop.push([...population[idx]]);
    newFits.push(fitnesses[idx]);
  }

  // 锦标赛选择函数
  const tournamentSelect = (): number[] => {
    const tSize = Math.max(2, params.gaTournamentSize || 3);
    let bestIdx = Math.floor(Math.random() * popSize);
    for (let i = 1; i < tSize; i++) {
      const cand = Math.floor(Math.random() * popSize);
      if (fitnesses[cand] < fitnesses[bestIdx]) {
        bestIdx = cand;
      }
    }
    return population[bestIdx];
  };

  // 生成下一代
  while (newPop.length < popSize) {
    const p1 = tournamentSelect();
    const p2 = tournamentSelect();
    let child: number[];

    // 交叉
    if (Math.random() < params.gaCrossoverRate) {
      child = orderCrossover(p1, p2);
    } else {
      child = [...p1];
    }

    // 变异
    if (Math.random() < params.gaMutationRate) {
      child = Math.random() < 0.6 ? apply2Opt(child) : applySwap(child);
    }

    const fit = evaluate(child);
    newPop.push(child);
    newFits.push(fit);
  }

  let bestFit = state.bestFitness;
  let bestSol = [...state.bestSolution];

  for (let i = 0; i < popSize; i++) {
    if (newFits[i] < bestFit) {
      bestFit = newFits[i];
      bestSol = [...newPop[i]];
    }
  }

  const avgFit = newFits.reduce((a, b) => a + b, 0) / popSize;
  const diversity = calculatePopulationDiversity(newPop);

  return {
    newState: {
      population: newPop,
      fitnesses: newFits,
      bestSolution: bestSol,
      bestFitness: bestFit,
    },
    metric: {
      iteration: 0,
      bestFitness: bestFit,
      avgFitness: avgFit,
      diversity,
      explorationRatio: params.gaMutationRate,
      exploitationRatio: params.gaCrossoverRate * (1 - params.gaMutationRate),
      timestamp: Date.now(),
    },
  };
}

/* =========================================================================
   2. 模拟退火 (SA Engine)
========================================================================= */
export interface SAState {
  currentSolution: number[];
  currentFitness: number;
  bestSolution: number[];
  bestFitness: number;
  temperature: number;
  acceptedCount: number;
  totalTrials: number;
}

export function initSA(
  n: number,
  initialTemp: number,
  evaluate: (sol: number[]) => number
): SAState {
  const initialSol = getRandomPermutation(n);
  const fit = evaluate(initialSol);
  return {
    currentSolution: initialSol,
    currentFitness: fit,
    bestSolution: [...initialSol],
    bestFitness: fit,
    temperature: initialTemp,
    acceptedCount: 0,
    totalTrials: 0,
  };
}

export function stepSA(
  state: SAState,
  params: AlgorithmHyperParams,
  evaluate: (sol: number[]) => number
): { newState: SAState; metric: IterationMetric } {
  let currSol = [...state.currentSolution];
  let currFit = state.currentFitness;
  let bestSol = [...state.bestSolution];
  let bestFit = state.bestFitness;
  let accepted = state.acceptedCount;
  let trials = state.totalTrials;

  const itersPerEpoch = Math.max(5, params.saEpochIters || 10);

  for (let step = 0; step < itersPerEpoch; step++) {
    trials++;
    // 产生邻域候选解 (2-opt 翻转)
    const neighbor = Math.random() < 0.7 ? apply2Opt(currSol) : applySwap(currSol);
    const neighborFit = evaluate(neighbor);
    const deltaE = neighborFit - currFit;

    // Metropolis 接受准则
    if (deltaE < 0) {
      currSol = neighbor;
      currFit = neighborFit;
      accepted++;
      if (currFit < bestFit) {
        bestFit = currFit;
        bestSol = [...currSol];
      }
    } else {
      const acceptProb = Math.exp(-deltaE / Math.max(0.001, state.temperature));
      if (Math.random() < acceptProb) {
        currSol = neighbor;
        currFit = neighborFit;
        accepted++;
      }
    }
  }

  // 降温
  const newTemp = Math.max(params.saMinTemp || 0.01, state.temperature * params.saCoolingRate);
  const exploration = Math.min(1, state.temperature / (params.saInitialTemp || 1000));

  return {
    newState: {
      currentSolution: currSol,
      currentFitness: currFit,
      bestSolution: bestSol,
      bestFitness: bestFit,
      temperature: newTemp,
      acceptedCount: accepted,
      totalTrials: trials,
    },
    metric: {
      iteration: 0,
      bestFitness: bestFit,
      avgFitness: currFit,
      temperature: newTemp,
      diversity: exploration,
      explorationRatio: exploration,
      exploitationRatio: 1 - exploration,
      timestamp: Date.now(),
    },
  };
}

/* =========================================================================
   3. 蚁群算法 (ACO Engine)
========================================================================= */
export interface ACOState {
  pheromone: number[][];
  bestSolution: number[];
  bestFitness: number;
}

export function initACO(
  n: number,
  distMatrix: number[][],
  evaluate: (sol: number[]) => number
): ACOState {
  const initialSol = getRandomPermutation(n);
  const initialFit = evaluate(initialSol);
  const tau0 = 1 / (n * initialFit);
  const pheromone: number[][] = Array.from({ length: n }, () => Array(n).fill(tau0));

  return {
    pheromone,
    bestSolution: initialSol,
    bestFitness: initialFit,
  };
}

export function stepACO(
  state: ACOState,
  distMatrix: number[][],
  params: AlgorithmHyperParams,
  evaluate: (sol: number[]) => number
): { newState: ACOState; metric: IterationMetric } {
  const n = distMatrix.length;
  const antCount = Math.max(5, params.acoAntCount || 20);
  const { pheromone } = state;
  const antTours: number[][] = [];
  const antFits: number[] = [];

  let epochBestFit = Infinity;
  let epochBestSol: number[] = [];

  // 每只蚂蚁独立构建一条完整回路
  for (let ant = 0; ant < antCount; ant++) {
    const visited = new Set<number>();
    const startCity = Math.floor(Math.random() * n);
    const tour: number[] = [startCity];
    visited.add(startCity);

    while (tour.length < n) {
      const curr = tour[tour.length - 1];
      const unvisited: number[] = [];
      const probabilities: number[] = [];
      let probSum = 0;

      for (let j = 0; j < n; j++) {
        if (!visited.has(j)) {
          unvisited.push(j);
          const tau = Math.max(0.0001, pheromone[curr][j]);
          const d = Math.max(0.001, distMatrix[curr][j]);
          const eta = 1 / d;
          const prob = Math.pow(tau, params.acoAlpha) * Math.pow(eta, params.acoBeta);
          probabilities.push(prob);
          probSum += prob;
        }
      }

      // 轮盘赌选择下一个节点
      let nextCity = unvisited[0];
      if (probSum > 0) {
        const rand = Math.random() * probSum;
        let cumulative = 0;
        for (let k = 0; k < unvisited.length; k++) {
          cumulative += probabilities[k];
          if (cumulative >= rand) {
            nextCity = unvisited[k];
            break;
          }
        }
      }

      tour.push(nextCity);
      visited.add(nextCity);
    }

    const fit = evaluate(tour);
    antTours.push(tour);
    antFits.push(fit);

    if (fit < epochBestFit) {
      epochBestFit = fit;
      epochBestSol = [...tour];
    }
  }

  // 信息素挥发
  const rho = Math.max(0.01, Math.min(0.99, params.acoRho));
  const newPhero: number[][] = pheromone.map(row => row.map(val => val * (1 - rho)));

  // 信息素增量更新 (Ant-Cycle 模型与精英蚂蚁增强)
  for (let ant = 0; ant < antCount; ant++) {
    const tour = antTours[ant];
    const fit = antFits[ant];
    const deltaTau = (params.acoQ || 100) / fit;

    for (let i = 0; i < n; i++) {
      const from = tour[i];
      const to = tour[(i + 1) % n];
      newPhero[from][to] += deltaTau;
      newPhero[to][from] += deltaTau;
    }
  }

  // 精英增强
  let globalBestFit = state.bestFitness;
  let globalBestSol = [...state.bestSolution];

  if (epochBestFit < globalBestFit) {
    globalBestFit = epochBestFit;
    globalBestSol = [...epochBestSol];
  }

  const eliteDelta = (2 * (params.acoQ || 100)) / globalBestFit;
  for (let i = 0; i < n; i++) {
    const from = globalBestSol[i];
    const to = globalBestSol[(i + 1) % n];
    newPhero[from][to] += eliteDelta;
    newPhero[to][from] += eliteDelta;
  }

  const avgFit = antFits.reduce((a, b) => a + b, 0) / antCount;
  const diversity = calculatePopulationDiversity(antTours);

  return {
    newState: {
      pheromone: newPhero,
      bestSolution: globalBestSol,
      bestFitness: globalBestFit,
    },
    metric: {
      iteration: 0,
      bestFitness: globalBestFit,
      avgFitness: avgFit,
      diversity,
      explorationRatio: params.acoRho,
      exploitationRatio: 1 - params.acoRho,
      timestamp: Date.now(),
    },
  };
}

/* =========================================================================
   4. 粒子群算法 (PSO Engine - 离散交换序模型)
========================================================================= */
export interface PSOState {
  particles: number[][];
  pBests: number[][];
  pBestFits: number[];
  gBest: number[];
  gBestFit: number;
}

export function initPSO(
  n: number,
  swarmSize: number,
  evaluate: (sol: number[]) => number
): PSOState {
  const particles: number[][] = [];
  const pBests: number[][] = [];
  const pBestFits: number[] = [];
  let gBest: number[] = [];
  let gBestFit = Infinity;

  for (let i = 0; i < swarmSize; i++) {
    const pos = getRandomPermutation(n);
    const fit = evaluate(pos);
    particles.push(pos);
    pBests.push([...pos]);
    pBestFits.push(fit);

    if (fit < gBestFit) {
      gBestFit = fit;
      gBest = [...pos];
    }
  }

  return { particles, pBests, pBestFits, gBest, gBestFit };
}

export function stepPSO(
  state: PSOState,
  params: AlgorithmHyperParams,
  evaluate: (sol: number[]) => number
): { newState: PSOState; metric: IterationMetric } {
  const { particles, pBests, pBestFits } = state;
  const swarmSize = particles.length;
  const n = state.gBest.length;

  let gBest = [...state.gBest];
  let gBestFit = state.gBestFit;
  const newParticles: number[][] = [];
  const newFits: number[] = [];

  for (let i = 0; i < swarmSize; i++) {
    let pos = [...particles[i]];

    // 惯性速度分量 (局部搜索微扰)
    if (Math.random() < params.psoInertiaWeight) {
      pos = apply2Opt(pos);
    }

    // 认知分量 (向历史个体最优 pbest 靠近 - 部分匹配交叉)
    if (Math.random() < params.psoC1 / 2) {
      pos = orderCrossover(pBests[i], pos);
    }

    // 社会分量 (向全局最优 gbest 靠近)
    if (Math.random() < params.psoC2 / 2) {
      pos = orderCrossover(gBest, pos);
    }

    const fit = evaluate(pos);
    newParticles.push(pos);
    newFits.push(fit);

    if (fit < pBestFits[i]) {
      pBestFits[i] = fit;
      pBests[i] = [...pos];
    }

    if (fit < gBestFit) {
      gBestFit = fit;
      gBest = [...pos];
    }
  }

  const avgFit = newFits.reduce((a, b) => a + b, 0) / swarmSize;
  const diversity = calculatePopulationDiversity(newParticles);

  return {
    newState: {
      particles: newParticles,
      pBests,
      pBestFits,
      gBest,
      gBestFit,
    },
    metric: {
      iteration: 0,
      bestFitness: gBestFit,
      avgFitness: avgFit,
      diversity,
      explorationRatio: params.psoInertiaWeight,
      exploitationRatio: (params.psoC1 + params.psoC2) / 4,
      timestamp: Date.now(),
    },
  };
}

/* =========================================================================
   5. 禁忌搜索 (TS Engine)
========================================================================= */
export interface TSState {
  currentSolution: number[];
  currentFitness: number;
  bestSolution: number[];
  bestFitness: number;
  tabuList: string[]; // 序列化交换对 "i-j"
}

export function initTS(
  n: number,
  evaluate: (sol: number[]) => number
): TSState {
  const initial = getRandomPermutation(n);
  const fit = evaluate(initial);
  return {
    currentSolution: initial,
    currentFitness: fit,
    bestSolution: [...initial],
    bestFitness: fit,
    tabuList: [],
  };
}

export function stepTS(
  state: TSState,
  params: AlgorithmHyperParams,
  evaluate: (sol: number[]) => number
): { newState: TSState; metric: IterationMetric } {
  const { currentSolution, tabuList } = state;
  const n = currentSolution.length;
  const tenure = Math.max(3, params.tsTabuTenure || 10);
  const neighborhoodSize = Math.max(10, params.tsNeighborhoodSize || 30);

  let bestNeighbor: number[] = [];
  let bestNeighborFit = Infinity;
  let bestMoveKey = '';

  for (let k = 0; k < neighborhoodSize; k++) {
    const i = Math.floor(Math.random() * (n - 1));
    const j = i + 1 + Math.floor(Math.random() * (n - i - 1));
    const moveKey = `${i}-${j}`;

    const neighbor = [...currentSolution];
    let l = i, r = j;
    while (l < r) {
      [neighbor[l], neighbor[r]] = [neighbor[r], neighbor[l]];
      l++;
      r--;
    }

    const fit = evaluate(neighbor);
    const isTabu = tabuList.includes(moveKey);

    // 特赦准则 (Aspiration Criterion): 若超过历史全局最优，则直接破禁
    if (!isTabu || fit < state.bestFitness) {
      if (fit < bestNeighborFit) {
        bestNeighborFit = fit;
        bestNeighbor = neighbor;
        bestMoveKey = moveKey;
      }
    }
  }

  let bestSol = [...state.bestSolution];
  let bestFit = state.bestFitness;

  if (bestNeighbor.length > 0) {
    if (bestNeighborFit < bestFit) {
      bestFit = bestNeighborFit;
      bestSol = [...bestNeighbor];
    }
  } else {
    bestNeighbor = apply2Opt(currentSolution);
    bestNeighborFit = evaluate(bestNeighbor);
  }

  // 维护禁忌表
  const newTabuList = [...tabuList, bestMoveKey];
  if (newTabuList.length > tenure) {
    newTabuList.shift();
  }

  return {
    newState: {
      currentSolution: bestNeighbor,
      currentFitness: bestNeighborFit,
      bestSolution: bestSol,
      bestFitness: bestFit,
      tabuList: newTabuList,
    },
    metric: {
      iteration: 0,
      bestFitness: bestFit,
      avgFitness: bestNeighborFit,
      diversity: 0.25,
      explorationRatio: 0.3,
      exploitationRatio: 0.7,
      timestamp: Date.now(),
    },
  };
}

export const DEFAULT_HYPERPARAMS: AlgorithmHyperParams = {
  gaPopulationSize: 50,
  gaCrossoverRate: 0.85,
  gaMutationRate: 0.08,
  gaElitismCount: 2,
  gaTournamentSize: 3,

  saInitialTemp: 1000,
  saCoolingRate: 0.985,
  saMinTemp: 0.05,
  saEpochIters: 10,

  acoAntCount: 25,
  acoAlpha: 1.2,
  acoBeta: 3.5,
  acoRho: 0.15,
  acoQ: 100,

  psoSwarmSize: 30,
  psoInertiaWeight: 0.7,
  psoC1: 1.5,
  psoC2: 1.5,
  psoMaxVelocity: 4,

  tsTabuTenure: 12,
  tsNeighborhoodSize: 35,
};

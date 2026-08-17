import { Point2D, Box3D, JspJob, JspScheduleItem, Asset } from '../types';

// 计算两点之间的欧几里得几何距离
export function euclideanDistance(p1: Point2D, p2: Point2D): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

// 构建距离矩阵
export function buildDistanceMatrix(points: Point2D[]): number[][] {
  const n = points.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j) {
        matrix[i][j] = euclideanDistance(points[i], points[j]);
      }
    }
  }
  return matrix;
}

// 计算 TSP 巡回路径总长度 (闭合回路)
export function evaluateTspTour(tour: number[], distMatrix: number[][]): number {
  if (!tour || tour.length < 2) return 0;
  let totalDist = 0;
  const n = tour.length;
  for (let i = 0; i < n; i++) {
    const from = tour[i];
    const to = tour[(i + 1) % n];
    totalDist += distMatrix[from][to];
  }
  return totalDist;
}

// 评估 VRP 路径 (包含车辆容量约束与分段)
export function evaluateVrp(
  order: number[],
  customers: Point2D[],
  depot: Point2D,
  capacity: number,
  distMatrix: number[][] // 0 is depot, 1..n are customers
): { totalCost: number; routes: number[][]; vehiclesUsed: number; capacityViolations: number } {
  const routes: number[][] = [];
  let currentRoute: number[] = [];
  let currentLoad = 0;
  let capacityViolations = 0;

  for (const custIdx of order) {
    const cust = customers[custIdx - 1]; // 1-based index in order
    const demand = cust.demand || 20;

    if (currentLoad + demand > capacity && currentRoute.length > 0) {
      routes.push([...currentRoute]);
      currentRoute = [custIdx];
      currentLoad = demand;
    } else {
      currentRoute.push(custIdx);
      currentLoad += demand;
    }
  }

  if (currentRoute.length > 0) {
    routes.push(currentRoute);
  }

  let totalDist = 0;
  for (const route of routes) {
    if (route.length === 0) continue;
    // Depot -> First Customer
    totalDist += distMatrix[0][route[0]];
    // Customer -> Next Customer
    for (let i = 0; i < route.length - 1; i++) {
      totalDist += distMatrix[route[i]][route[i + 1]];
    }
    // Last Customer -> Depot
    totalDist += distMatrix[route[route.length - 1]][0];
  }

  const fixedVehicleCost = 150;
  const totalCost = totalDist + routes.length * fixedVehicleCost;

  return {
    totalCost,
    routes,
    vehiclesUsed: routes.length,
    capacityViolations,
  };
}

// 评估 JSP 车间调度，计算 Makespan 和甘特图调度排产
export function evaluateJsp(
  operationSequence: number[], // 扁平工件ID序列 [1, 2, 1, 3, 2, ...]
  jobs: JspJob[],
  machineCount: number
): { makespan: number; schedule: JspScheduleItem[] } {
  const jobOpPointers = new Array(jobs.length + 1).fill(0);
  const machineEndTimes = new Array(machineCount).fill(0);
  const jobEndTimes = new Array(jobs.length + 1).fill(0);
  const schedule: JspScheduleItem[] = [];

  for (const jobId of operationSequence) {
    const job = jobs.find(j => j.id === jobId);
    if (!job) continue;

    const opIdx = jobOpPointers[jobId];
    if (opIdx >= job.operations.length) continue;

    const op = job.operations[opIdx];
    jobOpPointers[jobId]++;

    const readyTime = Math.max(machineEndTimes[op.machineId], jobEndTimes[jobId]);
    const startTime = readyTime;
    const endTime = startTime + op.duration;

    machineEndTimes[op.machineId] = endTime;
    jobEndTimes[jobId] = endTime;

    schedule.push({
      jobId,
      opIndex: opIdx + 1,
      machineId: op.machineId,
      startTime,
      endTime,
      duration: op.duration,
      color: job.color,
    });
  }

  const makespan = Math.max(...machineEndTimes, 0);
  return { makespan, schedule };
}

// 评估 3D 装箱极点与底部支撑算法
export function evaluate3dPacking(
  boxOrder: number[],
  boxes: Box3D[],
  container: { L: number; W: number; H: number }
): { fillRate: number; placedBoxes: Box3D[]; totalVolumePlaced: number } {
  const containerVol = container.L * container.W * container.H;
  const placed: Box3D[] = [];
  let totalVol = 0;

  // 模拟基于极点几何放置 (Bottom-Left-Front)
  let currX = 0;
  let currY = 0;
  let currZ = 0;
  let layerMaxH = 0;
  let rowMaxW = 0;

  for (const boxId of boxOrder) {
    const box = boxes.find(b => b.id === boxId);
    if (!box) continue;

    const { w, d, h } = box;

    // 检查 X 方向
    if (currX + w > container.L) {
      currX = 0;
      currY += rowMaxW;
      rowMaxW = 0;
    }

    // 检查 Y 方向
    if (currY + d > container.W) {
      currX = 0;
      currY = 0;
      currZ += layerMaxH;
      layerMaxH = 0;
      rowMaxW = 0;
    }

    // 检查 Z 方向
    if (currZ + h <= container.H) {
      placed.push({
        ...box,
        placed: {
          x: currX,
          y: currY,
          z: currZ,
          rotated: false,
        },
      });

      totalVol += w * d * h;
      currX += w;
      rowMaxW = Math.max(rowMaxW, d);
      layerMaxH = Math.max(layerMaxH, h);
    }
  }

  const fillRate = (totalVol / containerVol) * 100;
  return { fillRate, placedBoxes: placed, totalVolumePlaced: totalVol };
}

// 评估投资组合 Sharpe 比率与收益波动
export function evaluatePortfolio(
  rawWeights: number[],
  assets: Asset[],
  rfRate: number = 2.5
): { expectedReturn: number; volatility: number; sharpe: number; normalizedWeights: number[] } {
  const sum = rawWeights.reduce((a, b) => a + Math.max(0, b), 0) || 1;
  const weights = rawWeights.map(w => Math.max(0, w) / sum);

  let expRet = 0;
  for (let i = 0; i < assets.length; i++) {
    expRet += weights[i] * assets[i].expectedReturn;
  }

  // 简化的分散化风险模型 (考虑资产间平均相关系数 rho = 0.3)
  const rho = 0.3;
  let variance = 0;
  for (let i = 0; i < assets.length; i++) {
    for (let j = 0; j < assets.length; j++) {
      const sig_i = assets[i].volatility;
      const sig_j = assets[j].volatility;
      const cov = i === j ? sig_i * sig_i : rho * sig_i * sig_j;
      variance += weights[i] * weights[j] * cov;
    }
  }

  const volatility = Math.sqrt(Math.max(0.0001, variance));
  const sharpe = (expRet - rfRate) / volatility;

  return {
    expectedReturn: expRet,
    volatility,
    sharpe,
    normalizedWeights: weights,
  };
}

// 计算种群的多样性 (基于染色体汉明距离或方差)
export function calculatePopulationDiversity(population: number[][]): number {
  if (!population || population.length <= 1) return 0;
  const popSize = population.length;
  const chromLen = population[0].length;
  let diffCount = 0;
  let totalCompares = 0;

  const sampleSize = Math.min(popSize, 20);
  for (let i = 0; i < sampleSize; i++) {
    for (let j = i + 1; j < sampleSize; j++) {
      for (let k = 0; k < chromLen; k++) {
        if (population[i][k] !== population[j][k]) {
          diffCount++;
        }
        totalCompares++;
      }
    }
  }

  return totalCompares > 0 ? diffCount / totalCompares : 0;
}

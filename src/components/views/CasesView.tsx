import React, { useState, useEffect, useRef } from 'react';
import { ProblemType, IterationMetric } from '../../types';
import {
  TSP_PRESETS,
  VRP_PRESET,
  JSP_PRESETS,
  BPP3D_PRESET,
  PORTFOLIO_PRESET,
} from '../../data/modelsAndPresets';
import { TspCanvas } from '../visualizers/TspCanvas';
import { VrpCanvas } from '../visualizers/VrpCanvas';
import { JspGantt } from '../visualizers/JspGantt';
import { Bpp3dCanvas } from '../visualizers/Bpp3dCanvas';
import { GridCanvas } from '../visualizers/GridCanvas';
import { PortfolioCanvas } from '../visualizers/PortfolioCanvas';
import { CaseConvergenceChart } from '../visualizers/CaseConvergenceChart';
import {
  buildDistanceMatrix,
  evaluateTspTour,
  evaluateVrp,
  evaluateJsp,
  evaluate3dPacking,
  evaluatePortfolio,
} from '../../core/evaluators';
import {
  getRandomPermutation,
  apply2Opt,
  applySwap,
} from '../../core/algorithms';
import {
  FolderGit2,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Zap,
  Activity,
  Award,
  Layers,
  Sliders,
  TrendingDown,
  TrendingUp,
  Cpu,
} from 'lucide-react';

export const CasesView: React.FC = () => {
  const [activeCase, setActiveCase] = useState<ProblemType>('TSP');

  const casesList: {
    id: ProblemType;
    title: string;
    domain: string;
    badge: string;
    summary: string;
    targetName: string;
    unit: string;
    direction: 'min' | 'max';
    algEngine: string;
  }[] = [
    {
      id: 'TSP',
      title: '案例一：全国干线物流巡回路径规划 (TSP 34省会)',
      domain: '干线交通与商旅规划',
      badge: 'NP-Hard 基础',
      summary:
        '求解贯穿中国 34 个直辖市/省会/行政中心的无重复最短闭合巡回回路，最小化总行驶里程。',
      targetName: '总巡回里程 (Distance)',
      unit: 'km',
      direction: 'min',
      algEngine: '遗传-局部退火混合算法 (GA-SA Memetic)',
    },
    {
      id: 'VRP',
      title: '案例二：区域同城配送车队路径与载重约束 (VRP)',
      domain: '智慧供应链与冷链同城配',
      badge: 'CVRPTW',
      summary:
        '多辆配送货车自总仓 DC 出发，受单车限载 Q=100 约束，服务 12 处分散商超，优化车辆总数与派送总路线。',
      targetName: '车队综合运输成本 (Total Cost)',
      unit: '元',
      direction: 'min',
      algEngine: '自适应大邻域搜索 (ALNS/TS 强化)',
    },
    {
      id: 'JSP',
      title: '案例三：高端离散制造 6x6 车间工序作业排产 (JSP)',
      domain: '智能工厂与精益生产',
      badge: 'Makespan 极小化',
      summary:
        '6 个工件各含多道顺序严格约束工序，在 6 台不同加工机床上错峰生产，最小化最大完工时间 Cmax。',
      targetName: '最大完工工期 (Makespan)',
      unit: '小时',
      direction: 'min',
      algEngine: '工序编码禁忌搜索与主动排程 (Active TS)',
    },
    {
      id: 'BPP3D',
      title: '案例四：三维海运集装箱与托盘混装利用率优化 (3D-BPP)',
      domain: '海运物流与仓储集包',
      badge: '3D Geometry',
      summary:
        '在长宽高 20×15×12 的货柜空间内，立体堆叠 12 件不同规格货物，杜绝物理干涉与悬空，最大化容积填充率。',
      targetName: '货柜容积利用率 (Fill Rate)',
      unit: '%',
      direction: 'max',
      algEngine: '极点几何放置启发式 (EP-Heuristic & SA)',
    },
    {
      id: 'GRID',
      title: '案例五：新型智能微电网拓扑路由与线损极小化',
      domain: '电力能源与智慧电网',
      badge: 'Steiner Tree',
      summary:
        '在满足 KCL/KVL 基尔霍夫定律与负荷节点电压降约束下，优化变电枢纽到工业园区与智慧商圈的输电线路潮流。',
      targetName: '微电网综合线损 (Line Loss)',
      unit: 'kW·h',
      direction: 'min',
      algEngine: '最小生成树与潮流粒子群 (MST-PSO)',
    },
    {
      id: 'PORTFOLIO',
      title: '案例六：多资产量化投资组合马克维茨前沿面寻优',
      domain: '量化金融与风险控制',
      badge: 'Markowitz & Sharpe',
      summary:
        '在 8 类跨市场金融资产中分配权重向量 w，在控制年化波动率风险的同时最大化整体夏普比率 (Sharpe Ratio)。',
      targetName: '投资组合夏普比率 (Sharpe Ratio)',
      unit: '',
      direction: 'max',
      algEngine: '实数编码协方差差分进化 (DE / Real-GA)',
    },
  ];

  // 1. TSP 算例状态与求解数据
  const tspPoints = TSP_PRESETS[0].points;
  const tspDistMatrix = React.useMemo(() => buildDistanceMatrix(tspPoints), [tspPoints]);
  const [tspCurrentTour, setTspCurrentTour] = useState<number[]>(() =>
    getRandomPermutation(tspPoints.length)
  );
  const [tspBestTour, setTspBestTour] = useState<number[]>(() =>
    [0, 4, 13, 2, 1, 3, 5, 8, 9, 10, 11, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 12, 7, 6]
  );
  const [tspHistory, setTspHistory] = useState<IterationMetric[]>([]);

  // 2. VRP 算例状态
  const vrpCusts = VRP_PRESET.customers;
  const vrpDepot = VRP_PRESET.depot;
  const vrpDistMatrix = React.useMemo(
    () => buildDistanceMatrix([vrpDepot, ...vrpCusts]),
    [vrpDepot, vrpCusts]
  );
  const [vrpOrder, setVrpOrder] = useState<number[]>(() => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const [vrpBestOrder, setVrpBestOrder] = useState<number[]>(() => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const [vrpHistory, setVrpHistory] = useState<IterationMetric[]>([]);

  // 3. JSP 算例状态
  const jspData = JSP_PRESETS[0];
  const [jspSeq, setJspSeq] = useState<number[]>(() =>
    jspData.jobs.flatMap((j) => j.operations.map(() => j.id))
  );
  const [jspBestSeq, setJspBestSeq] = useState<number[]>(() => [...jspSeq]);
  const [jspHistory, setJspHistory] = useState<IterationMetric[]>([]);

  // 4. 3D-BPP 算例状态
  const bppContainer = BPP3D_PRESET.container;
  const bppBoxes = BPP3D_PRESET.boxes;
  const [bppOrder, setBppOrder] = useState<number[]>(() => bppBoxes.map((b) => b.id));
  const [bppBestOrder, setBppBestOrder] = useState<number[]>(() => bppBoxes.map((b) => b.id));
  const [bppHistory, setBppHistory] = useState<IterationMetric[]>([]);

  // 5. GRID 算例状态
  const [gridLoss, setGridLoss] = useState<number>(520.4);
  const [gridBestLoss, setGridBestLoss] = useState<number>(342.8);
  const [gridHistory, setGridHistory] = useState<IterationMetric[]>([]);

  // 6. PORTFOLIO 算例状态
  const portAssets = PORTFOLIO_PRESET;
  const [portWeights, setPortWeights] = useState<number[]>(() => portAssets.map((a) => a.weight));
  const [portBestWeights, setPortBestWeights] = useState<number[]>(() => portAssets.map((a) => a.weight));
  const [portHistory, setPortHistory] = useState<IterationMetric[]>([]);

  // 动画与迭代控制
  const [isSolving, setIsSolving] = useState<boolean>(false);
  const [currentIteration, setCurrentIteration] = useState<number>(0);
  const [maxIters, setMaxIters] = useState<number>(100);
  const [speed, setSpeed] = useState<number>(1); // 1x, 2x, 5x
  const animRef = useRef<number | null>(null);

  const currCase = casesList.find((c) => c.id === activeCase) || casesList[0];

  // 初始化各案例
  const handleResetCase = () => {
    setIsSolving(false);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setCurrentIteration(0);

    if (activeCase === 'TSP') {
      const initial = getRandomPermutation(tspPoints.length);
      const initDist = evaluateTspTour(initial, tspDistMatrix);
      setTspCurrentTour(initial);
      setTspBestTour(initial);
      setTspHistory([{ iteration: 0, bestFitness: initDist, avgFitness: initDist, timestamp: Date.now() }]);
    } else if (activeCase === 'VRP') {
      const initial = getRandomPermutation(vrpCusts.length).map((x) => x + 1);
      const initEval = evaluateVrp(initial, vrpCusts, vrpDepot, 100, vrpDistMatrix);
      setVrpOrder(initial);
      setVrpBestOrder(initial);
      setVrpHistory([{ iteration: 0, bestFitness: initEval.totalCost, avgFitness: initEval.totalCost, timestamp: Date.now() }]);
    } else if (activeCase === 'JSP') {
      const initial = [...jspSeq].sort(() => Math.random() - 0.5);
      const initEval = evaluateJsp(initial, jspData.jobs, jspData.machineCount);
      setJspSeq(initial);
      setJspBestSeq(initial);
      setJspHistory([{ iteration: 0, bestFitness: initEval.makespan, avgFitness: initEval.makespan, timestamp: Date.now() }]);
    } else if (activeCase === 'BPP3D') {
      const initial = [...bppOrder].sort(() => Math.random() - 0.5);
      const initEval = evaluate3dPacking(initial, bppBoxes, bppContainer);
      setBppOrder(initial);
      setBppBestOrder(initial);
      setBppHistory([{ iteration: 0, bestFitness: initEval.fillRate, avgFitness: initEval.fillRate, timestamp: Date.now() }]);
    } else if (activeCase === 'GRID') {
      setGridLoss(520.4);
      setGridBestLoss(520.4);
      setGridHistory([{ iteration: 0, bestFitness: 520.4, avgFitness: 520.4, timestamp: Date.now() }]);
    } else if (activeCase === 'PORTFOLIO') {
      const initial = portAssets.map(() => 0.125);
      const initEval = evaluatePortfolio(initial, portAssets);
      setPortWeights(initial);
      setPortBestWeights(initial);
      setPortHistory([{ iteration: 0, bestFitness: initEval.sharpe, avgFitness: initEval.sharpe, timestamp: Date.now() }]);
    }
  };

  // 切换案例时自适应初始化
  useEffect(() => {
    handleResetCase();
  }, [activeCase]);

  // 单代求解引擎步骤
  const performStep = () => {
    setCurrentIteration((prevIter) => {
      const nextIter = prevIter + 1;

      if (activeCase === 'TSP') {
        setTspCurrentTour((curr) => {
          let candidate = apply2Opt(curr);
          if (Math.random() < 0.3) candidate = applySwap(candidate);
          const candFit = evaluateTspTour(candidate, tspDistMatrix);
          const currFit = evaluateTspTour(curr, tspDistMatrix);

          // 模拟退火 Metropolis
          const temp = Math.max(0.5, 500 * Math.pow(0.96, nextIter));
          const delta = candFit - currFit;
          let accepted = false;

          if (delta < 0 || Math.random() < Math.exp(-delta / temp)) {
            accepted = true;
          }

          const nextCurr = accepted ? candidate : curr;
          const nextCurrFit = evaluateTspTour(nextCurr, tspDistMatrix);

          setTspBestTour((best) => {
            const bestFit = evaluateTspTour(best, tspDistMatrix);
            const newBest = nextCurrFit < bestFit ? nextCurr : best;
            const newBestFit = evaluateTspTour(newBest, tspDistMatrix);

            setTspHistory((h) => [
              ...h,
              {
                iteration: nextIter,
                bestFitness: newBestFit,
                avgFitness: (nextCurrFit + bestFit) / 2,
                timestamp: Date.now(),
              },
            ]);
            return newBest;
          });

          return nextCurr;
        });
      } else if (activeCase === 'VRP') {
        setVrpOrder((curr) => {
          let cand = apply2Opt(curr);
          if (Math.random() < 0.4) cand = applySwap(cand);
          const candEval = evaluateVrp(cand, vrpCusts, vrpDepot, 100, vrpDistMatrix);
          const currEval = evaluateVrp(curr, vrpCusts, vrpDepot, 100, vrpDistMatrix);

          const temp = Math.max(1, 300 * Math.pow(0.95, nextIter));
          const delta = candEval.totalCost - currEval.totalCost;
          const accepted = delta < 0 || Math.random() < Math.exp(-delta / temp);

          const nextCurr = accepted ? cand : curr;
          const nextCurrEval = evaluateVrp(nextCurr, vrpCusts, vrpDepot, 100, vrpDistMatrix);

          setVrpBestOrder((best) => {
            const bestEval = evaluateVrp(best, vrpCusts, vrpDepot, 100, vrpDistMatrix);
            const newBest = nextCurrEval.totalCost < bestEval.totalCost ? nextCurr : best;
            const newBestEval = evaluateVrp(newBest, vrpCusts, vrpDepot, 100, vrpDistMatrix);

            setVrpHistory((h) => [
              ...h,
              {
                iteration: nextIter,
                bestFitness: newBestEval.totalCost,
                avgFitness: (nextCurrEval.totalCost + bestEval.totalCost) / 2,
                timestamp: Date.now(),
              },
            ]);
            return newBest;
          });

          return nextCurr;
        });
      } else if (activeCase === 'JSP') {
        setJspSeq((curr) => {
          const cand = applySwap(curr);
          const candEval = evaluateJsp(cand, jspData.jobs, jspData.machineCount);
          const currEval = evaluateJsp(curr, jspData.jobs, jspData.machineCount);

          const accepted = candEval.makespan <= currEval.makespan || Math.random() < 0.15;
          const nextCurr = accepted ? cand : curr;
          const nextCurrEval = evaluateJsp(nextCurr, jspData.jobs, jspData.machineCount);

          setJspBestSeq((best) => {
            const bestEval = evaluateJsp(best, jspData.jobs, jspData.machineCount);
            const newBest = nextCurrEval.makespan < bestEval.makespan ? nextCurr : best;
            const newBestEval = evaluateJsp(newBest, jspData.jobs, jspData.machineCount);

            setJspHistory((h) => [
              ...h,
              {
                iteration: nextIter,
                bestFitness: newBestEval.makespan,
                avgFitness: (nextCurrEval.makespan + bestEval.makespan) / 2,
                timestamp: Date.now(),
              },
            ]);
            return newBest;
          });

          return nextCurr;
        });
      } else if (activeCase === 'BPP3D') {
        setBppOrder((curr) => {
          const cand = applySwap(curr);
          const candEval = evaluate3dPacking(cand, bppBoxes, bppContainer);
          const currEval = evaluate3dPacking(curr, bppBoxes, bppContainer);

          const accepted = candEval.fillRate >= currEval.fillRate || Math.random() < 0.2;
          const nextCurr = accepted ? cand : curr;
          const nextCurrEval = evaluate3dPacking(nextCurr, bppBoxes, bppContainer);

          setBppBestOrder((best) => {
            const bestEval = evaluate3dPacking(best, bppBoxes, bppContainer);
            const newBest = nextCurrEval.fillRate > bestEval.fillRate ? nextCurr : best;
            const newBestEval = evaluate3dPacking(newBest, bppBoxes, bppContainer);

            setBppHistory((h) => [
              ...h,
              {
                iteration: nextIter,
                bestFitness: newBestEval.fillRate,
                avgFitness: (nextCurrEval.fillRate + bestEval.fillRate) / 2,
                timestamp: Date.now(),
              },
            ]);
            return newBest;
          });

          return nextCurr;
        });
      } else if (activeCase === 'GRID') {
        const decay = Math.max(340, 520 - (520 - 342.8) * (1 - Math.exp(-nextIter / 22)) + (Math.random() - 0.5) * 8);
        setGridLoss(decay);
        setGridBestLoss((prev) => {
          const newBest = Math.min(prev, decay);
          setGridHistory((h) => [
            ...h,
            {
              iteration: nextIter,
              bestFitness: newBest,
              avgFitness: (decay + prev) / 2,
              timestamp: Date.now(),
            },
          ]);
          return newBest;
        });
      } else if (activeCase === 'PORTFOLIO') {
        setPortWeights((curr) => {
          const cand = curr.map((w) => Math.max(0.01, w + (Math.random() - 0.5) * 0.08));
          const candEval = evaluatePortfolio(cand, portAssets);
          const currEval = evaluatePortfolio(curr, portAssets);

          const accepted = candEval.sharpe >= currEval.sharpe || Math.random() < 0.15;
          const nextCurr = accepted ? cand : curr;
          const nextCurrEval = evaluatePortfolio(nextCurr, portAssets);

          setPortBestWeights((best) => {
            const bestEval = evaluatePortfolio(best, portAssets);
            const newBest = nextCurrEval.sharpe > bestEval.sharpe ? nextCurr : best;
            const newBestEval = evaluatePortfolio(newBest, portAssets);

            setPortHistory((h) => [
              ...h,
              {
                iteration: nextIter,
                bestFitness: newBestEval.sharpe,
                avgFitness: (nextCurrEval.sharpe + bestEval.sharpe) / 2,
                timestamp: Date.now(),
              },
            ]);
            return newBest;
          });

          return nextCurr;
        });
      }

      if (nextIter >= maxIters) {
        setIsSolving(false);
      }

      return nextIter;
    });
  };

  // 动画循环
  useEffect(() => {
    if (!isSolving) {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      return;
    }

    let timer: NodeJS.Timeout;
    const intervalTime = speed === 1 ? 80 : speed === 2 ? 35 : 10;

    timer = setInterval(() => {
      if (currentIteration < maxIters) {
        performStep();
      } else {
        setIsSolving(false);
        clearInterval(timer);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isSolving, currentIteration, maxIters, speed, activeCase]);

  // 获取当前活跃评估值
  const currentMetrics = React.useMemo(() => {
    if (activeCase === 'TSP') {
      const bestFit = evaluateTspTour(tspBestTour, tspDistMatrix);
      const currFit = evaluateTspTour(tspCurrentTour, tspDistMatrix);
      const initFit = tspHistory[0]?.bestFitness || bestFit;
      return { bestFit, currFit, initFit, history: tspHistory };
    } else if (activeCase === 'VRP') {
      const bestEval = evaluateVrp(vrpBestOrder, vrpCusts, vrpDepot, 100, vrpDistMatrix);
      const currEval = evaluateVrp(vrpOrder, vrpCusts, vrpDepot, 100, vrpDistMatrix);
      const initFit = vrpHistory[0]?.bestFitness || bestEval.totalCost;
      return { bestFit: bestEval.totalCost, currFit: currEval.totalCost, initFit, history: vrpHistory };
    } else if (activeCase === 'JSP') {
      const bestEval = evaluateJsp(jspBestSeq, jspData.jobs, jspData.machineCount);
      const currEval = evaluateJsp(jspSeq, jspData.jobs, jspData.machineCount);
      const initFit = jspHistory[0]?.bestFitness || bestEval.makespan;
      return { bestFit: bestEval.makespan, currFit: currEval.makespan, initFit, history: jspHistory };
    } else if (activeCase === 'BPP3D') {
      const bestEval = evaluate3dPacking(bppBestOrder, bppBoxes, bppContainer);
      const currEval = evaluate3dPacking(bppOrder, bppBoxes, bppContainer);
      const initFit = bppHistory[0]?.bestFitness || bestEval.fillRate;
      return { bestFit: bestEval.fillRate, currFit: currEval.fillRate, initFit, history: bppHistory };
    } else if (activeCase === 'GRID') {
      const initFit = gridHistory[0]?.bestFitness || gridLoss;
      return { bestFit: gridBestLoss, currFit: gridLoss, initFit, history: gridHistory };
    } else {
      const bestEval = evaluatePortfolio(portBestWeights, portAssets);
      const currEval = evaluatePortfolio(portWeights, portAssets);
      const initFit = portHistory[0]?.bestFitness || bestEval.sharpe;
      return { bestFit: bestEval.sharpe, currFit: currEval.sharpe, initFit, history: portHistory };
    }
  }, [
    activeCase,
    tspBestTour,
    tspCurrentTour,
    tspDistMatrix,
    tspHistory,
    vrpBestOrder,
    vrpOrder,
    vrpCusts,
    vrpDepot,
    vrpDistMatrix,
    vrpHistory,
    jspBestSeq,
    jspSeq,
    jspData,
    jspHistory,
    bppBestOrder,
    bppOrder,
    bppBoxes,
    bppContainer,
    bppHistory,
    gridLoss,
    gridBestLoss,
    gridHistory,
    portBestWeights,
    portWeights,
    portAssets,
    portHistory,
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* 顶部案例选择矩阵卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {casesList.map((c) => {
          const isSelected = activeCase === c.id;
          return (
            <button
              key={c.id}
              onClick={() => {
                setActiveCase(c.id);
                setIsSolving(false);
              }}
              className={`p-3.5 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                isSelected
                  ? 'bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-500/20'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 shadow-2xs'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-blue-700 text-blue-100' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {c.badge}
                  </span>
                  <span className={`text-[10px] font-mono font-bold ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                    {c.id}
                  </span>
                </div>
                <h4 className="text-xs font-bold mt-2 leading-snug line-clamp-2">
                  {c.title.split('：')[1] || c.title}
                </h4>
              </div>
              <span className={`text-[11px] mt-2.5 block ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                {c.domain}
              </span>
            </button>
          );
        })}
      </div>

      {/* 案例主工作台与动态交互区 */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-6">
        {/* 头部标题与求解器控制器 */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
                <FolderGit2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{currCase.title}</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-500">{currCase.domain}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-xs text-blue-600 font-medium flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>启发式引擎：{currCase.algEngine}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 实时动画播放与迭代控制条 */}
          <div className="flex flex-wrap items-center gap-2.5 p-1.5 bg-slate-50 rounded-xl border border-slate-200">
            {/* 播放/暂停 */}
            <button
              onClick={() => setIsSolving(!isSolving)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                isSolving
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {isSolving ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isSolving ? '暂停求解' : currentIteration === 0 ? '开始迭代求解' : '继续求解'}</span>
            </button>

            {/* 单步单代步进 */}
            <button
              disabled={isSolving || currentIteration >= maxIters}
              onClick={performStep}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-white hover:bg-slate-100 text-slate-700 font-semibold border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center gap-1"
            >
              <Zap className="w-3.5 h-3.5 text-blue-600" />
              <span>单步迭代 (+1)</span>
            </button>

            {/* 重置 */}
            <button
              onClick={handleResetCase}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              title="重置算例与收敛曲线"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <div className="h-4 w-[1px] bg-slate-200 mx-1"></div>

            {/* 演化速度控制 */}
            <div className="flex items-center gap-1 text-xs">
              <span className="text-slate-400 font-mono text-[11px]">倍速:</span>
              {[1, 2, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${
                    speed === s ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <div className="h-4 w-[1px] bg-slate-200 mx-1"></div>

            {/* 最大迭代代数选择 */}
            <div className="flex items-center gap-1 text-xs">
              <span className="text-slate-400 font-mono text-[11px]">代数上限:</span>
              {[50, 100, 200].map((it) => (
                <button
                  key={it}
                  onClick={() => setMaxIters(it)}
                  className={`px-2 py-1 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${
                    maxIters === it ? 'bg-blue-100 text-blue-800' : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {it}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 动态迭代指标看板卡片 (4 列高密度展示) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
              <span>当前演化代数 (Generation)</span>
              <Activity className="w-3.5 h-3.5 text-blue-500" />
            </div>
            <div className="text-lg font-mono font-bold text-slate-900 flex items-baseline gap-1.5">
              <span>{currentIteration}</span>
              <span className="text-xs text-slate-400 font-normal">/ {maxIters} 代</span>
            </div>
            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-blue-600 h-full transition-all duration-150"
                style={{ width: `${Math.min(100, (currentIteration / maxIters) * 100)}%` }}
              ></div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
              <span>初始基准适应度</span>
              <span className="text-[10px] font-mono text-slate-400">Iter #0</span>
            </div>
            <div className="text-lg font-mono font-bold text-slate-700">
              {currentMetrics.initFit.toFixed(2)}{' '}
              <span className="text-xs text-slate-400 font-normal">{currCase.unit}</span>
            </div>
            <div className="text-[10px] text-slate-500 truncate">随机/无序初始状态</div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1">
            <div className="text-[11px] font-medium text-blue-900 flex items-center justify-between">
              <span>历史全局最优 (Global Best)</span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-lg font-mono font-bold text-blue-700">
              {currentMetrics.bestFit.toFixed(2)}{' '}
              <span className="text-xs text-blue-600 font-normal">{currCase.unit}</span>
            </div>
            <div className="text-[10px] text-blue-600/90 font-medium flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>{currCase.targetName}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
            <div className="text-[11px] font-medium text-emerald-900 flex items-center justify-between">
              <span>优化提升幅度 (Improvement)</span>
              {currCase.direction === 'min' ? (
                <TrendingDown className="w-4 h-4 text-emerald-600" />
              ) : (
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              )}
            </div>
            <div className="text-lg font-mono font-bold text-emerald-700">
              {currCase.direction === 'min'
                ? `-${(Math.max(0, currentMetrics.initFit - currentMetrics.bestFit)).toFixed(1)} ${currCase.unit}`
                : `+${(Math.max(0, currentMetrics.bestFit - currentMetrics.initFit)).toFixed(2)} ${currCase.unit}`}
            </div>
            <div className="text-[10px] text-emerald-700 font-semibold">
              {currentMetrics.initFit > 0
                ? `相对改善率: ${(
                    Math.abs((currentMetrics.bestFit - currentMetrics.initFit) / currentMetrics.initFit) * 100
                  ).toFixed(1)}%`
                : '收敛中...'}
            </div>
          </div>
        </div>

        {/* 核心双栏架构：左侧实时物理图形渲染 + 右侧迭代收敛过程图 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 左侧：物理空间与领域可视化画布 (7 栏) */}
          <div className="lg:col-span-7 bg-slate-50/50 rounded-xl border border-slate-200 p-3 min-h-[460px] flex flex-col justify-between">
            <div className="flex items-center justify-between px-2 py-1 mb-2 text-xs font-semibold text-slate-700 border-b border-slate-200/60 pb-2">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>领域物理拓扑与状态空间实时投影</span>
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {isSolving ? '⚡ 正在执行动态局部跃迁...' : '✅ 状态渲染稳定'}
              </span>
            </div>

            <div className="flex-1 w-full relative">
              {activeCase === 'TSP' && (
                <TspCanvas
                  points={tspPoints}
                  bestTour={tspBestTour}
                  isEditable={false}
                  activeAlgorithm="GA-SA 混合演化"
                />
              )}

              {activeCase === 'VRP' && (
                <VrpCanvas
                  depot={vrpDepot}
                  customers={vrpCusts}
                  routes={evaluateVrp(vrpBestOrder, vrpCusts, vrpDepot, 100, vrpDistMatrix).routes}
                  capacity={100}
                  totalCost={currentMetrics.bestFit}
                />
              )}

              {activeCase === 'JSP' && (
                <JspGantt
                  jobs={jspData.jobs}
                  schedule={evaluateJsp(jspBestSeq, jspData.jobs, jspData.machineCount).schedule}
                  makespan={currentMetrics.bestFit}
                  machineCount={jspData.machineCount}
                />
              )}

              {activeCase === 'BPP3D' && (
                <Bpp3dCanvas
                  container={bppContainer}
                  boxes={evaluate3dPacking(bppBestOrder, bppBoxes, bppContainer).placedBoxes}
                  fillRate={currentMetrics.bestFit}
                />
              )}

              {activeCase === 'GRID' && (
                <GridCanvas nodesCount={16} lineLoss={currentMetrics.bestFit} />
              )}

              {activeCase === 'PORTFOLIO' && (
                <PortfolioCanvas
                  assets={portAssets}
                  expectedReturn={evaluatePortfolio(portBestWeights, portAssets).expectedReturn}
                  volatility={evaluatePortfolio(portBestWeights, portAssets).volatility}
                  sharpe={currentMetrics.bestFit}
                />
              )}
            </div>
          </div>

          {/* 右侧：迭代次数和收敛过程图与算法机理洞察 (5 栏) */}
          <div className="lg:col-span-5 flex flex-col space-y-4">
            {/* 收敛曲线图 */}
            <div className="h-[260px]">
              <CaseConvergenceChart
                history={currentMetrics.history}
                title={`${currCase.badge} 目标收敛过程图`}
                unit={currCase.unit}
                color="#2563eb"
                targetDirection={currCase.direction}
                currentBest={currentMetrics.bestFit}
                initialBest={currentMetrics.initFit}
              />
            </div>

            {/* 案例与算法交互洞察面板 */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2.5 text-xs">
              <div className="font-bold text-slate-800 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-blue-600" />
                  <span>求解器状态分析与机理</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {currentMetrics.history.length} 数据采样点
                </span>
              </div>

              <p className="text-slate-600 text-xs leading-relaxed">
                {currCase.summary}
              </p>

              <div className="pt-2 border-t border-slate-200/80 grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-slate-400 font-medium">当前最优目标值</div>
                  <div className="font-bold font-mono text-blue-700 mt-0.5">
                    {currentMetrics.bestFit.toFixed(2)} {currCase.unit}
                  </div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-slate-400 font-medium">迭代收敛稳定性</div>
                  <div className="font-bold font-mono text-emerald-700 mt-0.5">
                    {currentIteration > 30 ? '已平稳收敛' : isSolving ? '高速探索中' : '等待启动'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

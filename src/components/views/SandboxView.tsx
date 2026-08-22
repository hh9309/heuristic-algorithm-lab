import React, { useState, useEffect, useRef } from 'react';
import { Point2D, ProblemType, IterationMetric } from '../../types';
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
import { PortfolioCanvas } from '../visualizers/PortfolioCanvas';
import { CaseConvergenceChart } from '../visualizers/CaseConvergenceChart';
import { DataExportModal } from '../common/DataExportModal';
import { ExportDataPayload } from '../../utils/dataExporter';
import {
  evaluateTspTour,
  buildDistanceMatrix,
  evaluateVrp,
  evaluateJsp,
  evaluate3dPacking,
  evaluatePortfolio,
} from '../../core/evaluators';
import { apply2Opt, applySwap, getRandomPermutation } from '../../core/algorithms';
import {
  Sliders,
  RefreshCw,
  Plus,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  Zap,
  Activity,
  Award,
  Sparkles,
  Layers,
  Download,
} from 'lucide-react';

export const SandboxView: React.FC = () => {
  const [activeType, setActiveType] = useState<ProblemType>('TSP');
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

  // TSP 沙盒状态
  const [tspPoints, setTspPoints] = useState<Point2D[]>(TSP_PRESETS[0].points);
  const tspDistMatrix = React.useMemo(() => buildDistanceMatrix(tspPoints), [tspPoints]);
  const [tspTour, setTspTour] = useState<number[]>(() =>
    Array.from({ length: tspPoints.length }, (_, i) => i)
  );
  const [tspBestTour, setTspBestTour] = useState<number[]>(() =>
    Array.from({ length: tspPoints.length }, (_, i) => i)
  );
  const [tspHistory, setTspHistory] = useState<IterationMetric[]>([]);

  // VRP 沙盒状态
  const [vrpDepot, setVrpDepot] = useState<Point2D>(VRP_PRESET.depot);
  const [vrpCusts, setVrpCusts] = useState<Point2D[]>(VRP_PRESET.customers);
  const [vrpCapacity, setVrpCapacity] = useState<number>(100);
  const vrpDistMatrix = React.useMemo(
    () => buildDistanceMatrix([vrpDepot, ...vrpCusts]),
    [vrpDepot, vrpCusts]
  );
  const [vrpOrder, setVrpOrder] = useState<number[]>(() =>
    Array.from({ length: vrpCusts.length }, (_, i) => i + 1)
  );
  const [vrpBestOrder, setVrpBestOrder] = useState<number[]>(() =>
    Array.from({ length: vrpCusts.length }, (_, i) => i + 1)
  );
  const [vrpHistory, setVrpHistory] = useState<IterationMetric[]>([]);

  // JSP 沙盒状态
  const [jspData, setJspData] = useState(JSP_PRESETS[0]);
  const [jspSeq, setJspSeq] = useState<number[]>(() =>
    jspData.jobs.flatMap((j) => j.operations.map(() => j.id))
  );
  const [jspBestSeq, setJspBestSeq] = useState<number[]>(() => [...jspSeq]);
  const [jspHistory, setJspHistory] = useState<IterationMetric[]>([]);

  // 3D 装箱沙盒状态
  const [bppContainer, setBppContainer] = useState(BPP3D_PRESET.container);
  const [bppBoxes, setBppBoxes] = useState(BPP3D_PRESET.boxes);
  const [bppOrder, setBppOrder] = useState<number[]>(() => bppBoxes.map((b) => b.id));
  const [bppBestOrder, setBppBestOrder] = useState<number[]>(() => bppBoxes.map((b) => b.id));
  const [bppHistory, setBppHistory] = useState<IterationMetric[]>([]);

  // 投资组合沙盒状态
  const [portfolioAssets, setPortfolioAssets] = useState(PORTFOLIO_PRESET);
  const [portWeights, setPortWeights] = useState<number[]>(() =>
    portfolioAssets.map((a) => a.weight)
  );
  const [portBestWeights, setPortBestWeights] = useState<number[]>(() =>
    portfolioAssets.map((a) => a.weight)
  );
  const [portHistory, setPortHistory] = useState<IterationMetric[]>([]);

  // 求解控制状态
  const [isSolving, setIsSolving] = useState<boolean>(false);
  const [iteration, setIteration] = useState<number>(0);
  const [maxIters, setMaxIters] = useState<number>(100);
  const [speed, setSpeed] = useState<number>(1);

  // 随机生成 TSP 节点
  const handleRandomizeTsp = (count: number) => {
    setIsSolving(false);
    setIteration(0);
    const points: Point2D[] = Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      name: `C${i + 1}`,
      x: Math.round(80 + Math.random() * 740),
      y: Math.round(80 + Math.random() * 400),
    }));
    setTspPoints(points);
    const initTour = Array.from({ length: points.length }, (_, i) => i);
    setTspTour(initTour);
    setTspBestTour(initTour);
    const dMat = buildDistanceMatrix(points);
    const fit = evaluateTspTour(initTour, dMat);
    setTspHistory([{ iteration: 0, bestFitness: fit, avgFitness: fit, timestamp: Date.now() }]);
  };

  // 重置当前沙盒求解状态
  const handleResetSandbox = () => {
    setIsSolving(false);
    setIteration(0);

    if (activeType === 'TSP') {
      const initTour = Array.from({ length: tspPoints.length }, (_, i) => i);
      const fit = evaluateTspTour(initTour, tspDistMatrix);
      setTspTour(initTour);
      setTspBestTour(initTour);
      setTspHistory([{ iteration: 0, bestFitness: fit, avgFitness: fit, timestamp: Date.now() }]);
    } else if (activeType === 'VRP') {
      const initOrder = Array.from({ length: vrpCusts.length }, (_, i) => i + 1);
      const evalRes = evaluateVrp(initOrder, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix);
      setVrpOrder(initOrder);
      setVrpBestOrder(initOrder);
      setVrpHistory([{ iteration: 0, bestFitness: evalRes.totalCost, avgFitness: evalRes.totalCost, timestamp: Date.now() }]);
    } else if (activeType === 'JSP') {
      const initSeq = jspData.jobs.flatMap((j) => j.operations.map(() => j.id));
      const evalRes = evaluateJsp(initSeq, jspData.jobs, jspData.machineCount);
      setJspSeq(initSeq);
      setJspBestSeq(initSeq);
      setJspHistory([{ iteration: 0, bestFitness: evalRes.makespan, avgFitness: evalRes.makespan, timestamp: Date.now() }]);
    } else if (activeType === 'BPP3D') {
      const initOrder = bppBoxes.map((b) => b.id);
      const evalRes = evaluate3dPacking(initOrder, bppBoxes, bppContainer);
      setBppOrder(initOrder);
      setBppBestOrder(initOrder);
      setBppHistory([{ iteration: 0, bestFitness: evalRes.fillRate, avgFitness: evalRes.fillRate, timestamp: Date.now() }]);
    } else if (activeType === 'PORTFOLIO') {
      const initWeights = portfolioAssets.map(() => 1 / portfolioAssets.length);
      const evalRes = evaluatePortfolio(initWeights, portfolioAssets);
      setPortWeights(initWeights);
      setPortBestWeights(initWeights);
      setPortHistory([{ iteration: 0, bestFitness: evalRes.sharpe, avgFitness: evalRes.sharpe, timestamp: Date.now() }]);
    }
  };

  // 切换沙盒类型时重置
  useEffect(() => {
    handleResetSandbox();
  }, [activeType]);

  // 单代演化求解
  const stepSandbox = () => {
    setIteration((prev) => {
      const nextIter = prev + 1;

      if (activeType === 'TSP') {
        setTspTour((curr) => {
          let cand = apply2Opt(curr);
          if (Math.random() < 0.3) cand = applySwap(cand);
          const candFit = evaluateTspTour(cand, tspDistMatrix);
          const currFit = evaluateTspTour(curr, tspDistMatrix);

          const temp = Math.max(0.1, 400 * Math.pow(0.96, nextIter));
          const delta = candFit - currFit;
          const accepted = delta < 0 || Math.random() < Math.exp(-delta / temp);

          const nextCurr = accepted ? cand : curr;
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
      } else if (activeType === 'VRP') {
        setVrpOrder((curr) => {
          let cand = apply2Opt(curr);
          if (Math.random() < 0.3) cand = applySwap(cand);
          const candEval = evaluateVrp(cand, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix);
          const currEval = evaluateVrp(curr, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix);

          const temp = Math.max(0.5, 300 * Math.pow(0.95, nextIter));
          const delta = candEval.totalCost - currEval.totalCost;
          const accepted = delta < 0 || Math.random() < Math.exp(-delta / temp);

          const nextCurr = accepted ? cand : curr;
          const nextCurrEval = evaluateVrp(nextCurr, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix);

          setVrpBestOrder((best) => {
            const bestEval = evaluateVrp(best, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix);
            const newBest = nextCurrEval.totalCost < bestEval.totalCost ? nextCurr : best;
            const newBestEval = evaluateVrp(newBest, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix);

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
      } else if (activeType === 'JSP') {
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
      } else if (activeType === 'BPP3D') {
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
      } else if (activeType === 'PORTFOLIO') {
        setPortWeights((curr) => {
          const cand = curr.map((w) => Math.max(0.01, w + (Math.random() - 0.5) * 0.08));
          const candEval = evaluatePortfolio(cand, portfolioAssets);
          const currEval = evaluatePortfolio(curr, portfolioAssets);

          const accepted = candEval.sharpe >= currEval.sharpe || Math.random() < 0.15;
          const nextCurr = accepted ? cand : curr;
          const nextCurrEval = evaluatePortfolio(nextCurr, portfolioAssets);

          setPortBestWeights((best) => {
            const bestEval = evaluatePortfolio(best, portfolioAssets);
            const newBest = nextCurrEval.sharpe > bestEval.sharpe ? nextCurr : best;
            const newBestEval = evaluatePortfolio(newBest, portfolioAssets);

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

  // 定时器驱动求解
  useEffect(() => {
    if (!isSolving) return;

    const intervalTime = speed === 1 ? 80 : speed === 2 ? 35 : 10;
    const timer = setInterval(() => {
      if (iteration < maxIters) {
        stepSandbox();
      } else {
        setIsSolving(false);
        clearInterval(timer);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isSolving, iteration, maxIters, speed, activeType]);

  // 计算当前指标
  const currentMetricData = React.useMemo(() => {
    if (activeType === 'TSP') {
      const best = evaluateTspTour(tspBestTour, tspDistMatrix);
      const init = tspHistory[0]?.bestFitness || best;
      return {
        best,
        init,
        history: tspHistory,
        unit: 'km',
        dir: 'min' as const,
        label: '总巡回里程',
      };
    } else if (activeType === 'VRP') {
      const bestEval = evaluateVrp(vrpBestOrder, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix);
      const init = vrpHistory[0]?.bestFitness || bestEval.totalCost;
      return {
        best: bestEval.totalCost,
        init,
        history: vrpHistory,
        unit: '元',
        dir: 'min' as const,
        label: '车队总成本',
      };
    } else if (activeType === 'JSP') {
      const bestEval = evaluateJsp(jspBestSeq, jspData.jobs, jspData.machineCount);
      const init = jspHistory[0]?.bestFitness || bestEval.makespan;
      return {
        best: bestEval.makespan,
        init,
        history: jspHistory,
        unit: 'h',
        dir: 'min' as const,
        label: 'Makespan 工期',
      };
    } else if (activeType === 'BPP3D') {
      const bestEval = evaluate3dPacking(bppBestOrder, bppBoxes, bppContainer);
      const init = bppHistory[0]?.bestFitness || bestEval.fillRate;
      return {
        best: bestEval.fillRate,
        init,
        history: bppHistory,
        unit: '%',
        dir: 'max' as const,
        label: '容积填充率',
      };
    } else {
      const bestEval = evaluatePortfolio(portBestWeights, portfolioAssets);
      const init = portHistory[0]?.bestFitness || bestEval.sharpe;
      return {
        best: bestEval.sharpe,
        init,
        history: portHistory,
        unit: '',
        dir: 'max' as const,
        label: '夏普比率',
      };
    }
  }, [
    activeType,
    tspBestTour,
    tspDistMatrix,
    tspHistory,
    vrpBestOrder,
    vrpCusts,
    vrpDepot,
    vrpCapacity,
    vrpDistMatrix,
    vrpHistory,
    jspBestSeq,
    jspData,
    jspHistory,
    bppBestOrder,
    bppBoxes,
    bppContainer,
    bppHistory,
    portBestWeights,
    portfolioAssets,
    portHistory,
  ]);

  // 构造导出数据载荷
  const currentExportPayload: ExportDataPayload = React.useMemo(() => {
    if (activeType === 'TSP') {
      const bestDist = evaluateTspTour(tspBestTour, tspDistMatrix);
      return {
        problemType: 'TSP',
        title: '旅行商问题 (TSP) 拓扑与路径数据',
        tspData: {
          points: tspPoints,
          distanceMatrix: tspDistMatrix,
          bestTour: tspBestTour,
          bestDistance: bestDist,
        },
      };
    } else if (activeType === 'VRP') {
      const evalRes = evaluateVrp(vrpBestOrder, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix);
      return {
        problemType: 'VRP',
        title: '多车辆路径问题 (CVRPTW) 配送中枢与客户数据',
        vrpData: {
          depot: vrpDepot,
          customers: vrpCusts,
          capacity: vrpCapacity,
          bestOrder: vrpBestOrder,
          bestCost: evalRes.totalCost,
        },
      };
    } else if (activeType === 'JSP') {
      const evalRes = evaluateJsp(jspBestSeq, jspData.jobs, jspData.machineCount);
      return {
        problemType: 'JSP',
        title: '车间作业调度问题 (JSP) 工序工时矩阵数据',
        jspData: {
          jobs: jspData.jobs,
          machineCount: jspData.machineCount,
          bestSequence: jspBestSeq,
          bestMakespan: evalRes.makespan,
        },
      };
    } else if (activeType === 'BPP3D') {
      const evalRes = evaluate3dPacking(bppBestOrder, bppBoxes, bppContainer);
      return {
        problemType: 'BPP3D',
        title: '三维集装箱装箱问题 (3D-BPP) 容器与货箱数据',
        bpp3dData: {
          container: bppContainer,
          boxes: bppBoxes,
          bestOrder: bppBestOrder,
          bestFillRate: evalRes.fillRate,
        },
      };
    } else {
      const evalRes = evaluatePortfolio(portBestWeights, portfolioAssets);
      return {
        problemType: 'PORTFOLIO',
        title: 'Markowitz 资产组合优化与收益风险数据',
        portfolioData: {
          assets: portfolioAssets,
          bestWeights: portBestWeights,
          bestSharpe: evalRes.sharpe,
        },
      };
    }
  }, [
    activeType,
    tspPoints,
    tspDistMatrix,
    tspBestTour,
    vrpDepot,
    vrpCusts,
    vrpCapacity,
    vrpDistMatrix,
    vrpBestOrder,
    jspData,
    jspBestSeq,
    bppContainer,
    bppBoxes,
    bppBestOrder,
    portfolioAssets,
    portBestWeights,
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* 顶部问题类型切换与控制 */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto">
          {[
            { id: 'TSP', label: 'TSP 路径沙盒' },
            { id: 'VRP', label: 'VRP 车队沙盒' },
            { id: 'JSP', label: 'JSP 车间工序' },
            { id: 'BPP3D', label: '3D 装箱容器' },
            { id: 'PORTFOLIO', label: '资产配置沙盒' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveType(tab.id as ProblemType)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeType === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 顶部右侧：通用求解动画控制器与下载数据功能 */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* 下载数据到本地功能按钮 */}
          <button
            onClick={() => setIsExportModalOpen(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
            title="下载当前问题数据到本地 (JSON / CSV / TSPLIB / Solomon / Taillard / Python)"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>下载数据到本地</span>
          </button>

          <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              onClick={() => setIsSolving(!isSolving)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                isSolving
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {isSolving ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isSolving ? '暂停' : iteration === 0 ? '启动迭代求解动画' : '继续求解'}</span>
            </button>

            <button
              disabled={isSolving || iteration >= maxIters}
              onClick={stepSandbox}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold border border-slate-200 disabled:opacity-40 transition-colors cursor-pointer flex items-center gap-1"
            >
              <Zap className="w-3 h-3 text-blue-600" />
              <span>+1代</span>
            </button>

            <button
              onClick={handleResetSandbox}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              title="重置"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-[1px] bg-slate-200 mx-0.5"></div>

            {/* 倍速 */}
            <div className="flex items-center gap-1 text-xs">
              {[1, 2, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-1.5 py-0.5 rounded text-xs font-mono font-bold cursor-pointer ${
                    speed === s ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* TSP 模式 */}
      {activeType === 'TSP' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 左侧控制与收敛图 (4 栏) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-xs space-y-3.5">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Sliders className="w-4 h-4 text-blue-600" />
                TSP 点位拓扑与生成器
              </h3>

              <div className="space-y-1.5">
                <div className="text-xs text-slate-600 font-medium">快速随机节点布局：</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[15, 25, 34].map((num) => (
                    <button
                      key={num}
                      onClick={() => handleRandomizeTsp(num)}
                      className="px-2 py-1.5 rounded-lg text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium transition-colors cursor-pointer"
                    >
                      {num} 城市
                    </button>
                  ))}
                </div>
              </div>

              {/* 经典预设 */}
              <div className="space-y-1.5 pt-1">
                <div className="text-xs text-slate-600 font-medium">经典城市算例：</div>
                <div className="flex flex-wrap gap-1.5">
                  {TSP_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => {
                        setIsSolving(false);
                        setIteration(0);
                        setTspPoints(preset.points);
                        const initTour = Array.from({ length: preset.points.length }, (_, i) => i);
                        setTspTour(initTour);
                        setTspBestTour(initTour);
                        const dMat = buildDistanceMatrix(preset.points);
                        const fit = evaluateTspTour(initTour, dMat);
                        setTspHistory([{ iteration: 0, bestFitness: fit, avgFitness: fit, timestamp: Date.now() }]);
                      }}
                      className="px-2.5 py-1 rounded text-xs bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/60 cursor-pointer"
                    >
                      {preset.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* 实时状态指标 */}
              <div className="p-3 bg-slate-50 rounded-lg space-y-1.5 text-xs text-slate-600 border border-slate-100">
                <div className="flex justify-between">
                  <span>当前迭代代数：</span>
                  <strong className="text-slate-900 font-mono">{iteration} 代</strong>
                </div>
                <div className="flex justify-between">
                  <span>初始巡回距离：</span>
                  <strong className="text-slate-700 font-mono">{currentMetricData.init.toFixed(1)} km</strong>
                </div>
                <div className="flex justify-between">
                  <span>当前最佳距离：</span>
                  <strong className="text-blue-600 font-mono font-bold">{currentMetricData.best.toFixed(1)} km</strong>
                </div>
              </div>

              {/* TSP 专用数据导出入口 */}
              <button
                onClick={() => setIsExportModalOpen(true)}
                className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-blue-200"
              >
                <Download className="w-3.5 h-3.5" />
                <span>导出当前 TSP 城市坐标与距离数据</span>
              </button>
            </div>

            {/* 迭代收敛过程图 */}
            <div className="h-[230px]">
              <CaseConvergenceChart
                history={tspHistory}
                title="TSP 巡回总里程收敛过程"
                unit="km"
                color="#2563eb"
                targetDirection="min"
                currentBest={currentMetricData.best}
                initialBest={currentMetricData.init}
              />
            </div>
          </div>

          {/* 右侧互动画布 (8 栏) */}
          <div className="lg:col-span-8 min-h-[500px]">
            <TspCanvas
              points={tspPoints}
              bestTour={tspBestTour}
              onPointsChange={(pts) => {
                setTspPoints(pts);
                handleResetSandbox();
              }}
              isEditable={!isSolving}
              activeAlgorithm={isSolving ? `正在求解 (第 ${iteration} 代)` : '沙盒交互就绪'}
            />
          </div>
        </div>
      )}

      {/* VRP 模式 */}
      {activeType === 'VRP' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-xs space-y-3.5">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                车辆运力与场站配置
              </h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-slate-600 mb-1">
                    <span>单车最大载重容量 (Q):</span>
                    <strong className="font-mono text-blue-700">{vrpCapacity} 单位</strong>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    step={10}
                    value={vrpCapacity}
                    onChange={(e) => setVrpCapacity(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
                <div className="p-3 bg-slate-50 rounded-lg space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>当前所需车队数：</span>
                    <strong className="text-emerald-700 font-bold">
                      {evaluateVrp(vrpBestOrder, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix).vehiclesUsed} 辆
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>车队综合运输成本：</span>
                    <strong className="text-blue-700 font-mono font-bold">
                      {currentMetricData.best.toFixed(1)} 元
                    </strong>
                  </div>
                </div>

                <button
                  onClick={() => setIsExportModalOpen(true)}
                  className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-emerald-200"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>导出 VRP 配送中心与客户数据</span>
                </button>
              </div>
            </div>

            <div className="h-[230px]">
              <CaseConvergenceChart
                history={vrpHistory}
                title="VRP 综合成本收敛过程"
                unit="元"
                color="#059669"
                targetDirection="min"
                currentBest={currentMetricData.best}
                initialBest={currentMetricData.init}
              />
            </div>
          </div>

          <div className="lg:col-span-8 min-h-[500px]">
            <VrpCanvas
              depot={vrpDepot}
              customers={vrpCusts}
              routes={evaluateVrp(vrpBestOrder, vrpCusts, vrpDepot, vrpCapacity, vrpDistMatrix).routes}
              capacity={vrpCapacity}
              totalCost={currentMetricData.best}
            />
          </div>
        </div>
      )}

      {/* JSP 模式 */}
      {activeType === 'JSP' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 h-[250px]">
              <CaseConvergenceChart
                history={jspHistory}
                title="JSP Makespan 完工时间收敛过程"
                unit="小时"
                color="#7c3aed"
                targetDirection="min"
                currentBest={currentMetricData.best}
                initialBest={currentMetricData.init}
              />
            </div>
            <div className="lg:col-span-8 bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between flex-wrap gap-3">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800">车间排程工期实时监控</h4>
                <p className="text-xs text-slate-500">
                  当前最优排程完工期 (Makespan): <strong className="text-purple-700 font-mono">{currentMetricData.best} 小时</strong>（共 {jspData.jobs.length} 个工件，{jspData.machineCount} 台机床）
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 font-mono">迭代: {iteration} 代</span>
                <button
                  onClick={() => setIsExportModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-50 hover:bg-purple-100 text-purple-700 transition-colors flex items-center gap-1 cursor-pointer border border-purple-200"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>导出工序数据</span>
                </button>
              </div>
            </div>
          </div>

          <JspGantt
            jobs={jspData.jobs}
            schedule={evaluateJsp(jspBestSeq, jspData.jobs, jspData.machineCount).schedule}
            makespan={currentMetricData.best}
            machineCount={jspData.machineCount}
          />
        </div>
      )}

      {/* 3D 装箱模式 */}
      {activeType === 'BPP3D' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                集装箱容积与货物填充
              </h3>
              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <div>当前利用率：<strong className="font-mono text-emerald-700 font-bold">{currentMetricData.best.toFixed(1)}%</strong></div>
                <div className="text-[11px] text-emerald-600">已装载货物：{evaluate3dPacking(bppBestOrder, bppBoxes, bppContainer).placedBoxes.length} / {bppBoxes.length} 件</div>
              </div>

              <button
                onClick={() => setIsExportModalOpen(true)}
                className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-cyan-50 hover:bg-cyan-100 text-cyan-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-cyan-200"
              >
                <Download className="w-3.5 h-3.5" />
                <span>导出 3D 容器与货箱尺寸数据</span>
              </button>
            </div>

            <div className="h-[230px]">
              <CaseConvergenceChart
                history={bppHistory}
                title="3D 装箱利用率收敛过程"
                unit="%"
                color="#0891b2"
                targetDirection="max"
                currentBest={currentMetricData.best}
                initialBest={currentMetricData.init}
              />
            </div>
          </div>

          <div className="lg:col-span-8 min-h-[500px]">
            <Bpp3dCanvas
              container={bppContainer}
              boxes={evaluate3dPacking(bppBestOrder, bppBoxes, bppContainer).placedBoxes}
              fillRate={currentMetricData.best}
            />
          </div>
        </div>
      )}

      {/* 投资组合模式 */}
      {activeType === 'PORTFOLIO' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 transition-colors flex items-center gap-1.5 cursor-pointer border border-amber-200 shadow-2xs"
            >
              <Download className="w-3.5 h-3.5 text-amber-700" />
              <span>导出资产配置标的、收益率与权重数据</span>
            </button>
          </div>

          <div className="h-[240px] max-w-4xl mx-auto">
            <CaseConvergenceChart
              history={portHistory}
              title="量化投资夏普比率 (Sharpe Ratio) 进化收敛曲线"
              unit=""
              color="#d97706"
              targetDirection="max"
              currentBest={currentMetricData.best}
              initialBest={currentMetricData.init}
            />
          </div>

          <PortfolioCanvas
            assets={portfolioAssets}
            expectedReturn={evaluatePortfolio(portBestWeights, portfolioAssets).expectedReturn}
            volatility={evaluatePortfolio(portBestWeights, portfolioAssets).volatility}
            sharpe={currentMetricData.best}
          />
        </div>
      )}

      {/* 数据导出与下载到本地模态窗 */}
      <DataExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        payload={currentExportPayload}
      />
    </div>
  );
};

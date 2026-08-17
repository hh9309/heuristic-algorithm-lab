import React, { useState, useEffect, useRef } from 'react';
import { AlgorithmHyperParams, ArenaAlgorithmState, Point2D } from '../../types';
import { TSP_PRESETS } from '../../data/modelsAndPresets';
import { buildDistanceMatrix, evaluateTspTour } from '../../core/evaluators';
import { initGA, stepGA, initSA, stepSA, initACO, stepACO, initPSO, stepPSO, initTS, stepTS, GAState, SAState, ACOState, PSOState, TSState } from '../../core/algorithms';
import { TspCanvas } from '../visualizers/TspCanvas';
import { ConvergenceChart } from '../visualizers/ConvergenceChart';
import { Play, Pause, RotateCcw, FastForward, Sliders, Trophy, Zap, Activity } from 'lucide-react';
import confetti from 'canvas-confetti';

export const ArenaView: React.FC = () => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('china34');
  const points = TSP_PRESETS.find((p) => p.id === selectedPresetId)?.points || TSP_PRESETS[0].points;
  const distMatrix = buildDistanceMatrix(points);

  const evaluate = (sol: number[]) => evaluateTspTour(sol, distMatrix);

  // 默认超参数
  const [params, setParams] = useState<AlgorithmHyperParams>({
    gaPopulationSize: 50,
    gaCrossoverRate: 0.85,
    gaMutationRate: 0.08,
    gaElitismCount: 2,
    gaTournamentSize: 3,

    saInitialTemp: 1000,
    saCoolingRate: 0.985,
    saMinTemp: 0.05,
    saEpochIters: 10,

    acoAntCount: 20,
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
  });

  // 算法竞技状态
  const [arenaAlgorithms, setArenaAlgorithms] = useState<ArenaAlgorithmState[]>([
    {
      type: 'GA',
      name: '遗传算法 (GA)',
      color: '#3b82f6',
      isActive: true,
      iteration: 0,
      bestFitness: Infinity,
      avgFitness: Infinity,
      bestSolution: [],
      currentSolution: [],
      history: [],
      convergenceIteration: 0,
      computeTimeMs: 0,
      stagnationIters: 0,
      status: 'ready',
    },
    {
      type: 'SA',
      name: '模拟退火 (SA)',
      color: '#f59e0b',
      isActive: true,
      iteration: 0,
      bestFitness: Infinity,
      avgFitness: Infinity,
      bestSolution: [],
      currentSolution: [],
      history: [],
      convergenceIteration: 0,
      computeTimeMs: 0,
      stagnationIters: 0,
      status: 'ready',
    },
    {
      type: 'ACO',
      name: '蚁群优化 (ACO)',
      color: '#10b981',
      isActive: true,
      iteration: 0,
      bestFitness: Infinity,
      avgFitness: Infinity,
      bestSolution: [],
      currentSolution: [],
      history: [],
      convergenceIteration: 0,
      computeTimeMs: 0,
      stagnationIters: 0,
      status: 'ready',
    },
    {
      type: 'PSO',
      name: '粒子群优化 (PSO)',
      color: '#8b5cf6',
      isActive: true,
      iteration: 0,
      bestFitness: Infinity,
      avgFitness: Infinity,
      bestSolution: [],
      currentSolution: [],
      history: [],
      convergenceIteration: 0,
      computeTimeMs: 0,
      stagnationIters: 0,
      status: 'ready',
    },
    {
      type: 'TS',
      name: '禁忌搜索 (TS)',
      color: '#ec4899',
      isActive: true,
      iteration: 0,
      bestFitness: Infinity,
      avgFitness: Infinity,
      bestSolution: [],
      currentSolution: [],
      history: [],
      convergenceIteration: 0,
      computeTimeMs: 0,
      stagnationIters: 0,
      status: 'ready',
    },
  ]);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [maxIterations, setMaxIterations] = useState<number>(150);
  const [selectedInspectAlg, setSelectedInspectAlg] = useState<string>('GA');

  // 各算法内部状态 ref
  const gaStateRef = useRef<GAState | null>(null);
  const saStateRef = useRef<SAState | null>(null);
  const acoStateRef = useRef<ACOState | null>(null);
  const psoStateRef = useRef<PSOState | null>(null);
  const tsStateRef = useRef<TSState | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  // 初始化所有算法状态
  const initAllAlgorithms = () => {
    const n = points.length;
    gaStateRef.current = initGA(n, params.gaPopulationSize, evaluate);
    saStateRef.current = initSA(n, params.saInitialTemp, evaluate);
    acoStateRef.current = initACO(n, distMatrix, evaluate);
    psoStateRef.current = initPSO(n, params.psoSwarmSize, evaluate);
    tsStateRef.current = initTS(n, evaluate);

    setArenaAlgorithms((prev) =>
      prev.map((alg) => {
        let initFit = Infinity;
        let initSol: number[] = [];

        if (alg.type === 'GA' && gaStateRef.current) {
          initFit = gaStateRef.current.bestFitness;
          initSol = gaStateRef.current.bestSolution;
        } else if (alg.type === 'SA' && saStateRef.current) {
          initFit = saStateRef.current.bestFitness;
          initSol = saStateRef.current.bestSolution;
        } else if (alg.type === 'ACO' && acoStateRef.current) {
          initFit = acoStateRef.current.bestFitness;
          initSol = acoStateRef.current.bestSolution;
        } else if (alg.type === 'PSO' && psoStateRef.current) {
          initFit = psoStateRef.current.bestFitness;
          initSol = psoStateRef.current.gBest;
        } else if (alg.type === 'TS' && tsStateRef.current) {
          initFit = tsStateRef.current.bestFitness;
          initSol = tsStateRef.current.bestSolution;
        }

        return {
          ...alg,
          iteration: 0,
          bestFitness: initFit,
          avgFitness: initFit,
          bestSolution: initSol,
          currentSolution: initSol,
          history: [{ iteration: 0, bestFitness: initFit, avgFitness: initFit, timestamp: Date.now() }],
          computeTimeMs: 0,
          stagnationIters: 0,
          status: 'ready',
        };
      })
    );
  };

  useEffect(() => {
    initAllAlgorithms();
  }, [selectedPresetId]);

  // 单步执行所有激活算法
  const stepAll = () => {
    const t0 = performance.now();

    setArenaAlgorithms((prev) => {
      let allFinished = true;

      const nextAlgs = prev.map((alg) => {
        if (!alg.isActive || alg.status === 'converged' || alg.iteration >= maxIterations) {
          return alg;
        }

        allFinished = false;
        const currentIter = alg.iteration + 1;
        let bestFit = alg.bestFitness;
        let avgFit = alg.avgFitness;
        let bestSol = alg.bestSolution;
        let currSol = alg.currentSolution;

        if (alg.type === 'GA' && gaStateRef.current) {
          const res = stepGA(gaStateRef.current, params, evaluate);
          gaStateRef.current = res.newState;
          bestFit = res.newState.bestFitness;
          avgFit = res.metric.avgFitness;
          bestSol = res.newState.bestSolution;
          currSol = res.newState.population[0];
        } else if (alg.type === 'SA' && saStateRef.current) {
          const res = stepSA(saStateRef.current, params, evaluate);
          saStateRef.current = res.newState;
          bestFit = res.newState.bestFitness;
          avgFit = res.metric.avgFitness;
          bestSol = res.newState.bestSolution;
          currSol = res.newState.currentSolution;
        } else if (alg.type === 'ACO' && acoStateRef.current) {
          const res = stepACO(acoStateRef.current, distMatrix, params, evaluate);
          acoStateRef.current = res.newState;
          bestFit = res.newState.bestFitness;
          avgFit = res.metric.avgFitness;
          bestSol = res.newState.bestSolution;
          currSol = res.newState.bestSolution;
        } else if (alg.type === 'PSO' && psoStateRef.current) {
          const res = stepPSO(psoStateRef.current, params, evaluate);
          psoStateRef.current = res.newState;
          bestFit = res.newState.gBestFit;
          avgFit = res.metric.avgFitness;
          bestSol = res.newState.gBest;
          currSol = res.newState.particles[0];
        } else if (alg.type === 'TS' && tsStateRef.current) {
          const res = stepTS(tsStateRef.current, params, evaluate);
          tsStateRef.current = res.newState;
          bestFit = res.newState.bestFitness;
          avgFit = res.metric.avgFitness;
          bestSol = res.newState.bestSolution;
          currSol = res.newState.currentSolution;
        }

        const stagnation = bestFit === alg.bestFitness ? alg.stagnationIters + 1 : 0;
        const newHistory = [
          ...alg.history,
          {
            iteration: currentIter,
            bestFitness: bestFit,
            avgFitness: avgFit,
            timestamp: Date.now(),
          },
        ];

        return {
          ...alg,
          iteration: currentIter,
          bestFitness: bestFit,
          avgFitness: avgFit,
          bestSolution: bestSol,
          currentSolution: currSol,
          history: newHistory,
          computeTimeMs: alg.computeTimeMs + (performance.now() - t0),
          stagnationIters: stagnation,
          status: currentIter >= maxIterations ? ('converged' as const) : ('running' as const),
        };
      });

      if (allFinished && isRunning) {
        setIsRunning(false);
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      }

      return nextAlgs;
    });
  };

  // 动画竞技主循环
  useEffect(() => {
    if (!isRunning) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const stepsPerFrame = speedMultiplier === 4 ? 3 : 1;
    const intervalMs = speedMultiplier === 0.5 ? 120 : speedMultiplier === 1 ? 60 : speedMultiplier === 2 ? 30 : 10;

    const timer = setInterval(() => {
      for (let i = 0; i < stepsPerFrame; i++) {
        stepAll();
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isRunning, speedMultiplier, maxIterations, params]);

  // 获取当前查看算法的路径
  const inspectedAlg = arenaAlgorithms.find((a) => a.type === selectedInspectAlg) || arenaAlgorithms[0];

  // 计分板排序 (按最优适应度从低到高)
  const rankedAlgs = [...arenaAlgorithms].sort((a, b) => a.bestFitness - b.bestFitness);

  const currentLeader = rankedAlgs[0];
  const maxBest = Math.max(...arenaAlgorithms.map(a => a.bestFitness < Infinity ? a.bestFitness : 0));
  const minBest = Math.min(...arenaAlgorithms.map(a => a.bestFitness < Infinity ? a.bestFitness : 999999));

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* 顶部三列专业运筹指标监控面板 (Professional Telemetry Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden shadow-xs">
        <div className="bg-white p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">当前问题模型</span>
            <span className="text-[10px] px-1.5 py-0.5 border border-slate-300 rounded font-mono font-medium text-slate-600">NP-Hard</span>
          </div>
          <div className="my-1.5">
            <span className="text-sm font-bold text-slate-900">TSP 城市巡回路径规划</span>
            <span className="text-xs text-slate-400 ml-1.5 font-mono">({points.length} 节点)</span>
          </div>
          <div className="space-y-0.5 font-mono text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded border border-slate-100">
            <div>min Z = ∑∑ d_ij · x_ij</div>
            <div className="text-[10px] text-slate-400">s.t. ∑ x_ij = 1, MTZ/DFJ 消除子回路</div>
          </div>
        </div>

        <div className="bg-white p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">解空间拓扑特征</span>
            <span className="text-[10px] px-1.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200/60 rounded font-mono font-medium">离散多峰 / 高度非凸</span>
          </div>
          <div className="my-1.5">
            <span className="text-sm font-bold text-slate-900">置换群状态空间</span>
            <span className="text-xs text-slate-500 ml-1.5 font-mono">|S| = (n-1)! / 2</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
              <span>空间复杂度规模:</span>
              <strong className="text-blue-700">≈ 10^{Math.round(points.length * 1.25)}</strong>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, (Math.max(...arenaAlgorithms.map(a => a.iteration)) / maxIterations) * 100)}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">并行竞技领跑状态</span>
            <span className="text-[10px] px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded font-mono font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              {isRunning ? '竞技进行中' : '引擎待命'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 my-1 font-mono text-[11px]">
            {arenaAlgorithms.map(alg => {
              const bestVal = alg.bestFitness < Infinity ? alg.bestFitness.toFixed(1) : '--';
              return (
                <div key={alg.type} className="flex items-center justify-between bg-slate-50 px-2 py-1 rounded border border-slate-100">
                  <span className="text-slate-500 font-medium">{alg.type}:</span>
                  <span className="font-bold" style={{ color: alg.color }}>{bestVal}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 控制栏与算例选择 */}
      <div className="bg-white rounded-lg p-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* 左侧播放控制 */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`px-4 py-2 rounded-md text-xs font-semibold text-white shadow-xs flex items-center gap-2 transition-all cursor-pointer ${
              isRunning ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-900 hover:bg-blue-600'
            }`}
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isRunning ? '暂停对决' : '启动同场竞技'}</span>
          </button>

          <button
            onClick={() => {
              setIsRunning(false);
              initAllAlgorithms();
            }}
            className="px-3 py-2 rounded-md text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium flex items-center gap-1.5 transition-colors border border-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重置对决
          </button>

          {/* 演播倍速 */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md border border-slate-200">
            {[0.5, 1, 2, 4].map((spd) => (
              <button
                key={spd}
                onClick={() => setSpeedMultiplier(spd)}
                className={`px-2 py-1 rounded text-[11px] font-mono font-medium transition-all cursor-pointer ${
                  speedMultiplier === spd ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* 预设实例选择 */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">基准测试算例：</span>
          <select
            value={selectedPresetId}
            onChange={(e) => setSelectedPresetId(e.target.value)}
            className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {TSP_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 实时天梯计分榜 (Leaderboard Scoreboard) */}
      <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            五大算法同屏对决天梯排位 (Arena Scoreboard)
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            代数进度: {Math.max(...arenaAlgorithms.map((a) => a.iteration))} / {maxIterations}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {rankedAlgs.map((alg, rank) => {
            const isWinner = rank === 0 && alg.bestFitness < Infinity;
            return (
              <div
                key={alg.type}
                onClick={() => setSelectedInspectAlg(alg.type)}
                className={`p-3.5 rounded-lg border transition-all cursor-pointer relative overflow-hidden ${
                  selectedInspectAlg === alg.type
                    ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-500 shadow-2xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                {isWinner && (
                  <span className="absolute top-0 right-0 px-2 py-0.5 bg-amber-500 text-white text-[9px] font-bold rounded-bl-md shadow-2xs">
                    领跑 🥇
                  </span>
                )}
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: alg.color }}></span>
                  <span className="text-xs font-bold text-slate-900 truncate">{alg.name}</span>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="text-slate-500 flex justify-between">
                    <span>最优适应度:</span>
                    <strong className="text-slate-900 font-mono">{alg.bestFitness < Infinity ? alg.bestFitness.toFixed(1) : '--'}</strong>
                  </div>
                  <div className="text-slate-500 flex justify-between">
                    <span>耗时:</span>
                    <span className="font-mono text-slate-700">{alg.computeTimeMs.toFixed(0)} ms</span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex justify-between">
                    <span>停滞:</span>
                    <span className="font-mono">{alg.stagnationIters} 代</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 主对决视图与多算法收敛曲线网格 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左侧 2/3：当前选中算法的解空间拓扑 */}
        <div className="lg:col-span-2 min-h-[460px]">
          <TspCanvas
            points={points}
            bestTour={inspectedAlg.bestSolution}
            currentTour={inspectedAlg.currentSolution}
            pheromone={inspectedAlg.type === 'ACO' && acoStateRef.current ? acoStateRef.current.pheromone : undefined}
            activeAlgorithm={inspectedAlg.name}
            isEditable={false}
          />
        </div>

        {/* 右侧 1/3：多算法收敛曲线同屏对比 */}
        <div className="lg:col-span-1 min-h-[460px] flex flex-col gap-4">
          <div className="flex-1">
            <ConvergenceChart arenaAlgorithms={arenaAlgorithms} isArenaMode={true} />
          </div>

          {/* 实时超参数微调卡片 */}
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-blue-600" />
              当前算法竞技参数微调
            </h4>

            {inspectedAlg.type === 'GA' && (
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>交叉率 (Crossover Pc):</span>
                    <strong className="font-mono">{params.gaCrossoverRate}</strong>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={0.99}
                    step={0.05}
                    value={params.gaCrossoverRate}
                    onChange={(e) => setParams({ ...params, gaCrossoverRate: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>变异率 (Mutation Pm):</span>
                    <strong className="font-mono">{params.gaMutationRate}</strong>
                  </div>
                  <input
                    type="range"
                    min={0.01}
                    max={0.3}
                    step={0.01}
                    value={params.gaMutationRate}
                    onChange={(e) => setParams({ ...params, gaMutationRate: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            )}

            {inspectedAlg.type === 'SA' && (
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>降温系数 (Cooling Alpha):</span>
                    <strong className="font-mono">{params.saCoolingRate}</strong>
                  </div>
                  <input
                    type="range"
                    min={0.9}
                    max={0.999}
                    step={0.005}
                    value={params.saCoolingRate}
                    onChange={(e) => setParams({ ...params, saCoolingRate: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            )}

            {inspectedAlg.type === 'ACO' && (
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>信息素挥发 (Rho ρ):</span>
                    <strong className="font-mono">{params.acoRho}</strong>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.6}
                    step={0.05}
                    value={params.acoRho}
                    onChange={(e) => setParams({ ...params, acoRho: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            )}

            {inspectedAlg.type === 'PSO' && (
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>惯性权重 (Inertia w):</span>
                    <strong className="font-mono">{params.psoInertiaWeight}</strong>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={0.95}
                    step={0.05}
                    value={params.psoInertiaWeight}
                    onChange={(e) => setParams({ ...params, psoInertiaWeight: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            )}

            {inspectedAlg.type === 'TS' && (
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>禁忌长度 (Tabu Tenure):</span>
                    <strong className="font-mono">{params.tsTabuTenure}</strong>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={30}
                    step={1}
                    value={params.tsTabuTenure}
                    onChange={(e) => setParams({ ...params, tsTabuTenure: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

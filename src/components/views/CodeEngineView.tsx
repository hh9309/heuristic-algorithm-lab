import React, { useState, useEffect, useRef } from 'react';
import { AlgorithmType, Point2D, AlgorithmHyperParams, IterationMetric } from '../../types';
import { CODE_TEMPLATES } from '../../data/codeTemplates';
import { TSP_PRESETS } from '../../data/modelsAndPresets';
import {
  initGA, stepGA,
  initSA, stepSA,
  initACO, stepACO,
  initPSO, stepPSO,
  initTS, stepTS,
  DEFAULT_HYPERPARAMS
} from '../../core/algorithms';
import { buildDistanceMatrix, evaluateTspTour } from '../../core/evaluators';
import {
  Code2, Copy, Check, Download, FileCode, Play, Square, RotateCcw,
  Terminal, LineChart, MapPin, Gauge, Sliders, Trash2, ArrowDown, Sparkles
} from 'lucide-react';

export const CodeEngineView: React.FC = () => {
  const [activeAlg, setActiveAlg] = useState<AlgorithmType>('GA');
  const [codeType, setCodeType] = useState<'python' | 'deap'>('python');
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedLogs, setCopiedLogs] = useState<boolean>(false);

  // 算例与参数配置
  const [selectedPresetId, setSelectedPresetId] = useState<string>('oliver30');
  const [maxGenerations, setMaxGenerations] = useState<number>(100);
  const [popSize, setPopSize] = useState<number>(50);
  const [execMode, setExecMode] = useState<'fast' | 'animated'>('animated');
  const [activeTab, setActiveTab] = useState<'code' | 'terminal' | 'chart' | 'route'>('terminal');
  const [embedCustomDataset, setEmbedCustomDataset] = useState<boolean>(true);

  // 执行引擎状态
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [currentGen, setCurrentGen] = useState<number>(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [metricsHistory, setMetricsHistory] = useState<IterationMetric[]>([]);
  const [bestSolution, setBestSolution] = useState<number[]>([]);
  const [bestFitness, setBestFitness] = useState<number>(Infinity);
  const [initialFitness, setInitialFitness] = useState<number>(0);
  const [execTimeMs, setExecTimeMs] = useState<number>(0);
  const [convergedGen, setConvergedGen] = useState<number>(0);

  // 内部动画与状态 Ref
  const animRef = useRef<number | null>(null);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isRunningRef = useRef<boolean>(false);
  isRunningRef.current = isRunning;

  // 当前问题点位与距离矩阵
  const currentPreset = TSP_PRESETS.find((p) => p.id === selectedPresetId) || TSP_PRESETS[0];
  const points = currentPreset.points;
  const distMatrix = buildDistanceMatrix(points);
  const evaluate = (sol: number[]) => evaluateTspTour(sol, distMatrix);

  const currentTemplate = CODE_TEMPLATES[activeAlg];
  const rawCode = codeType === 'python' ? currentTemplate.pythonCode : currentTemplate.deapCode;
  
  // 动态根据所选算例生成完整可运行脚本
  const displayCode = embedCustomDataset
    ? rawCode.replace(
        /CITIES = \[[\s\S]*?\]/,
        `# [算例数据] ${currentPreset.name} (${points.length} 城市节点)\nCITIES = ` +
          JSON.stringify(
            points.map((p) => ({ id: p.id, name: p.name || `C${p.id}`, x: Math.round(p.x), y: Math.round(p.y) })),
            null,
            4
          )
      )
    : rawCode;

  // 复制代码
  const handleCopy = () => {
    navigator.clipboard.writeText(displayCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 复制终端输出
  const handleCopyLogs = () => {
    navigator.clipboard.writeText(logs.join('\n'));
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 2000);
  };

  // 下载脚本
  const handleDownload = () => {
    const blob = new Blob([displayCode], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeAlg.toLowerCase()}_${codeType}_${selectedPresetId}_solver.py`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 清屏
  const handleClearLogs = () => {
    setLogs([
      `[SYS] Python 3.10.12 (NumPy 1.24.3 / DEAP 1.4.1 runtime initialized)`,
      `[SYS] Workspace: /optimization_lab/solvers/${activeAlg.toLowerCase()}_engine.py`,
      `[SYS] Ready. Click "运行代码 (Run Script)" to execute in-browser solver.`,
    ]);
  };

  // 初始化终端初始提示
  useEffect(() => {
    handleClearLogs();
  }, [activeAlg]);

  // 自动滚动终端
  useEffect(() => {
    if (activeTab === 'terminal' && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, activeTab]);

  // 核心执行逻辑 (支持快照与动画流式输出)
  const handleRunCode = () => {
    if (isRunning) return;

    setIsRunning(true);
    setActiveTab('terminal');

    const startTime = performance.now();
    const params: AlgorithmHyperParams = {
      ...DEFAULT_HYPERPARAMS,
      gaPopulationSize: popSize,
      acoAntCount: popSize,
      psoSwarmSize: popSize,
    };

    const initialLog = [
      `================================================================`,
      `[START] Executing ${currentTemplate.title}`,
      `[CONFIG] Problem: TSP (${currentPreset.name}, ${points.length} nodes) | Max Iters: ${maxGenerations} | Pop/Scale: ${popSize}`,
      `[CONFIG] Execution Mode: ${execMode === 'fast' ? 'Vectorized Fast Compile' : 'Streaming Animation Output'}`,
      `[RUNTIME] Initializing heuristic search space exploration...`,
    ];
    setLogs((prev) => [...prev, ...initialLog]);

    // 初始化算法内部状态
    const n = points.length;
    let algState: any;
    if (activeAlg === 'GA') algState = initGA(n, popSize, evaluate);
    else if (activeAlg === 'SA') algState = initSA(n, params.saInitialTemp, evaluate);
    else if (activeAlg === 'ACO') algState = initACO(n, distMatrix, evaluate);
    else if (activeAlg === 'PSO') algState = initPSO(n, popSize, evaluate);
    else if (activeAlg === 'TS') algState = initTS(n, evaluate);

    const initFit = algState.bestFitness || algState.currentFitness || 99999;
    setInitialFitness(initFit);
    setBestFitness(initFit);
    setBestSolution([...(algState.bestSolution || algState.currentSolution || [])]);

    const localHistory: IterationMetric[] = [];
    let curBest = initFit;
    let convGen = 0;

    if (execMode === 'fast') {
      // 极速模式：一次性执行完成
      for (let gen = 1; gen <= maxGenerations; gen++) {
        let stepRes: { newState: any; metric: IterationMetric };
        if (activeAlg === 'GA') stepRes = stepGA(algState, params, evaluate);
        else if (activeAlg === 'SA') stepRes = stepSA(algState, params, evaluate);
        else if (activeAlg === 'ACO') stepRes = stepACO(algState, distMatrix, params, evaluate);
        else if (activeAlg === 'PSO') stepRes = stepPSO(algState, params, evaluate);
        else stepRes = stepTS(algState, params, evaluate);

        algState = stepRes.newState;
        stepRes.metric.iteration = gen;
        localHistory.push(stepRes.metric);

        if (stepRes.metric.bestFitness < curBest) {
          curBest = stepRes.metric.bestFitness;
          convGen = gen;
        }
      }

      const totalTime = performance.now() - startTime;
      setExecTimeMs(totalTime);
      setMetricsHistory(localHistory);
      setCurrentGen(maxGenerations);
      setConvergedGen(convGen);
      setBestFitness(algState.bestFitness || curBest);
      setBestSolution([...(algState.bestSolution || [])]);

      // 生成紧凑终端日志摘要
      const sampleLogs: string[] = [];
      const stepInterval = Math.max(1, Math.floor(maxGenerations / 10));
      localHistory.forEach((m, idx) => {
        if ((idx + 1) % stepInterval === 0 || idx === maxGenerations - 1) {
          sampleLogs.push(
            `[GEN ${(idx + 1).toString().padStart(3, '0')}] Best: ${m.bestFitness.toFixed(2)} | Avg: ${m.avgFitness.toFixed(2)} | Div: ${(m.diversity * 100).toFixed(1)}% | Exp: ${(m.explorationRatio * 100).toFixed(0)}%`
          );
        }
      });

      const improvement = ((initFit - curBest) / initFit) * 100;
      const endLog = [
        ...sampleLogs,
        `================================================================`,
        `[SUCCESS] Solver execution completed in ${totalTime.toFixed(1)} ms`,
        `[METRICS] Initial Obj: ${initFit.toFixed(2)} -> Best Obj: ${curBest.toFixed(2)} (-${improvement.toFixed(1)}%)`,
        `[METRICS] Converged near Gen ${convGen || maxGenerations} | Final Diversity: ${(localHistory[localHistory.length - 1]?.diversity * 100).toFixed(1)}%`,
        `[SOLUTION] Permutation Vector (${algState.bestSolution?.length || n} elements):`,
        `  ${JSON.stringify((algState.bestSolution || []).slice(0, 15))}...`,
        `================================================================`,
      ];
      setLogs((prev) => [...prev, ...endLog]);
      setIsRunning(false);
    } else {
      // 流式动画模式：逐帧执行
      let gen = 1;
      const stepIntervalMs = 25;

      const runStep = () => {
        if (!isRunningRef.current || gen > maxGenerations) {
          const totalTime = performance.now() - startTime;
          setExecTimeMs(totalTime);
          setIsRunning(false);
          const improvement = ((initFit - curBest) / initFit) * 100;
          setLogs((prev) => [
            ...prev,
            `================================================================`,
            `[SUCCESS] Dynamic solver finished in ${totalTime.toFixed(1)} ms`,
            `[SUMMARY] Optimal Tour Found: ${curBest.toFixed(2)} (-${improvement.toFixed(1)}% gain)`,
            `[SOLUTION] Tour: ${JSON.stringify((algState.bestSolution || []).slice(0, 16))}...`,
            `================================================================`,
          ]);
          return;
        }

        let stepRes: { newState: any; metric: IterationMetric };
        if (activeAlg === 'GA') stepRes = stepGA(algState, params, evaluate);
        else if (activeAlg === 'SA') stepRes = stepSA(algState, params, evaluate);
        else if (activeAlg === 'ACO') stepRes = stepACO(algState, distMatrix, params, evaluate);
        else if (activeAlg === 'PSO') stepRes = stepPSO(algState, params, evaluate);
        else stepRes = stepTS(algState, params, evaluate);

        algState = stepRes.newState;
        stepRes.metric.iteration = gen;
        localHistory.push(stepRes.metric);

        if (stepRes.metric.bestFitness < curBest) {
          curBest = stepRes.metric.bestFitness;
          convGen = gen;
        }

        setCurrentGen(gen);
        setBestFitness(curBest);
        setBestSolution([...(algState.bestSolution || [])]);
        setMetricsHistory([...localHistory]);
        setConvergedGen(convGen);

        if (gen % 5 === 0 || gen === 1 || gen === maxGenerations) {
          setLogs((prev) => [
            ...prev,
            `[GEN ${gen.toString().padStart(3, '0')}] Best: ${stepRes.metric.bestFitness.toFixed(2)} | Avg: ${stepRes.metric.avgFitness.toFixed(2)} | Div: ${(stepRes.metric.diversity * 100).toFixed(1)}%`,
          ]);
        }

        gen++;
        setTimeout(runStep, stepIntervalMs);
      };

      runStep();
    }
  };

  const handleStopCode = () => {
    setIsRunning(false);
    setLogs((prev) => [
      ...prev,
      `[STOP] Solver process interrupted by user at Gen ${currentGen}.`,
    ]);
  };

  // 绘制最终最优路径拓扑图
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || points.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // 背景方格
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 25) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 25) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 缩放适配坐标
    const minX = Math.min(...points.map((p) => p.x));
    const maxX = Math.max(...points.map((p) => p.x));
    const minY = Math.min(...points.map((p) => p.y));
    const maxY = Math.max(...points.map((p) => p.y));

    const padding = 35;
    const scaleX = (width - padding * 2) / Math.max(10, maxX - minX);
    const scaleY = (height - padding * 2) / Math.max(10, maxY - minY);
    const scale = Math.min(scaleX, scaleY);

    const project = (p: Point2D) => ({
      x: padding + (p.x - minX) * scale,
      y: padding + (p.y - minY) * scale,
    });

    // 绘制连线
    if (bestSolution && bestSolution.length === points.length) {
      ctx.beginPath();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < bestSolution.length; i++) {
        const p1 = project(points[bestSolution[i]]);
        const p2 = project(points[bestSolution[(i + 1) % bestSolution.length]]);
        if (i === 0) ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.closePath();
      ctx.stroke();

      // 发光外晕
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.2)';
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // 绘制节点
    points.forEach((p, idx) => {
      const proj = project(p);
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, idx === 0 ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = idx === 0 ? '#10b981' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = idx === 0 ? '#059669' : '#3b82f6';
      ctx.stroke();
    });
  }, [bestSolution, points, activeTab]);

  const algTabs: { id: AlgorithmType; label: string }[] = [
    { id: 'GA', label: '遗传算法 (GA)' },
    { id: 'SA', label: '模拟退火 (SA)' },
    { id: 'ACO', label: '蚁群优化 (ACO)' },
    { id: 'PSO', label: '粒子群优化 (PSO)' },
    { id: 'TS', label: '禁忌搜索 (TS)' },
  ];

  // 计算收敛曲线坐标
  const renderConvergenceSvg = () => {
    if (metricsHistory.length < 2) {
      return (
        <div className="flex flex-col items-center justify-center h-64 text-slate-400 text-xs">
          <LineChart className="w-8 h-8 mb-2 opacity-40" />
          <span>点击上方「运行代码」生成收敛演化曲线</span>
        </div>
      );
    }

    const svgW = 580;
    const svgH = 220;
    const padL = 50;
    const padR = 20;
    const padT = 20;
    const padB = 30;

    const allBest = metricsHistory.map((m) => m.bestFitness);
    const allAvg = metricsHistory.map((m) => m.avgFitness);
    const minVal = Math.min(...allBest) * 0.95;
    const maxVal = Math.max(...allAvg) * 1.05;

    const getX = (idx: number) => padL + (idx / (metricsHistory.length - 1)) * (svgW - padL - padR);
    const getY = (val: number) => svgH - padB - ((val - minVal) / Math.max(1, maxVal - minVal)) * (svgH - padT - padB);

    const bestPath = metricsHistory.reduce((acc, m, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(m.bestFitness)}`, '');
    const avgPath = metricsHistory.reduce((acc, m, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(m.avgFitness)}`, '');

    return (
      <div className="w-full space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-600 px-1">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-0.5 bg-blue-600 inline-block"></span>
              全局最优适应度 (Best Fitness)
            </span>
            <span className="flex items-center gap-1.5 text-slate-500 font-medium">
              <span className="w-2.5 h-0.5 bg-emerald-500 inline-block"></span>
              种群平均适应度 (Avg Fitness)
            </span>
          </div>
          <span className="font-mono text-[11px]">
            最优: <strong className="text-blue-700">{bestFitness.toFixed(2)}</strong>
          </span>
        </div>

        <div className="bg-slate-900 rounded-lg p-3 overflow-hidden">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-56">
            {/* 网格线 */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padT + ratio * (svgH - padT - padB);
              const val = maxVal - ratio * (maxVal - minVal);
              return (
                <g key={ratio}>
                  <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#334155" strokeDasharray="3,3" strokeWidth="0.8" />
                  <text x={padL - 6} y={y + 3} fill="#64748b" fontSize="9" textAnchor="end" fontFamily="monospace">
                    {val.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* X 轴 */}
            <line x1={padL} y1={svgH - padB} x2={svgW - padR} y2={svgH - padB} stroke="#475569" strokeWidth="1" />
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const x = padL + ratio * (svgW - padL - padR);
              const genNum = Math.round(ratio * (metricsHistory.length - 1) + 1);
              return (
                <text key={ratio} x={x} y={svgH - padB + 14} fill="#64748b" fontSize="9" textAnchor="middle" fontFamily="monospace">
                  G{genNum}
                </text>
              );
            })}

            {/* 曲线 */}
            <path d={avgPath} fill="none" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4,2" opacity="0.8" />
            <path d={bestPath} fill="none" stroke="#38bdf8" strokeWidth="2.5" />

            {/* 最优极值点标记 */}
            {metricsHistory.length > 0 && (
              <circle
                cx={getX(metricsHistory.length - 1)}
                cy={getY(bestFitness)}
                r="4"
                fill="#f59e0b"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            )}
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* 顶部算法选择与框架切换 */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {algTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveAlg(tab.id);
                setIsRunning(false);
              }}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeAlg === tab.id
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 框架切换 */}
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs">
          <button
            onClick={() => setCodeType('python')}
            className={`px-3 py-1 rounded text-xs font-medium transition-all cursor-pointer ${
              codeType === 'python' ? 'bg-white text-blue-700 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            NumPy 向量化加速原生实现
          </button>
          <button
            onClick={() => setCodeType('deap')}
            className={`px-3 py-1 rounded text-xs font-medium transition-all cursor-pointer ${
              codeType === 'deap' ? 'bg-white text-blue-700 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            DEAP 进化计算框架工程实现
          </button>
        </div>
      </div>

      {/* 交互式代码执行控制条 (Execution Control Toolbar) */}
      <div className="bg-white rounded-lg p-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* 左侧运行控制按钮 */}
        <div className="flex items-center gap-2">
          {!isRunning ? (
            <button
              onClick={handleRunCode}
              className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>运行代码 (Run Script)</span>
            </button>
          ) : (
            <button
              onClick={handleStopCode}
              className="px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>终止运行 (Stop)</span>
            </button>
          )}

          {/* 模式选择 */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs">
            <button
              onClick={() => setExecMode('animated')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all cursor-pointer ${
                execMode === 'animated' ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'text-slate-600'
              }`}
            >
              🎬 动态演化输出
            </button>
            <button
              onClick={() => setExecMode('fast')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all cursor-pointer ${
                execMode === 'fast' ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'text-slate-600'
              }`}
            >
              ⚡ 极速全量求解
            </button>
          </div>
        </div>

        {/* 右侧参数与算例配置 */}
        <div className="flex items-center gap-3 text-xs flex-wrap">
          {/* 算例选择 */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">算例:</span>
            <select
              value={selectedPresetId}
              onChange={(e) => setSelectedPresetId(e.target.value)}
              className="px-2 py-1 bg-white border border-slate-300 rounded text-slate-800 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {TSP_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.points.length} 城市)
                </option>
              ))}
            </select>
          </div>

          {/* 迭代代数 */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">迭代代数:</span>
            <select
              value={maxGenerations}
              onChange={(e) => setMaxGenerations(Number(e.target.value))}
              className="px-2 py-1 bg-white border border-slate-300 rounded text-slate-800 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {[50, 100, 200, 300].map((g) => (
                <option key={g} value={g}>
                  {g} 代
                </option>
              ))}
            </select>
          </div>

          {/* 种群规模 */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">规模:</span>
            <select
              value={popSize}
              onChange={(e) => setPopSize(Number(e.target.value))}
              className="px-2 py-1 bg-white border border-slate-300 rounded text-slate-800 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {[30, 50, 80, 100].map((s) => (
                <option key={s} value={s}>
                  N={s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 核心双栏架构：左侧代码与参数 / 右侧输出终端与结果图表 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 左栏：代码视窗 (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="bg-slate-950 rounded-lg border border-slate-800 shadow-md overflow-hidden flex flex-col h-[560px]">
            {/* 代码窗口顶部栏 */}
            <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block"></span>
                <span className="ml-1 text-slate-200 font-semibold text-[11px]">
                  {activeAlg.toLowerCase()}_{codeType}_{selectedPresetId}_solver.py
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/60 font-sans">
                  已包含 main 入口·可直接运行
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 text-[11px] text-slate-300 font-sans cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={embedCustomDataset}
                    onChange={(e) => setEmbedCustomDataset(e.target.checked)}
                    className="rounded border-slate-700 text-blue-600 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                  />
                  <span>嵌入当前算例点位</span>
                </label>
                <button
                  onClick={handleCopy}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] flex items-center gap-1 transition-colors cursor-pointer border border-slate-700"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? '已复制代码' : '复制代码'}</span>
                </button>
                <button
                  onClick={handleDownload}
                  className="px-2 py-1 rounded bg-blue-900/60 hover:bg-blue-800/80 text-blue-200 text-[11px] flex items-center gap-1 transition-colors cursor-pointer border border-blue-700/60"
                >
                  <Download className="w-3 h-3" />
                  <span>下载 .py 脚本</span>
                </button>
              </div>
            </div>

            {/* 代码内容视窗 */}
            <div className="p-3.5 flex-1 overflow-auto font-mono text-xs text-slate-200 leading-relaxed select-text bg-slate-950">
              <pre className="whitespace-pre">
                <code>{displayCode}</code>
              </pre>
            </div>

            {/* 代码视窗底部独立运行提示条 */}
            <div className="px-3 py-1.5 bg-slate-900/90 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <div className="flex items-center gap-1.5 text-emerald-400">
                <Sparkles className="w-3 h-3" />
                <span>独立运行支持: 终端执行 `python {activeAlg.toLowerCase()}_{codeType}_solver.py` 即可求解</span>
              </div>
              <div className="text-slate-500">
                依赖: {codeType === 'python' ? 'numpy' : 'deap, numpy'}
              </div>
            </div>
          </div>
        </div>

        {/* 右栏：输出结果窗口 (Output Console & Visualizations) (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs flex flex-col h-[560px] overflow-hidden">
            {/* 输出窗口顶部 Tab 切换 */}
            <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1">
                {[
                  { id: 'terminal', label: '控制台输出', icon: Terminal },
                  { id: 'chart', label: '收敛曲线图', icon: LineChart },
                  { id: 'route', label: '最优解拓扑图', icon: MapPin },
                ].map((t) => {
                  const Icon = t.icon;
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab(t.id as any)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* 终端控制按钮 */}
              {activeTab === 'terminal' && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleCopyLogs}
                    title="复制日志"
                    className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    {copiedLogs ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={handleClearLogs}
                    title="清空输出"
                    className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* 状态看板卡片 (当有运行结果时) */}
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-1.5 bg-white rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 block font-mono">当前/最优适应度</span>
                <strong className="font-mono text-slate-900 text-xs">
                  {bestFitness < Infinity ? bestFitness.toFixed(1) : '--'}
                </strong>
              </div>
              <div className="p-1.5 bg-white rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 block font-mono">迭代进度</span>
                <strong className="font-mono text-blue-700 text-xs">
                  {currentGen}/{maxGenerations} 代
                </strong>
              </div>
              <div className="p-1.5 bg-white rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 block font-mono">计算耗时</span>
                <strong className="font-mono text-emerald-700 text-xs">
                  {execTimeMs > 0 ? `${execTimeMs.toFixed(0)} ms` : '--'}
                </strong>
              </div>
            </div>

            {/* 输出窗口主体内容 */}
            <div className="flex-1 p-3.5 overflow-auto bg-slate-950 text-slate-200 font-mono text-xs">
              {activeTab === 'terminal' && (
                <div className="space-y-1 leading-relaxed select-text">
                  {logs.map((line, i) => {
                    const isHeader = line.startsWith('===') || line.startsWith('[START]') || line.startsWith('[SUCCESS]');
                    const isGen = line.startsWith('[GEN');
                    const isError = line.startsWith('[STOP]');
                    return (
                      <div
                        key={i}
                        className={`${
                          isHeader
                            ? 'text-emerald-400 font-bold'
                            : isGen
                            ? 'text-sky-300'
                            : isError
                            ? 'text-amber-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {line}
                      </div>
                    );
                  })}
                  {isRunning && (
                    <div className="flex items-center gap-1.5 text-amber-400 animate-pulse pt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                      <span>[RUNNING] Generation {currentGen}/{maxGenerations} iterating...</span>
                    </div>
                  )}
                  <div ref={terminalEndRef} />
                </div>
              )}

              {activeTab === 'chart' && (
                <div className="h-full flex flex-col justify-center">
                  {renderConvergenceSvg()}
                </div>
              )}

              {activeTab === 'route' && (
                <div className="h-full flex flex-col items-center justify-between">
                  <div className="w-full flex items-center justify-between text-xs text-slate-400 pb-1">
                    <span>最优闭合巡回路径拓扑</span>
                    <span>目标值: <strong className="text-emerald-400 font-mono">{bestFitness < Infinity ? bestFitness.toFixed(1) : '--'}</strong></span>
                  </div>
                  <div className="relative w-full flex-1 bg-white rounded border border-slate-800 overflow-hidden min-h-[260px]">
                    <canvas ref={canvasRef} width={450} height={280} className="w-full h-full object-contain" />
                  </div>
                  <div className="w-full text-[10px] text-slate-500 pt-1.5 text-center font-mono">
                    解向量: {bestSolution.length > 0 ? `[${bestSolution.slice(0, 10).join(', ')} ...]` : '暂无结果'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

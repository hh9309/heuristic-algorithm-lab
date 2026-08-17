import React, { useState } from 'react';
import {
  FIVE_ALGORITHMS_THEORY,
  FOUNDATION_THEORIES,
  AlgorithmTheory,
} from '../../data/algorithmTheories';
import { MathFormula } from '../common/MathFormula';
import { MathMarkdown } from '../common/MathMarkdown';
import {
  GraduationCap,
  Dna,
  Flame,
  Bug,
  Compass,
  Scale,
  AlertCircle,
  Sparkles,
  Workflow,
  Sliders,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  BookOpen,
  Cpu,
  Layers,
  HelpCircle,
  FileCode,
  ShieldCheck,
  TrendingUp,
  Table,
  Zap,
} from 'lucide-react';

export const TheoryKnowledgeView: React.FC = () => {
  // 顶层选显卡：'algorithms' (五大算法深度剖析) | 'foundations' (核心公理理论) | 'matrix' (全维度对比矩阵)
  const [mainTab, setMainTab] = useState<'algorithms' | 'foundations' | 'matrix'>('algorithms');

  // 当前选中的算法 ID
  const [selectedAlgId, setSelectedAlgId] = useState<string>('GA');

  // 当前选中的理论公理 ID
  const [selectedFoundationId, setSelectedFoundationId] = useState<string>('nfl');

  // 算法内部细分模块标签: 'all' | 'philosophy' | 'mechanisms' | 'workflow' | 'params' | 'evaluation'
  const [algSection, setAlgSection] = useState<'all' | 'philosophy' | 'mechanisms' | 'workflow' | 'params' | 'evaluation'>('all');

  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const currentAlg = FIVE_ALGORITHMS_THEORY.find((a) => a.id === selectedAlgId) || FIVE_ALGORITHMS_THEORY[0];
  const currentFoundation = FOUNDATION_THEORIES.find((f) => f.id === selectedFoundationId) || FOUNDATION_THEORIES[0];

  const handleCopyPseudocode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const getAlgIcon = (id: string) => {
    switch (id) {
      case 'GA':
        return Dna;
      case 'SA':
        return Flame;
      case 'ACO':
        return Bug;
      case 'PSO':
        return Compass;
      case 'TS':
      default:
        return Cpu;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 顶部总览卡片 */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-2xl p-6 shadow-sm border border-blue-900/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-600/30 text-blue-400 border border-blue-500/30">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                运筹学与 5 大经典启发式算法全景知识图谱
              </h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              深度解析 <strong>遗传算法 (GA)</strong>、<strong>模拟退火算法 (SA)</strong>、<strong>蚁群优化算法 (ACO)</strong>、<strong>粒子群优化算法 (PSO)</strong> 与 <strong>禁忌搜索算法 (TS)</strong> 的核心思想、数学机理、执行流程、调参矩阵与工程适用场景。
            </p>
          </div>

          {/* 顶层切换 Tabs */}
          <div className="flex items-center p-1 bg-slate-800/80 rounded-xl border border-slate-700/80 text-xs">
            <button
              onClick={() => setMainTab('algorithms')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                mainTab === 'algorithms'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Dna className="w-3.5 h-3.5" />
              <span>五大算法详析</span>
            </button>
            <button
              onClick={() => setMainTab('matrix')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                mainTab === 'matrix'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>全维度对比矩阵</span>
            </button>
            <button
              onClick={() => setMainTab('foundations')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                mainTab === 'foundations'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>运筹核心公理</span>
            </button>
          </div>
        </div>
      </div>

      {/* 视图分支 1：五大算法详析 */}
      {mainTab === 'algorithms' && (
        <div className="space-y-6 animate-fadeIn">
          {/* 5大算法快速切换按钮栏 */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {FIVE_ALGORITHMS_THEORY.map((alg) => {
              const isSelected = selectedAlgId === alg.id;
              const Icon = getAlgIcon(alg.id);
              return (
                <button
                  key={alg.id}
                  onClick={() => {
                    setSelectedAlgId(alg.id);
                    setAlgSection('all');
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-all relative overflow-hidden cursor-pointer ${
                    isSelected
                      ? 'bg-white shadow-md ring-2 ring-blue-500/30 border-blue-500'
                      : 'bg-white/80 hover:bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* 顶部指示条 */}
                  <div
                    className="absolute top-0 left-0 right-0 h-1"
                    style={{ backgroundColor: alg.color }}
                  ></div>

                  <div className="flex items-center justify-between mb-2">
                    <div
                      className="p-2 rounded-lg text-white shadow-2xs"
                      style={{ backgroundColor: alg.color }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-400">
                      {alg.id}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-xs">{alg.name}</h3>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{alg.englishName}</p>
                </button>
              );
            })}
          </div>

          {/* 选中的算法综合全景卡片 */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* 算法头部标题栏 */}
            <div className="p-6 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-12 h-12 rounded-xl text-white flex items-center justify-center shadow-xs shrink-0"
                  style={{ backgroundColor: currentAlg.color }}
                >
                  {React.createElement(getAlgIcon(currentAlg.id), { className: 'w-6 h-6' })}
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900">{currentAlg.name}</h3>
                    <span className="text-xs text-slate-500 font-mono">({currentAlg.englishName})</span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                      style={{
                        backgroundColor: `${currentAlg.color}15`,
                        borderColor: `${currentAlg.color}40`,
                        color: currentAlg.color,
                      }}
                    >
                      {currentAlg.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>{currentAlg.tagline}</span>
                  </p>
                </div>
              </div>

              {/* 细分模块过滤锚点 */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-[11px]">
                <button
                  onClick={() => setAlgSection('all')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    algSection === 'all'
                      ? 'bg-slate-900 text-white font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  全部内容
                </button>
                <button
                  onClick={() => setAlgSection('philosophy')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    algSection === 'philosophy'
                      ? 'bg-slate-900 text-white font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  1. 核心思想
                </button>
                <button
                  onClick={() => setAlgSection('mechanisms')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    algSection === 'mechanisms'
                      ? 'bg-slate-900 text-white font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2. 数学机制
                </button>
                <button
                  onClick={() => setAlgSection('workflow')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    algSection === 'workflow'
                      ? 'bg-slate-900 text-white font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  3. 流程与代码
                </button>
                <button
                  onClick={() => setAlgSection('params')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    algSection === 'params'
                      ? 'bg-slate-900 text-white font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  4. 调参矩阵
                </button>
                <button
                  onClick={() => setAlgSection('evaluation')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    algSection === 'evaluation'
                      ? 'bg-slate-900 text-white font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  5. 优劣与场景
                </button>
              </div>
            </div>

            {/* 详细内容网格 */}
            <div className="p-6 space-y-8 text-xs text-slate-700 leading-relaxed">
              {/* ======================================================== */}
              {/* 1. 核心思想与自然拟态 */}
              {/* ======================================================== */}
              {(algSection === 'all' || algSection === 'philosophy') && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <div className="w-2 h-4 rounded-full bg-blue-600"></div>
                    <h4 className="font-bold text-sm text-slate-900">
                      一、核心思想与自然拟态 (Core Philosophy & Intuition)
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5 text-xs text-blue-800">
                        <BookOpen className="w-4 h-4 text-blue-600" />
                        <span>理论起源与自然隐喻</span>
                      </div>
                      <p className="text-slate-600 text-xs leading-relaxed">
                        {currentAlg.philosophy.origin}
                      </p>
                      <div className="p-2.5 bg-white rounded-lg border border-slate-200 text-slate-700 text-xs">
                        <strong>自然拟态：</strong>
                        {currentAlg.natureMetaphor}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5 text-xs text-blue-800">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <span>优化直觉与求解机理</span>
                      </div>
                      <p className="text-slate-600 text-xs leading-relaxed">
                        {currentAlg.philosophy.intuition}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-2">
                    <div className="font-bold text-blue-950 flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-blue-600" />
                      <span>勘探 (Exploration) 与开发 (Exploitation) 权衡哲学</span>
                    </div>
                    <p className="text-blue-900 text-xs leading-relaxed">
                      {currentAlg.philosophy.explorationVsExploitation}
                    </p>
                    <div className="text-[11px] text-blue-800/90 font-medium">
                      {currentAlg.philosophy.coreHypothesis}
                    </div>
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* 2. 关键数学机制与核心算子 */}
              {/* ======================================================== */}
              {(algSection === 'all' || algSection === 'mechanisms') && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <div className="w-2 h-4 rounded-full bg-emerald-600"></div>
                    <h4 className="font-bold text-sm text-slate-900">
                      二、核心数学机制与关键算子 (Key Mathematical Mechanics & Operators)
                    </h4>
                  </div>

                  <p className="text-slate-600">{currentAlg.mechanisms.description}</p>

                  {/* 核心公式展示框 */}
                  {currentAlg.mechanisms.formula && (
                    <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2 border border-slate-800 shadow-xs">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                        <span className="flex items-center gap-1.5 text-blue-400 font-bold">
                          <Cpu className="w-3.5 h-3.5" />
                          <span>核心数学模型与状态转移方程 (KaTeX)</span>
                        </span>
                        <span>LaTeX Mathematical Formulation</span>
                      </div>
                      <div className="p-3 bg-slate-950 rounded-lg text-amber-300 text-center text-xs overflow-x-auto border border-slate-800">
                        <MathFormula math={currentAlg.mechanisms.formula} block={true} copyable={true} />
                      </div>
                      {currentAlg.mechanisms.formulaExplanation && (
                        <p className="text-slate-300 text-[11px] leading-relaxed">
                          {currentAlg.mechanisms.formulaExplanation}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 核心算子卡片网格 */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {currentAlg.mechanisms.keyOperators.map((op, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 shadow-2xs space-y-1.5"
                      >
                        <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          <span>{op.name}</span>
                        </div>
                        <p className="text-slate-600 text-xs leading-relaxed">{op.principle}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* 3. 详细执行流程与标准化算法管道 */}
              {/* ======================================================== */}
              {(algSection === 'all' || algSection === 'workflow') && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <div className="w-2 h-4 rounded-full bg-purple-600"></div>
                    <h4 className="font-bold text-sm text-slate-900">
                      三、详细执行流程与标准化算法管道 (Step-by-Step Execution Pipeline)
                    </h4>
                  </div>

                  {/* 流程步骤分解 */}
                  <div className="space-y-3">
                    {currentAlg.workflow.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-3.5"
                      >
                        <div className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-mono font-bold text-xs shrink-0 shadow-2xs">
                          {step.stepNum}
                        </div>
                        <div className="space-y-1 flex-1">
                          <h5 className="font-bold text-slate-900 text-xs">{step.title}</h5>
                          <p className="text-slate-600 text-xs">{step.description}</p>
                          {step.details.length > 0 && (
                            <ul className="list-disc list-inside text-[11px] text-slate-500 space-y-0.5 pt-0.5">
                              {step.details.map((d, dIdx) => (
                                <li key={dIdx}>{d}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 算法标准化伪代码 */}
                  <div className="rounded-xl border border-slate-800 bg-slate-900 text-white overflow-hidden shadow-xs">
                    <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 font-mono text-slate-300">
                        <FileCode className="w-4 h-4 text-purple-400" />
                        <span>{currentAlg.id} 算法标准执行逻辑与控制流 (Pseudocode)</span>
                      </div>
                      <button
                        onClick={() => handleCopyPseudocode(currentAlg.workflow.pseudocode)}
                        className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                      >
                        {copiedCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedCode ? '已复制' : '复制代码'}</span>
                      </button>
                    </div>
                    <pre className="p-4 text-[11px] font-mono text-slate-200 overflow-x-auto leading-relaxed whitespace-pre">
                      {currentAlg.workflow.pseudocode}
                    </pre>
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* 4. 关键超参数调优指南与敏感度分析 */}
              {/* ======================================================== */}
              {(algSection === 'all' || algSection === 'params') && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <div className="w-2 h-4 rounded-full bg-amber-500"></div>
                    <h4 className="font-bold text-sm text-slate-900">
                      四、关键超参数调优指南与敏感度分析 (Hyperparameters & Tuning Guide)
                    </h4>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-3">参数名称</th>
                          <th className="p-3">数学符号</th>
                          <th className="p-3">典型取值范围</th>
                          <th className="p-3">过大/过小物理影响</th>
                          <th className="p-3">工程调参避坑建议</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {currentAlg.parametersGuide.map((param, pIdx) => (
                          <tr key={pIdx} className="hover:bg-slate-50/80 transition-colors">
                            <td className="p-3 font-semibold text-slate-900">{param.paramName}</td>
                            <td className="p-3 font-mono text-blue-600 font-bold">{param.symbol}</td>
                            <td className="p-3 font-mono text-slate-700">{param.typicalRange}</td>
                            <td className="p-3 text-slate-600 leading-relaxed">{param.impact}</td>
                            <td className="p-3 text-emerald-700 font-medium leading-relaxed">
                              {param.recommendation}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* 5. 算法优势、局限性与工程适用场景 */}
              {/* ======================================================== */}
              {(algSection === 'all' || algSection === 'evaluation') && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <div className="w-2 h-4 rounded-full bg-rose-500"></div>
                    <h4 className="font-bold text-sm text-slate-900">
                      五、优势、局限性与典型适用场景 (Evaluation & Benchmark Scenarios)
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* 优势 */}
                    <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                      <div className="font-bold text-emerald-900 flex items-center gap-1.5 text-xs">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>算法核心优势 (Strengths)</span>
                      </div>
                      <ul className="space-y-1.5 text-slate-700 text-xs list-disc list-inside leading-relaxed">
                        {currentAlg.evaluation.pros.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    {/* 局限 */}
                    <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200/80 space-y-2">
                      <div className="font-bold text-rose-900 flex items-center gap-1.5 text-xs">
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                        <span>算法固有局限性 (Limitations)</span>
                      </div>
                      <ul className="space-y-1.5 text-slate-700 text-xs list-disc list-inside leading-relaxed">
                        {currentAlg.evaluation.cons.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    {/* 典型工业场景 */}
                    <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-2">
                      <div className="font-bold text-blue-900 flex items-center gap-1.5 text-xs">
                        <TrendingUp className="w-4 h-4 text-blue-600" />
                        <span>工业运筹最佳契合适用场景</span>
                      </div>
                      <ul className="space-y-1.5 text-slate-700 text-xs list-disc list-inside leading-relaxed">
                        {currentAlg.evaluation.bestScenarios.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    {/* 进阶避坑与混合增强对策 */}
                    <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2">
                      <div className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
                        <Zap className="w-4 h-4 text-amber-600" />
                        <span>工业级防早熟与混合增强策略 (Memetic Strategies)</span>
                      </div>
                      <ul className="space-y-1.5 text-slate-700 text-xs list-disc list-inside leading-relaxed">
                        {currentAlg.evaluation.countermeasures.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 视图分支 2：全维度横向对比矩阵 */}
      {mainTab === 'matrix' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6 animate-fadeIn">
          <div className="border-b border-slate-200 pb-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Table className="w-5 h-5 text-blue-600" />
              <span>五大启发式算法全维度横向对比与选型决策矩阵</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              基于群体动力学、状态跃迁、局部极值逃逸机理与计算复杂度等多维度系统化横向横评。
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3.5">算法名称</th>
                  <th className="p-3.5">计算范式</th>
                  <th className="p-3.5">搜索模式</th>
                  <th className="p-3.5">局部极值逃逸机制</th>
                  <th className="p-3.5">信息共享与记忆模式</th>
                  <th className="p-3.5">单代计算复杂度</th>
                  <th className="p-3.5">最适配工业场景</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="hover:bg-emerald-50/40">
                  <td className="p-3.5 font-bold text-emerald-800 flex items-center gap-1.5">
                    <Dna className="w-4 h-4 text-emerald-600" />
                    <span>遗传算法 (GA)</span>
                  </td>
                  <td className="p-3.5 text-slate-700">演化计算</td>
                  <td className="p-3.5 text-slate-700">多点群体并行搜索</td>
                  <td className="p-3.5 text-slate-600">变异算子 (Mutation) 与杂交重组</td>
                  <td className="p-3.5 text-slate-600">染色体基因库隐式记忆</td>
                  <td className="p-3.5 font-mono text-slate-700">O(N · L)</td>
                  <td className="p-3.5 text-emerald-700 font-medium">大规模组合优化、多目标 Pareto 前沿</td>
                </tr>
                <tr className="hover:bg-amber-50/40">
                  <td className="p-3.5 font-bold text-amber-800 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-600" />
                    <span>模拟退火 (SA)</span>
                  </td>
                  <td className="p-3.5 text-slate-700">物理仿生</td>
                  <td className="p-3.5 text-slate-700">单点随机轨迹搜索</td>
                  <td className="p-3.5 text-slate-600">Metropolis 概率接受劣解 (exp(-ΔE/T))</td>
                  <td className="p-3.5 text-slate-600">无记忆（仅保留当前解与全局最优）</td>
                  <td className="p-3.5 font-mono text-slate-700">O(L)</td>
                  <td className="p-3.5 text-amber-700 font-medium">连续函数极值、VLSI 布线、局部退火抛光</td>
                </tr>
                <tr className="hover:bg-purple-50/40">
                  <td className="p-3.5 font-bold text-purple-800 flex items-center gap-1.5">
                    <Bug className="w-4 h-4 text-purple-600" />
                    <span>蚁群优化 (ACO)</span>
                  </td>
                  <td className="p-3.5 text-slate-700">群体智能</td>
                  <td className="p-3.5 text-slate-700">分布式构造搜索</td>
                  <td className="p-3.5 text-slate-600">信息素挥发 (ρ) 与 MMAS 上下界</td>
                  <td className="p-3.5 text-slate-600">图拓扑全局信息素矩阵显式共享</td>
                  <td className="p-3.5 font-mono text-slate-700">O(m · n²)</td>
                  <td className="p-3.5 text-purple-700 font-medium">图论最短路、网络路由、TSP / VRP 路径规划</td>
                </tr>
                <tr className="hover:bg-cyan-50/40">
                  <td className="p-3.5 font-bold text-cyan-800 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-cyan-600" />
                    <span>粒子群优化 (PSO)</span>
                  </td>
                  <td className="p-3.5 text-slate-700">群体智能</td>
                  <td className="p-3.5 text-slate-700">连续多维速度-位置追逐</td>
                  <td className="p-3.5 text-slate-600">惯性权重 w 惯性冲量与随机加速度</td>
                  <td className="p-3.5 text-slate-600">个体最优 pbest 与全局最优 gbest 共享</td>
                  <td className="p-3.5 font-mono text-slate-700">O(M · D)</td>
                  <td className="p-3.5 text-cyan-700 font-medium">连续工程控制、神经网络调参、电力经济调度</td>
                </tr>
                <tr className="hover:bg-rose-50/40">
                  <td className="p-3.5 font-bold text-rose-800 flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-rose-600" />
                    <span>禁忌搜索 (TS)</span>
                  </td>
                  <td className="p-3.5 text-slate-700">人工智能启发式</td>
                  <td className="p-3.5 text-slate-700">确定性强化邻域搜索</td>
                  <td className="p-3.5 text-slate-600">禁忌表封锁回退 + 特赦准则突破</td>
                  <td className="p-3.5 text-slate-600">短期/中期/长期显式移动记忆矩阵</td>
                  <td className="p-3.5 font-mono text-slate-700">O(|N(x)|)</td>
                  <td className="p-3.5 text-rose-700 font-medium">车间调度 (JSP/FJSP)、带约束车辆路径 (VRPTW)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 视图分支 3：运筹学三大核心公理理论 */}
      {mainTab === 'foundations' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* 左侧理论目录 */}
          <div className="space-y-3">
            {FOUNDATION_THEORIES.map((t) => {
              const isSelected = selectedFoundationId === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedFoundationId(t.id)}
                  className={`w-full p-4 rounded-xl border text-left transition-all flex items-start gap-3.5 cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/80 border-blue-500 shadow-xs ring-2 ring-blue-500/20'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div
                    className="p-2.5 rounded-lg text-white shrink-0 shadow-2xs"
                    style={{ backgroundColor: t.color }}
                  >
                    <Scale className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 font-semibold uppercase">
                      {t.category}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mt-0.5">{t.title}</h4>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 右侧详细理论内容卡片 */}
          <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{currentFoundation.title}</h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                {currentFoundation.category}
              </span>
            </div>

            <div className="text-xs text-slate-700 leading-relaxed font-sans">
              <MathMarkdown content={currentFoundation.content} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

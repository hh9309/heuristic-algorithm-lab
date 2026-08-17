import React, { useState } from 'react';
import { MATH_MODELS } from '../../data/modelsAndPresets';
import { ProblemType } from '../../types';
import { MathFormula } from '../common/MathFormula';
import { MathMarkdown } from '../common/MathMarkdown';
import { BookOpen, CheckCircle2, Layers, Cpu, ShieldAlert, Sparkles } from 'lucide-react';

export const ModelingView: React.FC = () => {
  const [activeProblem, setActiveProblem] = useState<ProblemType>('TSP');
  const model = MATH_MODELS[activeProblem];

  const problemTabs: { id: ProblemType; label: string; tag: string }[] = [
    { id: 'TSP', label: '旅行商问题 (TSP)', tag: 'NP-Hard' },
    { id: 'VRP', label: '车辆路径问题 (VRP)', tag: 'CVRPTW' },
    { id: 'JSP', label: '车间调度问题 (JSP)', tag: 'Makespan' },
    { id: 'BPP3D', label: '3D 集装箱装箱 (3D-BPP)', tag: '3D Geometry' },
    { id: 'GRID', label: '电力网格路由 (Grid)', tag: 'Steiner Tree' },
    { id: 'PORTFOLIO', label: '投资组合优化 (Portfolio)', tag: 'Markowitz' },
  ];

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* 顶部问题切片选择器 */}
      <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-xs flex items-center gap-1.5 overflow-x-auto">
        {problemTabs.map((tab) => {
          const isActive = activeProblem === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveProblem(tab.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-transparent text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                  isActive ? 'bg-blue-700/90 text-blue-100' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {tab.tag}
              </span>
            </button>
          );
        })}
      </div>

      {/* 模型头部总览 */}
      <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              {model.title}
            </h2>
            <p className="text-xs text-slate-600 mt-1">{model.subtitle}</p>
          </div>
          <div className="px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200/80 text-amber-900 text-xs font-mono font-medium flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            计算复杂度: {model.complexity}
          </div>
        </div>
      </div>

      {/* 目标函数与决策变量网格 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 目标函数卡片 */}
        <div className="lg:col-span-1 bg-white rounded-lg p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wide">
              <span className="w-2 h-2 rounded-full bg-blue-600"></span>
              目标函数 (Objective Function)
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900 text-emerald-300 overflow-x-auto shadow-inner border border-slate-800">
              <MathFormula math={model.objectiveFunction.latex} block={true} copyable={true} />
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {model.objectiveFunction.explanation}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>优化方向</span>
            <span className="font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono">
              {model.objectiveFunction.direction.toUpperCase()}
            </span>
          </div>
        </div>

        {/* 决策变量卡片 */}
        <div className="lg:col-span-2 bg-white rounded-lg p-5 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wide">
            <Layers className="w-4 h-4 text-blue-600" />
            决策变量形式化定义 (Decision Variables)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-medium">
                  <th className="pb-2 font-mono">数学符号 (KaTeX)</th>
                  <th className="pb-2 font-mono">取值定义域</th>
                  <th className="pb-2">运筹物理意义</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {model.decisionVariables.map((v, i) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="py-2.5 text-blue-700 font-semibold">
                      <MathFormula math={v.symbol} />
                    </td>
                    <td className="py-2.5 text-slate-700">
                      <MathFormula math={v.domain} />
                    </td>
                    <td className="py-2.5 text-slate-700">{v.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 核心约束条件剖析 */}
      <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          系统约束条件精细化推导 (Constraints & Boundary Conditions)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {model.constraints.map((c, i) => (
            <div key={i} className="p-3.5 rounded-lg bg-slate-50/70 border border-slate-200 space-y-2">
              <div className="font-semibold text-xs text-slate-900 flex items-center justify-between">
                <span>{c.name}</span>
                <span className="text-[10px] font-mono text-slate-400 font-bold">C-{i + 1}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 text-amber-200 text-xs overflow-x-auto border border-slate-800 shadow-inner">
                <MathFormula math={c.latex} block={true} copyable={true} />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{c.physicalMeaning}</p>
            </div>
          ))}
        </div>

        {/* 启发式消除与对偶松弛 */}
        <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-200 text-xs text-slate-700 space-y-2">
          <div className="font-bold text-blue-900 flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-blue-600" />
            对偶界限与启发式机制映射 (Dual Bound & Meta-heuristic Mapping)
          </div>
          <div className="text-slate-700 leading-relaxed">
            <MathMarkdown content={model.dualAndRelaxation} />
          </div>
          {model.subtourEliminationNote && (
            <div className="text-slate-600 leading-relaxed mt-1.5 pt-2 border-t border-blue-200/60">
              <strong className="text-slate-800">算法内嵌特性：</strong>
              <MathMarkdown content={model.subtourEliminationNote} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

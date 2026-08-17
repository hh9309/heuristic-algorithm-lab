import React, { useState } from 'react';
import {
  BookOpen,
  Box,
  Swords,
  Activity,
  FolderGit2,
  Code2,
  Bot,
  GraduationCap,
  Sparkles,
  Compass,
  Cpu,
  Layers,
  ChevronRight,
} from 'lucide-react';

import { ModelingView } from './components/views/ModelingView';
import { SandboxView } from './components/views/SandboxView';
import { ArenaView } from './components/views/ArenaView';
import { TrajectoryView } from './components/views/TrajectoryView';
import { CasesView } from './components/views/CasesView';
import { CodeEngineView } from './components/views/CodeEngineView';
import { AiDiagnosticView } from './components/views/AiDiagnosticView';
import { TheoryKnowledgeView } from './components/views/TheoryKnowledgeView';

export type TabSliceId =
  | 'modeling'
  | 'sandbox'
  | 'arena'
  | 'trajectory'
  | 'cases'
  | 'code'
  | 'ai'
  | 'theory';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabSliceId>('arena');

  const slices: {
    id: TabSliceId;
    num: string;
    label: string;
    sublabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'modeling', num: '01', label: '数学建模', sublabel: 'NP-Hard 形式化模型', icon: BookOpen },
    { id: 'sandbox', num: '02', label: '问题沙盒', sublabel: '拓扑与算例定义', icon: Box },
    { id: 'arena', num: '03', label: '算法与对决', sublabel: '五大引擎同场竞技', icon: Swords },
    { id: 'trajectory', num: '04', label: '搜索轨迹动画', sublabel: '动力学与能量地形', icon: Activity },
    { id: 'cases', num: '05', label: '六大案例', sublabel: '工业运筹标准算例', icon: FolderGit2 },
    { id: 'code', num: '06', label: '代码引擎', sublabel: 'NumPy / DEAP 源码', icon: Code2 },
    { id: 'ai', num: '07', label: 'AI 与对话框', sublabel: '早熟诊断与调优助教', icon: Bot },
    { id: 'theory', num: '08', label: '知识导引', sublabel: '自然拟态与收敛证明', icon: GraduationCap },
  ];

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-slate-800 font-sans flex flex-col selection:bg-blue-600 selection:text-white">
      {/* 顶部主导航栏 */}
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 shrink-0 sticky top-0 z-40 shadow-xs">
        {/* 实验室品牌标题 */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-xs">
            <Cpu className="w-4 h-4" />
          </div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-base font-bold tracking-tight text-slate-900">
              启发式算法与智能优化实验室
            </h1>
            <span className="text-slate-400 font-mono text-xs hidden sm:inline">
              Heuristic Algorithms Lab v2.5
            </span>
          </div>
        </div>

        {/* 右侧快捷状态与操作 */}
        <div className="flex items-center gap-3 text-xs">
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded-md font-mono text-[11px] font-medium flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            引擎就绪: NumPy / DEAP
          </span>
          <div className="h-4 w-[1px] bg-slate-200 hidden sm:block"></div>
          <button
            onClick={() => setActiveTab('ai')}
            className="bg-slate-900 text-white px-3.5 py-1.5 rounded-md hover:bg-blue-600 transition-colors flex items-center gap-1.5 font-medium cursor-pointer shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>AI 智能诊断</span>
          </button>
        </div>
      </header>

      {/* 模块切片二级导航栏 */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 shrink-0">
        <div className="max-w-7xl mx-auto">
          <nav className="flex items-center space-x-1 overflow-x-auto py-1 no-scrollbar">
            {slices.map((slice) => {
              const Icon = slice.icon;
              const isActive = activeTab === slice.id;
              return (
                <button
                  key={slice.id}
                  onClick={() => setActiveTab(slice.id)}
                  className={`group px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-all flex items-center gap-2 border ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 border-blue-200 font-semibold shadow-2xs'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`text-[10px] font-mono ${
                      isActive ? 'text-blue-600 font-bold' : 'text-slate-400'
                    }`}
                  >
                    {slice.num}
                  </span>
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <span>{slice.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* 主工作区内容切片容器 */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5">
        {activeTab === 'modeling' && <ModelingView />}
        {activeTab === 'sandbox' && <SandboxView />}
        {activeTab === 'arena' && <ArenaView />}
        {activeTab === 'trajectory' && <TrajectoryView />}
        {activeTab === 'cases' && <CasesView />}
        {activeTab === 'code' && <CodeEngineView />}
        {activeTab === 'ai' && <AiDiagnosticView />}
        {activeTab === 'theory' && <TheoryKnowledgeView />}
      </main>

      {/* 底部信息栏 - 经典工程暗色条 */}
      <footer className="h-8 bg-slate-900 text-slate-400 text-[11px] font-mono flex items-center justify-between px-4 sm:px-6 shrink-0 border-t border-slate-800">
        <div className="flex items-center gap-3">
          <span className="text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            STATUS: ACTIVE
          </span>
          <span className="text-slate-600">|</span>
          <span className="hidden sm:inline">ENGINE: HYBRID GA/SA/ACO/PSO/TS</span>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span>SOLVER: NP-HARD EXP.</span>
        </div>
        <div className="text-slate-500">
          启发式算法与智能优化实验室 © 2025 Intelligent Systems Div.
        </div>
      </footer>
    </div>
  );
}

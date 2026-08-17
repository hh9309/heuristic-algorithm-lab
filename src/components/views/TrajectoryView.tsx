import React, { useState } from 'react';
import { EnergyLandscape } from '../visualizers/EnergyLandscape';
import { Compass, Flame, Shuffle, Activity, BarChart2, Eye } from 'lucide-react';

export const TrajectoryView: React.FC = () => {
  const [temperature, setTemperature] = useState<number>(500);
  const [deltaE, setDeltaE] = useState<number>(35);

  // Metropolis 接受概率计算: P = exp(-deltaE / T)
  const metropolisP = Math.min(1, Math.exp(-deltaE / Math.max(0.1, temperature)));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 顶部总览卡片 */}
      <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Compass className="w-5 h-5 text-blue-600" />
            解空间搜索轨迹与动力学动力沙盒 (Search Trajectory & Dynamics)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            动态观察多峰解空间 (Multi-modal Landscape) 中种群粒子的全局探索 (Exploration) 与局部开发 (Exploitation) 演化机制。
          </p>
        </div>
      </div>

      {/* 2D 基准多峰能量地形实机渲染 */}
      <div className="h-[460px]">
        <EnergyLandscape />
      </div>

      {/* 启发式核心动力学机制深度解析仪表盘 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Metropolis 准则动态交互仪 */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              Metropolis 恶化解接受准则动态测算
            </h3>
            <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-xs font-mono font-bold">
              P(accept) = {(metropolisP * 100).toFixed(1)}%
            </span>
          </div>

          <div className="p-3 bg-slate-900 text-amber-300 font-mono text-xs rounded-lg shadow-inner text-center">
            P = e^(-ΔE / T) = e^(-{deltaE} / {temperature.toFixed(0)}) = {metropolisP.toFixed(4)}
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between text-slate-600 mb-1">
                <span>当前系统温度 (T):</span>
                <strong className="font-mono text-amber-600">{temperature.toFixed(0)} K</strong>
              </div>
              <input
                type="range"
                min={1}
                max={1500}
                step={10}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-600 mb-1">
                <span>目标函数恶化量 (ΔE):</span>
                <strong className="font-mono text-red-600">+{deltaE}</strong>
              </div>
              <input
                type="range"
                min={1}
                max={200}
                step={2}
                value={deltaE}
                onChange={(e) => setDeltaE(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-100 pt-2">
            <strong>物理原理：</strong> 在退火初期（高温 T），算法有极高概率越过能量势垒，跳出局部极值洼地；后期（低温 T）概率急剧趋近于 0，平稳向全局最优凹陷处收敛。
          </p>
        </div>

        {/* 探索度 vs 开发度 杠杆平衡仪 */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              探索 (Exploration) 与开发 (Exploitation) 平衡度
            </h3>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-blue-700">全局探索度 (Diversification)</span>
                <span className="text-emerald-700">局部精细开发度 (Intensification)</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                <div className="bg-blue-500 h-full transition-all" style={{ width: '42%' }}></div>
                <div className="bg-emerald-500 h-full transition-all" style={{ width: '58%' }}></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100 text-xs space-y-1">
                <strong className="text-blue-900 block">探索力驱动因子</strong>
                <ul className="text-slate-600 space-y-0.5 text-[11px] list-disc list-inside">
                  <li>GA 高变异率 (Mutation Pm)</li>
                  <li>SA 高温阶段 (T high)</li>
                  <li>PSO 高随机因子 (r1, r2)</li>
                  <li>TS 长禁忌步长 (Tabu Tenure)</li>
                </ul>
              </div>

              <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-100 text-xs space-y-1">
                <strong className="text-emerald-900 block">开发力驱动因子</strong>
                <ul className="text-slate-600 space-y-0.5 text-[11px] list-disc list-inside">
                  <li>GA 精英保留 (Elitism)</li>
                  <li>SA 低温贪婪微调</li>
                  <li>ACO 信息素正反馈 (τ &gt; η)</li>
                  <li>PSO gBest 强社会牵引</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
